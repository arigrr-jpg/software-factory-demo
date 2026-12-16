/**
 * How a ticket's time was spent and how the factory delivers, for the
 * /factory-insights page: who had the ticket at each moment (an agent, a
 * person, or nobody), the stops along the way, the retries, and the yield of
 * the latest tickets.
 *
 * Pure: `now` comes in as an argument so the unit tests pin it.
 */
import type { IssueSummary, IssueTrace, TraceEvent } from './factory-trace';

export type Interval = [number, number];

/** Who had the ticket during a stretch of its lead time. */
export type FlowHolder = 'agente' | 'persona' | 'nadie';

/** Labels that stop the factory until a person acts. */
const HUMAN_LABELS = new Set(['needs-a-human', 'agent:blocked']);
/** Shorter gaps are just the factory handing over between workflows. */
export const PAUSE_MIN_MS = 30 * 60_000;
/** A comment or label inside this margin after a run still belongs to the run. */
const AFTER_RUN_MS = 2 * 60_000;

export interface TicketFlow {
    start: number;
    end: number;
    /** When an agent workflow was running. */
    agentWindows: Interval[];
    /** When a `needs-a-human` or `agent:blocked` label was on the ticket. */
    humanWaits: Interval[];
}

export function ticketFlow(trace: IssueTrace, now: number): TicketFlow {
    const agentWindows = trace.runs.map((run): Interval => {
        const start = Date.parse(run.startedAt);
        return [start, run.durationMs === null ? now : start + run.durationMs];
    });
    const humanWaits: Interval[] = [];
    let since: number | null = null;
    for (const event of trace.events) {
        const at = Date.parse(event.at);
        if (event.kind === 'label-added' && HUMAN_LABELS.has(event.title) && since === null) since = at;
        if ((event.kind === 'label-removed' && HUMAN_LABELS.has(event.title)) || (event.kind === 'closed' && event.pr === undefined)) {
            if (since !== null) humanWaits.push([since, at]);
            since = null;
        }
    }
    const end = trace.issue.closedAt ? Date.parse(trace.issue.closedAt) : now;
    if (since !== null) humanWaits.push([since, end]);
    return { start: Date.parse(trace.issue.createdAt), end, agentWindows, humanWaits };
}

/** Total length of the union of some intervals. */
export function covered(intervals: Interval[]): number {
    const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
    let total = 0;
    let [start, stop] = [-Infinity, -Infinity];
    for (const [a, b] of sorted) {
        if (a > stop) {
            if (stop > start) total += stop - start;
            [start, stop] = [a, b];
        } else stop = Math.max(stop, b);
    }
    if (stop > start) total += stop - start;
    return total;
}

const inside = (at: number, intervals: Interval[]): boolean => intervals.some(([a, b]) => at >= a && at <= b);

function holderAt(flow: TicketFlow, at: number): FlowHolder {
    if (inside(at, flow.agentWindows)) return 'agente';
    if (inside(at, flow.humanWaits)) return 'persona';
    return 'nadie';
}

export interface FlowEfficiency {
    leadMs: number;
    agentMs: number;
    humanMs: number;
    idleMs: number;
    /** The lead time in order, as stretches by who had the ticket; the fractions add up to 1. */
    segments: { holder: FlowHolder; fraction: number }[];
}

/** Of the lead time, how much an agent worked, how much it waited on a person and how much on nobody. */
export function flowEfficiency(flow: TicketFlow, slices = 200): FlowEfficiency {
    const leadMs = Math.max(1, flow.end - flow.start);
    // Clipped to the lead time: a run can outlive the ticket (the deploy after the merge).
    const clip = (intervals: Interval[]): Interval[] => intervals.map(([a, b]): Interval => [Math.max(a, flow.start), Math.min(b, flow.end)]).filter(([a, b]) => b > a);
    const agentMs = Math.min(leadMs, covered(clip(flow.agentWindows)));
    const humanMs = Math.min(leadMs - agentMs, covered(clip(flow.humanWaits)));
    const segments: FlowEfficiency['segments'] = [];
    for (let index = 0; index < slices; index += 1) {
        const holder = holderAt(flow, flow.start + ((index + 0.5) / slices) * leadMs);
        const last = segments.at(-1);
        if (last?.holder === holder) last.fraction += 1 / slices;
        else segments.push({ holder, fraction: 1 / slices });
    }
    return { leadMs, agentMs, humanMs, idleMs: Math.max(0, leadMs - agentMs - humanMs), segments };
}

export interface Pause {
    from: number;
    to: number;
    /** True when a `needs-a-human` or `agent:blocked` label held it; false when it was in the queue or idle. */
    onPerson: boolean;
}

/** A gap of at least `PAUSE_MIN_MS` between `from` and `to` with no agent working, or null. */
export function pauseBetween(flow: TicketFlow, from: number, to: number): Pause | null {
    if (to - from < PAUSE_MIN_MS) return null;
    const middle = (from + to) / 2;
    if (inside(middle, flow.agentWindows)) return null;
    return { from, to, onPerson: inside(middle, flow.humanWaits) };
}

/** Runs of an agent that failed before: the factory had to try again. */
export function retriedRunIds(trace: IssueTrace): Set<number> {
    const ids = new Set<number>();
    trace.runs.forEach((run, index) => {
        const failedBefore = trace.runs.slice(0, index).some((before) => before.agent === run.agent && (before.conclusion === 'failure' || before.conclusion === 'timed_out'));
        if (failedBefore) ids.add(run.id);
    });
    return ids;
}

/**
 * Events a person did. The agents post with the same account as the person,
 * so it goes by time: anything inside a run, or just after it, is the agent's.
 */
export function humanEvents(trace: IssueTrace, flow: TicketFlow): TraceEvent[] {
    return trace.events.filter((event) => {
        if (event.kind === 'run' || event.kind === 'created' || event.kind === 'closed' || event.kind === 'merged') return false;
        const at = Date.parse(event.at);
        return !flow.agentWindows.some(([start, stop]) => at >= start && at <= stop + AFTER_RUN_MS);
    });
}

export interface Delivery {
    delivered: number;
    discarded: number;
    open: number;
    /** Delivered out of the decided (delivered + discarded), 0–100; null with nothing decided. */
    yieldPercent: number | null;
    /** Tickets, open or closed, that carry a `needs-a-human` or `agent:blocked` label. */
    askedForPerson: number;
    /** Out of every ticket read, 0–100; null with no tickets. */
    askedForPersonPercent: number | null;
    /** Open tickets waiting on a person. */
    waitingOnPerson: number;
    /** Tickets delivered on each of the last seven days, today last. */
    week: { day: Date; count: number }[];
}

const sameDay = (a: Date, b: Date): boolean => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** What the latest tickets came to: delivered (closed as done), discarded (not planned, duplicate) or still open. */
export function delivery(issues: IssueSummary[], now: number): Delivery {
    const isDelivered = (issue: IssueSummary): boolean => issue.state === 'closed' && issue.stateReason !== 'not_planned' && issue.stateReason !== 'duplicate';
    const delivered = issues.filter(isDelivered);
    const discarded = issues.filter((issue) => issue.state === 'closed' && !isDelivered(issue)).length;
    const open = issues.filter((issue) => issue.state === 'open');
    const decided = delivered.length + discarded;
    const asksForPerson = (issue: IssueSummary): boolean => issue.labels.some((label) => HUMAN_LABELS.has(label));
    const askedForPerson = issues.filter(asksForPerson).length;
    const week = Array.from({ length: 7 }, (_, index) => {
        const day = new Date(now);
        day.setDate(day.getDate() - (6 - index));
        return { day, count: delivered.filter((issue) => issue.closedAt !== null && sameDay(new Date(issue.closedAt), day)).length };
    });
    return {
        delivered: delivered.length,
        discarded,
        open: open.length,
        yieldPercent: decided ? Math.round((delivered.length / decided) * 100) : null,
        askedForPerson,
        askedForPersonPercent: issues.length ? Math.round((askedForPerson / issues.length) * 100) : null,
        waitingOnPerson: open.filter(asksForPerson).length,
        week,
    };
}

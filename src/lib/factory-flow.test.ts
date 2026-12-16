import { describe, expect, it } from 'vitest';
import type { IssueSummary, IssueTrace, TraceEvent, TraceRun } from './factory-trace';
import { covered, delivery, flowEfficiency, humanEvents, pauseBetween, retriedRunIds, ticketFlow } from './factory-flow';

const REPO = 'https://github.com/acme/bank';
const at = (iso: string): number => Date.parse(iso);

function issue(overrides: Partial<IssueSummary> = {}): IssueSummary {
    return {
        number: 1,
        title: 'x',
        url: `${REPO}/issues/1`,
        state: 'open',
        author: 'lucia',
        createdAt: '2026-12-11T09:00:00Z',
        closedAt: null,
        stateReason: null,
        labels: [],
        stage: 'Sin triaje',
        stageLabel: null,
        ...overrides,
    };
}

function run(id: number, agent: string, startedAt: string, durationMs: number | null, conclusion: string | null = 'success'): TraceRun {
    return { id, agent, workflow: agent, title: agent, event: 'issues', status: durationMs === null ? 'in_progress' : 'completed', conclusion, startedAt, durationMs, url: `${REPO}/actions/runs/${id}`, jobs: [] };
}

function trace(events: TraceEvent[], runs: TraceRun[], overrides: Partial<IssueSummary> = {}): IssueTrace {
    return { issue: issue(overrides), events, runs, pullRequests: [], summary: { leadTimeMs: null, agentTimeMs: 0, runCount: runs.length, failedRuns: 0 } };
}

describe('covered', () => {
    it('adds up the union, counting overlaps once', () => {
        expect(covered([[0, 10], [5, 20], [30, 40]])).toBe(30);
        expect(covered([])).toBe(0);
    });
});

describe('ticketFlow and flowEfficiency', () => {
    // 09:00 opened · 10:00–11:00 triage · 11:00–13:00 needs-a-human · 13:00 closed.
    const events: TraceEvent[] = [
        { at: '2026-12-11T09:00:00Z', kind: 'created', title: 'x' },
        { at: '2026-12-11T11:00:00Z', kind: 'label-added', title: 'needs-a-human' },
        { at: '2026-12-11T13:00:00Z', kind: 'closed', title: 'Cerrado' },
    ];
    const done = trace(events, [run(1, 'Triaje', '2026-12-11T10:00:00Z', 3_600_000)], { state: 'closed', closedAt: '2026-12-11T13:00:00Z' });

    it('splits the lead time into agent, person and nobody, in order', () => {
        const efficiency = flowEfficiency(ticketFlow(done, at('2026-12-12T00:00:00Z')), 4);
        expect(efficiency).toMatchObject({ leadMs: 4 * 3_600_000, agentMs: 3_600_000, humanMs: 2 * 3_600_000, idleMs: 3_600_000 });
        expect(efficiency.segments.map((s) => [s.holder, s.fraction])).toEqual([
            ['nadie', 0.25],
            ['agente', 0.25],
            ['persona', 0.5],
        ]);
    });

    it('keeps an open ticket and a running agent going until now', () => {
        const open = trace([], [run(1, 'Triaje', '2026-12-11T10:00:00Z', null)]);
        const flow = ticketFlow(open, at('2026-12-11T11:00:00Z'));
        expect(flow.end).toBe(at('2026-12-11T11:00:00Z'));
        expect(flowEfficiency(flow).agentMs).toBe(3_600_000);
    });

    it('finds a pause only when it is long enough and no agent works through it', () => {
        const flow = ticketFlow(done, 0);
        expect(pauseBetween(flow, at('2026-12-11T09:00:00Z'), at('2026-12-11T10:00:00Z'))).toEqual({ from: at('2026-12-11T09:00:00Z'), to: at('2026-12-11T10:00:00Z'), onPerson: false });
        expect(pauseBetween(flow, at('2026-12-11T11:00:00Z'), at('2026-12-11T13:00:00Z'))?.onPerson).toBe(true);
        expect(pauseBetween(flow, at('2026-12-11T09:00:00Z'), at('2026-12-11T09:20:00Z'))).toBeNull();
        expect(pauseBetween(flow, at('2026-12-11T10:00:00Z'), at('2026-12-11T11:00:00Z'))).toBeNull();
    });

    it('counts as a person what happened away from any run; a label set right after a run is the agent\'s', () => {
        const flow = ticketFlow(done, 0);
        const withComments = { ...done, events: [...events, { at: '2026-12-11T10:30:00Z', kind: 'comment', title: 'by the agent' } as TraceEvent, { at: '2026-12-11T12:00:00Z', kind: 'comment', title: 'by a person' } as TraceEvent] };
        expect(humanEvents(withComments, flow).map((e) => e.title)).toEqual(['by a person']);
    });
});

describe('retriedRunIds', () => {
    it('marks a run whose agent failed before on the ticket', () => {
        const runs = [run(1, 'Triaje', '2026-12-11T10:00:00Z', 1, 'failure'), run(2, 'Implementación', '2026-12-11T10:01:00Z', 1), run(3, 'Triaje', '2026-12-11T10:02:00Z', 1)];
        expect([...retriedRunIds(trace([], runs))]).toEqual([3]);
    });
});

describe('delivery', () => {
    it('reads the yield, who asked for or waits on a person and the last seven days', () => {
        const issues = [
            issue({ number: 1, state: 'closed', stateReason: 'completed', closedAt: '2026-12-11T12:00:00Z' }),
            issue({ number: 2, state: 'closed', stateReason: 'completed', closedAt: '2026-12-09T12:00:00Z' }),
            issue({ number: 3, state: 'closed', stateReason: 'not_planned', closedAt: '2026-12-11T12:00:00Z' }),
            issue({ number: 4, labels: ['needs-a-human'] }),
            issue({ number: 5, labels: ['agent:implement'] }),
            issue({ number: 6, state: 'closed', stateReason: 'completed', closedAt: '2026-12-11T13:00:00Z', labels: ['agent:blocked'] }),
        ];
        const result = delivery(issues, at('2026-12-11T15:00:00Z'));
        expect(result).toMatchObject({ delivered: 3, discarded: 1, open: 2, yieldPercent: 75, askedForPerson: 2, askedForPersonPercent: 33, waitingOnPerson: 1 });
        expect(result.week.map((d) => d.count)).toEqual([0, 0, 0, 0, 1, 0, 2]);
        expect(delivery([], 0)).toMatchObject({ yieldPercent: null, askedForPersonPercent: null });
    });
});

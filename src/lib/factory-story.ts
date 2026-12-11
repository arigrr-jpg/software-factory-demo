/**
 * The Traza as a story: folds a ticket's raw trace (GitHub events and agent
 * runs) into what the /factory-insights page draws, from most to least
 * visible: steps (a run, the ticket opened, the PR merged…), cards (an
 * agent's decision or comment), notes (smaller events) and label changes.
 *
 * Pure: the page renders the items, the unit tests pin the folding.
 */
import type { IssueTrace, TraceEvent, TraceRun } from './factory-trace';
import { PAUSE_MIN_MS, pauseBetween, retriedRunIds, ticketFlow } from './factory-flow';

/** Who acted. The page colours it; a label is never the actor, only the hand-off. */
export type StoryActor = 'persona' | 'agente' | 'sistema';
export type StepState = 'done' | 'running' | 'failed' | 'other' | 'waiting';
/** A decision's outcome: the factory goes on, waits for a person, or stops. */
export type Tone = 'go' | 'human' | 'stop';

export interface LabelChange {
    name: string;
    color: string | null;
    removed: boolean;
}

export type StoryItem =
    | {
          kind: 'step';
          at: string;
          state: StepState;
          title: string;
          actor: StoryActor;
          who: string;
          /** What the agent does, for a run; the ticket's title, for the opening step. */
          description?: string;
          runId?: number;
          durationMs?: number | null;
          url?: string;
          linkText?: string;
          /** The agent failed before on this ticket and runs again. */
          retry?: boolean;
      }
    | { kind: 'decision'; at: string; tone: Tone; by: string; title: string; detail?: string; url?: string }
    | { kind: 'comment'; at: string; by: string; pr?: number; text: string; url?: string }
    | { kind: 'note'; at: string; text: string; url?: string }
    | { kind: 'labels'; at: string; pr?: number; changes: LabelChange[] }
    /** A stop of at least half an hour with no agent working: on a person (a `needs-a-human` or `agent:blocked` label) or on nobody. */
    | { kind: 'pause'; at: string; durationMs: number; onPerson: boolean }
    | { kind: 'gate'; title: string; text: string; label?: LabelChange; url: string };

export interface TraceStory {
    /** Where the ticket is, in one line. */
    headline: { text: string; tone: 'done' | 'running' | 'human' | 'idle' };
    items: StoryItem[];
}

/** Labels that only say "an agent is on it": the running step already says it. */
const NOISE_LABELS = new Set(['agent:in-progress']);

/** The workflow creates `agent:implement` with this colour; used when the trace never saw the label. */
const IMPLEMENT_COLOR = '5319E7';
const TRIAGE_COLOR = '5319E7';

const AGENT_NAME: Record<string, string> = {
    Triaje: 'Agente de triaje',
    Implementación: 'Agente implementer',
    'Implementación de spec': 'Agente implementer (spec)',
    Revisión: 'Agente reviewer',
    Tests: 'Tests (CI)',
    Despliegue: 'Despliegue',
};

const AGENT_DOES: Record<string, string> = {
    Triaje: 'Lee el ticket y el código, y decide si lo puede hacer un agente',
    Implementación: 'Escribe el código en una rama y abre la pull request',
    'Implementación de spec': 'Construye los tickets de la spec uno a uno',
    Revisión: 'Revisa la pull request contra el ticket y los estándares',
    Tests: 'Lint, tipos, tests unitarios y E2E sobre la pull request',
    Despliegue: 'Publica main en Vercel',
};

/** The name a run's agent goes by on the page (`Agente de triaje`), or the workflow's agent as is. */
export function agentName(agent: string): string {
    return AGENT_NAME[agent] ?? agent;
}

const AUTOMERGE_ON = /^Automerge on/i;
const AUTOMERGE_OFF = /^(Not automerged|The review allowed an automerge)/i;

/** The automerge step's comments (agent-review.yml), whatever run they came from. */
export function isAutomergeVerdict(text: string): boolean {
    return AUTOMERGE_ON.test(text) || AUTOMERGE_OFF.test(text);
}

/**
 * A comment that carries a decision, in plain Spanish, or null for any other comment.
 * `agent` is the agent of the run the comment links to, if any.
 */
export function verdictFor(text: string, agent: string | null): { tone: Tone; title: string; detail?: string } | null {
    const clean = text.replace(/<!--[\s\S]*?-->/g, '').trim();
    if (AUTOMERGE_ON.test(clean)) return { tone: 'go', title: 'Se mergea sola cuando pasen los tests', detail: 'La revisión y las reglas permiten el automerge.' };
    if (/^Not automerged/i.test(clean)) return { tone: 'human', title: 'Sin automerge: la PR espera a una persona', detail: clean.replace(/^Not automerged:\s*/i, '') || undefined };
    if (AUTOMERGE_OFF.test(clean)) return { tone: 'human', title: 'GitHub rechazó el automerge: la PR espera a una persona', detail: clean };
    if (agent === 'Triaje') {
        const [tag, ...rest] = clean.split(':');
        const detail = rest.join(':').trim() || undefined;
        if (/easy-call/i.test(tag)) return { tone: 'go', title: 'Es sencillo: lo implementa un agente sin preguntar', detail };
        if (/needs-a-human/i.test(tag)) return { tone: 'human', title: 'Necesita a una persona antes de seguir', detail };
        if (/blocked/i.test(tag)) return { tone: 'stop', title: 'Bloqueado: no puede seguir', detail };
        return { tone: 'go', title: 'Resultado del triaje', detail: clean };
    }
    if (agent === 'Revisión') {
        const pass = /\bPASS\b/.test(clean) && !/\bFAIL\b/.test(clean);
        return { tone: pass ? 'go' : 'human', title: pass ? 'La revisión aprueba la PR' : 'La revisión deja cosas por decidir', detail: clean };
    }
    return null;
}

const GITHUB_REF = /https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/(?:pull|issues)\/(\d+)\S*?(?=[\s,.;)]*(?:\s|$))/g;
const ANY_URL = /https?:\/\/\S+?(?=[\s,.;)]*(?:\s|$))/g;

/** A pull request or issue link reads as `#68` (the step above already links it); any other URL goes. */
export function withoutUrls(text: string): string {
    return text.replace(GITHUB_REF, '#$1').replace(ANY_URL, '').replace(/\s{2,}/g, ' ').trim();
}

function runState(run: TraceRun): StepState {
    if (run.status !== 'completed') return 'running';
    if (run.conclusion === 'success') return 'done';
    if (run.conclusion === 'failure' || run.conclusion === 'timed_out') return 'failed';
    return 'other';
}

const isLabel = (event: TraceEvent): boolean => event.kind === 'label-added' || event.kind === 'label-removed';

/** The automerge verdict is posted after GitHub merged; it belongs right after the review's own verdict. */
function placeAutomergeVerdict(events: TraceEvent[], runsById: Map<number, TraceRun>): TraceEvent[] {
    const index = events.findIndex((e) => e.kind === 'comment' && isAutomergeVerdict(e.title));
    if (index === -1) return events;
    const rest = events.filter((_, i) => i !== index);
    let review = -1;
    rest.forEach((e, i) => {
        if (e.kind === 'comment' && e.runId !== undefined && runsById.get(e.runId)?.agent === 'Revisión') review = i;
    });
    if (review === -1) return events;
    return [...rest.slice(0, review + 1), events[index], ...rest.slice(review + 1)];
}

/** `now` closes an open ticket's last stop. */
export function traceStory(trace: IssueTrace, now: number = Date.now()): TraceStory {
    const retried = retriedRunIds(trace);
    const runsById = new Map(trace.runs.map((run) => [run.id, run]));
    const events = placeAutomergeVerdict(
        trace.events.filter((e) => !(isLabel(e) && NOISE_LABELS.has(e.title))),
        runsById,
    );
    const autoMerged = events.some((e) => e.kind === 'comment' && AUTOMERGE_ON.test(e.title));
    const items: StoryItem[] = [];

    for (let i = 0; i < events.length; i++) {
        const event = events[i];
        const where = event.pr ? `la PR #${event.pr}` : 'el ticket';

        if (isLabel(event)) {
            // Consecutive changes on the same ticket or PR fold into one line, unless a stop splits them.
            const changes: LabelChange[] = [];
            let j = i;
            for (; j < events.length && isLabel(events[j]) && events[j].pr === event.pr && (j === i || Date.parse(events[j].at) - Date.parse(events[j - 1].at) < PAUSE_MIN_MS); j++) {
                changes.push({ name: events[j].title, color: events[j].color ?? null, removed: events[j].kind === 'label-removed' });
            }
            items.push({ kind: 'labels', at: event.at, ...(event.pr === undefined ? {} : { pr: event.pr }), changes });
            i = j - 1;
            continue;
        }

        switch (event.kind) {
            // No `@actor`: the factory files and labels everything with its own account, so it names nobody.
            case 'created':
                items.push({ kind: 'step', at: event.at, state: 'done', title: 'Ticket abierto', actor: 'persona', who: 'Persona', description: event.title, url: event.url });
                break;
            case 'run': {
                const run = event.runId === undefined ? undefined : runsById.get(event.runId);
                if (!run) break;
                const system = run.agent === 'Tests' || run.agent === 'Despliegue';
                items.push({
                    kind: 'step',
                    at: run.startedAt,
                    state: runState(run),
                    title: agentName(run.agent),
                    actor: system ? 'sistema' : 'agente',
                    who: system ? 'GitHub Actions' : 'Agente',
                    description: AGENT_DOES[run.agent] ?? run.title,
                    runId: run.id,
                    durationMs: run.durationMs,
                    url: run.url,
                    linkText: 'ver en GitHub',
                    ...(retried.has(run.id) ? { retry: true } : {}),
                });
                break;
            }
            case 'comment': {
                const run = event.runId === undefined ? undefined : runsById.get(event.runId);
                const verdict = verdictFor(event.title, run?.agent ?? null);
                if (verdict) {
                    items.push({ kind: 'decision', at: event.at, by: run ? agentName(run.agent) : 'reglas de la factory', ...verdict, url: event.url });
                } else {
                    items.push({
                        kind: 'comment',
                        at: event.at,
                        by: run ? agentName(run.agent) : 'GitHub',
                        ...(event.pr === undefined ? {} : { pr: event.pr }),
                        text: withoutUrls(event.title),
                        url: event.url,
                    });
                }
                break;
            }
            case 'pr-linked': {
                const number = Number(/^#(\d+)/.exec(event.title)?.[1]);
                const own = trace.pullRequests.find((pr) => pr.number === number);
                const byAgent = own?.branch.startsWith('agent/') ?? false;
                items.push({ kind: 'step', at: event.at, state: 'done', title: `Pull request #${number || '?'}`, actor: byAgent ? 'agente' : 'persona', who: byAgent ? 'Agente implementer' : 'Persona', url: event.url, linkText: 'abrir PR' });
                break;
            }
            case 'merged':
                items.push({ kind: 'step', at: event.at, state: 'done', title: `PR #${event.pr ?? '?'} mergeada`, actor: autoMerged ? 'sistema' : 'persona', who: autoMerged ? 'GitHub · automerge' : 'Persona' });
                break;
            case 'closed':
                if (event.pr) items.push({ kind: 'note', at: event.at, text: `PR #${event.pr} cerrada` });
                else items.push({ kind: 'step', at: event.at, state: 'done', title: 'Ticket cerrado', actor: 'sistema', who: 'GitHub' });
                break;
            case 'reopened':
                items.push({ kind: 'step', at: event.at, state: 'done', title: 'Ticket reabierto', actor: 'persona', who: 'Persona' });
                break;
            case 'review':
                items.push({ kind: 'note', at: event.at, text: `Review en ${where}: ${event.title}${event.detail ? ` — ${event.detail}` : ''}`, url: event.url });
                break;
            case 'ready':
                items.push({ kind: 'note', at: event.at, text: `${event.pr ? `PR #${event.pr}` : 'Ticket'} lista para revisión` });
                break;
            case 'auto-merge':
                items.push({ kind: 'note', at: event.at, text: `${event.pr ? `PR #${event.pr}` : 'Ticket'}: auto-merge activado` });
                break;
        }
    }

    const withPauses = addPauses(trace, items, now);
    const gate = openGate(trace, events);
    if (gate) withPauses.push(gate);

    const running = trace.runs.find((run) => run.status !== 'completed');
    const headline: TraceStory['headline'] =
        trace.issue.state === 'closed'
            ? { text: 'Terminado', tone: 'done' }
            : running
              ? { text: `Trabajando: ${agentName(running.agent)}`, tone: 'running' }
              : gate
                ? { text: 'Hace falta una persona', tone: 'human' }
                : { text: 'Esperando el siguiente paso', tone: 'idle' };
    return { headline, items: withPauses };
}

/** The stops between items, where the ticket sat with no agent on it; an open ticket's last one runs until `now`. */
function addPauses(trace: IssueTrace, items: StoryItem[], now: number): StoryItem[] {
    const flow = ticketFlow(trace, now);
    const out: StoryItem[] = [];
    let lastEnd: number | null = null;
    const pauseUntil = (to: number): void => {
        if (lastEnd === null) return;
        const pause = pauseBetween(flow, lastEnd, to);
        if (pause) out.push({ kind: 'pause', at: new Date(pause.from).toISOString(), durationMs: pause.to - pause.from, onPerson: pause.onPerson });
    };
    for (const item of items) {
        if (item.kind === 'gate' || item.kind === 'pause') continue;
        const at = Date.parse(item.at);
        pauseUntil(at);
        // A run ends after it starts: its own time is not a stop.
        const end = item.kind === 'step' && item.durationMs ? at + item.durationMs : at;
        lastEnd = Math.max(lastEnd ?? end, end);
        out.push(item);
    }
    if (trace.issue.state === 'open') pauseUntil(now);
    return out;
}

/** Where the factory stopped for a person, as the last item, or null when it hasn't. */
function openGate(trace: IssueTrace, events: TraceEvent[]): Extract<StoryItem, { kind: 'gate' }> | null {
    if (trace.issue.state !== 'open') return null;
    const colorOf = (name: string, fallback: string): string => events.find((e) => e.title === name && e.color)?.color ?? fallback;
    const labels = trace.issue.labels;
    if (labels.includes('needs-a-human')) {
        return {
            kind: 'gate',
            title: 'Le toca a una persona',
            text: 'La factory se ha parado aquí. Responde lo que pregunta el triaje en el ticket y pon la etiqueta',
            label: { name: 'agent:implement', color: colorOf('agent:implement', IMPLEMENT_COLOR), removed: false },
            url: trace.issue.url,
        };
    }
    if (labels.includes('agent:blocked')) {
        return {
            kind: 'gate',
            title: 'Le toca a una persona',
            text: 'Un agente falló y la factory se ha parado. Mira sus logs, arregla lo que haga falta y vuelve a poner la etiqueta',
            label: { name: 'agent:triage', color: colorOf('agent:triage', TRIAGE_COLOR), removed: false },
            url: trace.issue.url,
        };
    }
    const waitingPr = events.some((e) => e.kind === 'comment' && AUTOMERGE_OFF.test(e.title)) && !events.some((e) => e.kind === 'merged');
    const pr = trace.pullRequests.find((p) => p.state === 'open');
    if (waitingPr && pr) {
        return { kind: 'gate', title: 'Le toca a una persona', text: `La pull request #${pr.number} no se mergea sola. Revísala y mergéala.`, url: pr.url };
    }
    return null;
}

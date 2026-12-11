import { describe, expect, it } from 'vitest';
import type { IssueSummary, IssueTrace, TraceEvent, TraceRun } from './factory-trace';
import { traceStory, verdictFor, withoutUrls, type StoryItem } from './factory-story';

const REPO = 'https://github.com/acme/bank';

function issue(overrides: Partial<IssueSummary> = {}): IssueSummary {
    return {
        number: 67,
        title: 'Los importes de cuatro cifras salen sin punto de millares',
        url: `${REPO}/issues/67`,
        state: 'closed',
        author: 'lucia',
        createdAt: '2026-12-11T14:14:27Z',
        closedAt: '2026-12-11T14:22:10Z',
        stateReason: 'completed',
        labels: [],
        stage: 'Hecho',
        stageLabel: null,
        ...overrides,
    };
}

function run(id: number, agent: string, overrides: Partial<TraceRun> = {}): TraceRun {
    return { id, agent, workflow: agent, title: `${agent} #67`, event: 'issues', status: 'completed', conclusion: 'success', startedAt: '2026-12-11T14:14:32Z', durationMs: 151_000, url: `${REPO}/actions/runs/${id}`, jobs: [], ...overrides };
}

function trace(events: TraceEvent[], runs: TraceRun[] = [], overrides: Partial<IssueTrace> = {}): IssueTrace {
    return { issue: issue(), events, runs, pullRequests: [], summary: { leadTimeMs: null, agentTimeMs: 0, runCount: runs.length, failedRuns: 0 }, ...overrides };
}

const kinds = (items: StoryItem[]): string[] => items.map((item) => item.kind);

describe('verdictFor', () => {
    it('reads the triage tag the apply job branches on', () => {
        expect(verdictFor('easy-call: a single option in one helper.', 'Triaje')).toEqual({ tone: 'go', title: 'Es sencillo: lo implementa un agente sin preguntar', detail: 'a single option in one helper.' });
        expect(verdictFor("needs-a-human: I couldn't reproduce it.", 'Triaje')?.tone).toBe('human');
        expect(verdictFor('blocked: the schema is missing.', 'Triaje')?.tone).toBe('stop');
    });

    it('reads the review verdict and the automerge step, whoever posted it', () => {
        expect(verdictFor('Standards: PASS', 'Revisión')).toMatchObject({ tone: 'go', title: 'La revisión aprueba la PR' });
        expect(verdictFor('Standards: FAIL', 'Revisión')?.tone).toBe('human');
        expect(verdictFor('Automerge on: this merges into `main` once Run tests passes. <!-- factory:status -->', null)?.tone).toBe('go');
        expect(verdictFor('Not automerged: Spec is not PASS. This one waits for a person.', null)).toMatchObject({ tone: 'human', detail: 'Spec is not PASS. This one waits for a person.' });
    });

    it('leaves any other comment alone', () => {
        expect(verdictFor('Implementer run success — logs.', 'Implementación')).toBeNull();
        expect(verdictFor('Looks good to me', null)).toBeNull();
    });
});

describe('withoutUrls', () => {
    it('turns pull request and issue links into #n and drops any other URL', () => {
        expect(withoutUrls(`Implementer run success — logs. Pull request: ${REPO}/pull/68, from agent/issue-67-48800664318.`)).toBe('Implementer run success — logs. Pull request: #68, from agent/issue-67-48800664318.');
        expect(withoutUrls(`See ${REPO}/issues/12#issuecomment-1 and https://example.com/x.`)).toBe('See #12 and .');
    });
});

describe('traceStory', () => {
    it('tells a ticket the factory took all the way: steps, decisions, comments and label lines', () => {
        const story = traceStory(
            trace(
                [
                    { at: '2026-12-11T14:14:27Z', kind: 'created', title: 'Los importes…', actor: 'lucia', url: `${REPO}/issues/67` },
                    { at: '2026-12-11T14:14:29Z', kind: 'label-added', title: 'agent:triage', color: '5319E7' },
                    { at: '2026-12-11T14:14:32Z', kind: 'run', title: 'Triaje', runId: 1 },
                    { at: '2026-12-11T14:14:52Z', kind: 'label-removed', title: 'agent:triage', color: '5319E7' },
                    { at: '2026-12-11T14:14:54Z', kind: 'label-added', title: 'agent:in-progress', color: 'FBCA04' },
                    { at: '2026-12-11T14:16:55Z', kind: 'comment', title: 'easy-call: a single option in one helper.', runId: 1, url: `${REPO}/issues/67#c1` },
                    { at: '2026-12-11T14:16:56Z', kind: 'label-added', title: 'agent:implement', color: '5319E7' },
                    { at: '2026-12-11T14:16:56Z', kind: 'label-removed', title: 'agent:in-progress', color: 'FBCA04' },
                    { at: '2026-12-11T14:16:59Z', kind: 'run', title: 'Implementación', runId: 2 },
                    { at: '2026-12-11T14:19:18Z', kind: 'pr-linked', title: '#68 Los importes…', url: `${REPO}/pull/68` },
                    { at: '2026-12-11T14:19:21Z', kind: 'comment', title: `Implementer run success — logs. Pull request: ${REPO}/pull/68`, runId: 2 },
                    { at: '2026-12-11T14:19:22Z', kind: 'run', title: 'Revisión', runId: 3 },
                    { at: '2026-12-11T14:22:03Z', kind: 'comment', title: 'Standards: PASS', runId: 3, pr: 68 },
                    { at: '2026-12-11T14:22:09Z', kind: 'merged', title: 'Mergeado', pr: 68 },
                    { at: '2026-12-11T14:22:09Z', kind: 'closed', title: 'Cerrado', pr: 68 },
                    { at: '2026-12-11T14:22:10Z', kind: 'closed', title: 'Cerrado' },
                    { at: '2026-12-11T14:22:12Z', kind: 'comment', title: 'Automerge on: this merges into `main` once Run tests passes.', pr: 68 },
                ],
                [run(1, 'Triaje'), run(2, 'Implementación'), run(3, 'Revisión')],
                { pullRequests: [{ number: 68, title: 'Los importes…', url: `${REPO}/pull/68`, state: 'merged', branch: 'agent/issue-67-48800664318', mergedAt: '2026-12-11T14:22:09Z' }] },
            ),
        );

        expect(story.headline).toEqual({ text: 'Terminado', tone: 'done' });
        // agent:in-progress is gone; the automerge verdict moves up to sit after the review's.
        expect(kinds(story.items)).toEqual(['step', 'labels', 'step', 'labels', 'decision', 'labels', 'step', 'step', 'comment', 'step', 'decision', 'decision', 'step', 'note', 'step']);
        expect(story.items[0]).toMatchObject({ kind: 'step', title: 'Ticket abierto', actor: 'persona', who: 'Persona' });
        expect(story.items[1]).toEqual({ kind: 'labels', at: '2026-12-11T14:14:29Z', changes: [{ name: 'agent:triage', color: '5319E7', removed: false }] });
        expect(story.items[2]).toMatchObject({ kind: 'step', title: 'Agente de triaje', actor: 'agente', runId: 1, state: 'done' });
        expect(story.items[4]).toMatchObject({ kind: 'decision', by: 'Agente de triaje', tone: 'go' });
        expect(story.items[7]).toMatchObject({ kind: 'step', title: 'Pull request #68', actor: 'agente', linkText: 'abrir PR' });
        expect(story.items[8]).toMatchObject({ kind: 'comment', by: 'Agente implementer', text: 'Implementer run success — logs. Pull request: #68' });
        expect(story.items[11]).toMatchObject({ kind: 'decision', by: 'reglas de la factory', title: 'Se mergea sola cuando pasen los tests' });
        expect(story.items[12]).toMatchObject({ kind: 'step', title: 'PR #68 mergeada', actor: 'sistema', who: 'GitHub · automerge' });
        expect(story.items[14]).toMatchObject({ kind: 'step', title: 'Ticket cerrado' });
    });

    it('ends on a gate when the triage asks for a person, naming the label that lets the factory go on', () => {
        const story = traceStory(
            trace(
                [
                    { at: '2026-12-11T12:05:15Z', kind: 'created', title: 'Los importes negativos…' },
                    { at: '2026-12-11T12:05:18Z', kind: 'run', title: 'Triaje', runId: 1 },
                    { at: '2026-12-11T12:07:53Z', kind: 'comment', title: "needs-a-human: I couldn't reproduce it.", runId: 1 },
                    { at: '2026-12-11T12:07:56Z', kind: 'label-added', title: 'needs-a-human', color: 'D93F0B' },
                ],
                [run(1, 'Triaje', { startedAt: '2026-12-11T12:05:18Z' })],
                { issue: issue({ state: 'open', closedAt: null, labels: ['needs-a-human'] }) },
            ),
            Date.parse('2026-12-11T12:10:00Z'),
        );
        expect(story.headline).toEqual({ text: 'Hace falta una persona', tone: 'human' });
        expect(story.items.at(-1)).toMatchObject({ kind: 'gate', label: { name: 'agent:implement', color: '5319E7' }, url: `${REPO}/issues/67` });
        expect(story.items[2]).toMatchObject({ kind: 'decision', tone: 'human', detail: "I couldn't reproduce it." });
    });

    it('says which agent is working while a run is in progress, and a failed run is a failed step', () => {
        const working = traceStory(trace([{ at: '2026-12-11T12:05:18Z', kind: 'run', title: 'Triaje', runId: 1 }], [run(1, 'Triaje', { status: 'in_progress', conclusion: null, durationMs: null })], { issue: issue({ state: 'open', closedAt: null }) }));
        expect(working.headline).toEqual({ text: 'Trabajando: Agente de triaje', tone: 'running' });
        expect(working.items[0]).toMatchObject({ state: 'running' });

        const failed = traceStory(trace([{ at: '2026-12-11T12:05:18Z', kind: 'run', title: 'Tests', runId: 1 }], [run(1, 'Tests', { conclusion: 'failure' })]));
        expect(failed.items[0]).toMatchObject({ state: 'failed', actor: 'sistema', title: 'Tests (CI)' });
    });

    it('asks a person to merge when the review leaves the PR for one', () => {
        const story = traceStory(
            trace([{ at: '2026-12-11T12:05:18Z', kind: 'comment', title: 'Not automerged: it touches `db/migrations/0003.sql`.', pr: 70 }], [], {
                issue: issue({ state: 'open', closedAt: null }),
                pullRequests: [{ number: 70, title: 'x', url: `${REPO}/pull/70`, state: 'open', branch: 'agent/issue-67-1234567', mergedAt: null }],
            }),
        );
        expect(story.items.at(-1)).toMatchObject({ kind: 'gate', url: `${REPO}/pull/70` });
    });

    it('marks the stops of half an hour or more: on a person while needs-a-human is on, on nobody otherwise', () => {
        const events: TraceEvent[] = [
            { at: '2026-12-11T09:00:00Z', kind: 'created', title: 'x' },
            { at: '2026-12-11T10:00:00Z', kind: 'run', title: 'Triaje', runId: 1 },
            { at: '2026-12-11T10:02:00Z', kind: 'label-added', title: 'needs-a-human', color: 'D93F0B' },
            { at: '2026-12-11T12:02:00Z', kind: 'label-removed', title: 'needs-a-human', color: 'D93F0B' },
            { at: '2026-12-11T12:10:00Z', kind: 'run', title: 'Triaje', runId: 2 },
        ];
        const runs = [run(1, 'Triaje', { startedAt: '2026-12-11T10:00:00Z', durationMs: 120_000, conclusion: 'failure' }), run(2, 'Triaje', { startedAt: '2026-12-11T12:10:00Z', durationMs: 120_000 })];
        const story = traceStory(trace(events, runs, { issue: issue({ state: 'open', closedAt: null, createdAt: '2026-12-11T09:00:00Z' }) }), Date.parse('2026-12-11T13:12:00Z'));

        expect(kinds(story.items)).toEqual(['step', 'pause', 'step', 'labels', 'pause', 'labels', 'step', 'pause']);
        expect(story.items[1]).toEqual({ kind: 'pause', at: '2026-12-11T09:00:00.000Z', durationMs: 3_600_000, onPerson: false });
        expect(story.items[4]).toEqual({ kind: 'pause', at: '2026-12-11T10:02:00.000Z', durationMs: 7_200_000, onPerson: true });
        // An open ticket's last stop runs until now, counted from the end of the last run.
        expect(story.items[7]).toMatchObject({ kind: 'pause', at: '2026-12-11T12:12:00.000Z', durationMs: 3_600_000 });
        // The second triage comes after a failed one.
        expect(story.items[2]).not.toHaveProperty('retry');
        expect(story.items[6]).toMatchObject({ kind: 'step', retry: true });
    });
});

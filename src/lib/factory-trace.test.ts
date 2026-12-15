import { describe, expect, it } from 'vitest';
import {
    agentForWorkflow,
    commentHeadline,
    computeMetrics,
    createFetchClient,
    handleFactoryQuery,
    importantJobs,
    labelColor,
    loadTrace,
    median,
    parseIssue,
    pullRequestOutcomes,
    parseRun,
    pullRequestImplements,
    readFactoryConfig,
    runIdInBranch,
    runIdsInText,
    runMentionsIssue,
    stageFor,
    tailLog,
    timelineEvents,
    type GitHubClient,
    type TraceJob,
} from './factory-trace';
import { formatDuration } from './factory-format';

const REPO = 'https://github.com/acme/bank';

function fakeClient(responses: Record<string, unknown>, logs: Record<string, string> = {}): GitHubClient & { calls: string[] } {
    const calls: string[] = [];
    return {
        calls,
        getJson: async (path: string): Promise<unknown> => {
            calls.push(path);
            if (!(path in responses)) throw new Error(`unexpected ${path}`);
            return responses[path];
        },
        getText: async (path: string): Promise<string> => {
            calls.push(path);
            return logs[path] ?? '';
        },
    };
}

interface RunFixture {
    id: number;
    path: string;
    title: string;
    event?: string;
    conclusion?: string | null;
    status?: string;
    start?: string;
    end?: string;
}

function run({ id, path, title, event = 'issues', conclusion = 'success', status = 'completed', start = '2026-12-11T12:05:20Z', end = '2026-12-11T12:08:00Z' }: RunFixture): Record<string, unknown> {
    return {
        id,
        name: path,
        path: `.github/workflows/${path}`,
        display_title: title,
        event,
        status,
        conclusion,
        run_started_at: start,
        created_at: start,
        updated_at: end,
        html_url: `${REPO}/actions/runs/${id}`,
    };
}

const issue65 = {
    number: 65,
    title: 'Los importes negativos se ven sin el signo menos',
    html_url: `${REPO}/issues/65`,
    state: 'closed',
    user: { login: 'lucia' },
    created_at: '2026-12-11T12:05:00Z',
    closed_at: '2026-12-11T13:05:00Z',
    labels: [{ name: 'agent:in-review' }],
};

describe('vocabulary', () => {
    it.each([
        ['.github/workflows/agent-triage.yml', 'Triaje'],
        ['.github/workflows/agent-implement.yml', 'Implementación'],
        ['.github/workflows/agent-implement-spec.yml', 'Implementación de spec'],
        ['.github/workflows/agent-review.yml', 'Revisión'],
        ['.github/workflows/run-tests.yml', 'Tests'],
        ['.github/workflows/copilot-setup-steps.yml', null],
    ])('maps %s to %s', (path, agent) => {
        expect(agentForWorkflow(path)).toBe(agent);
    });

    it.each([
        ['closed', ['agent:in-progress'], 'Hecho'],
        ['open', ['agent:triage', 'agent:in-progress'], 'Agente trabajando'],
        ['open', ['needs-a-human'], 'Necesita una persona'],
        ['open', ['spec:36'], 'Sin triaje'],
    ])('stage of a %s ticket with %j is %s', (state, labels, stage) => {
        expect(stageFor(state, labels)).toBe(stage);
    });
});

describe('links between runs and tickets', () => {
    it('finds run ids in comments and agent branches', () => {
        expect(runIdsInText(`Building — [logs](${REPO}/actions/runs/48289896847). [again](${REPO}/actions/runs/12)`)).toEqual([48289896847, 12]);
        expect(runIdInBranch('agent/spec-36-ticket-47-48289896847')).toBe(48289896847);
        expect(runIdInBranch('feature/whatever-48289896847')).toBeNull();
    });

    it('matches runs by run-name #<n> and, for older runs, by the issue title', () => {
        const issue = { number: 6, title: 'Exportar CSV' };
        expect(runMentionsIssue(run({ id: 1, path: 'agent-triage.yml', title: 'Triage #6 · agent:triage' }), issue)).toBe(true);
        expect(runMentionsIssue(run({ id: 2, path: 'agent-triage.yml', title: 'Triage #65 · agent:triage' }), issue)).toBe(false);
        expect(runMentionsIssue(run({ id: 3, path: 'agent-triage.yml', title: 'Exportar CSV' }), issue)).toBe(true);
        expect(runMentionsIssue(run({ id: 4, path: 'agent-review.yml', title: 'Review PR #6 · agent:review', event: 'pull_request' }), issue)).toBe(false);
    });

    it.each([
        [{ head: { ref: 'agent/issue-12-48289896847' } }, true],
        [{ head: { ref: 'agent/spec-3-ticket-12-48289896847' } }, true],
        [{ head: { ref: 'agent/spec-3-ticket-120-48289896847' } }, false],
        [{ head: { ref: 'feat/x' }, body: 'Closes #12.' }, true],
        [{ head: { ref: 'feat/x' }, body: 'Follows #12, closes #120' }, false],
    ])('tells whether a PR implements ticket #12: %j', (pr, expected) => {
        expect(pullRequestImplements(pr, 12)).toBe(expected);
    });

    it('drops skipped runs, push runs and workflows outside the factory', () => {
        expect(parseRun(run({ id: 1, path: 'agent-triage.yml', title: 'x', conclusion: 'skipped' }))).toBeNull();
        expect(parseRun(run({ id: 2, path: 'copilot-setup-steps.yml', title: 'x' }))).toBeNull();
        expect(parseRun(run({ id: 4, path: 'agent-implement-spec.yml', title: 'fix: x', event: 'push', conclusion: 'failure' }))).toBeNull();
        expect(parseRun(run({ id: 3, path: 'agent-triage.yml', title: 'x' }))).toMatchObject({ agent: 'Triaje', durationMs: 160_000 });
    });

    it('shows only the agent job, plus any plumbing job that failed', () => {
        const job = (name: string, conclusion = 'success'): TraceJob => ({ id: 0, name, status: 'completed', conclusion, startedAt: null, durationMs: null, url: '', steps: [] });
        const names = (jobs: TraceJob[]): string[] => jobs.map((j) => j.name);
        expect(names(importantJobs([job('triage'), job('apply'), job('finish')]))).toEqual(['triage']);
        expect(names(importantJobs([job('survey'), job('implement'), job('chain')]))).toEqual(['implement']);
        expect(names(importantJobs([job('triage'), job('apply', 'failure'), job('finish')]))).toEqual(['triage', 'apply']);
        expect(names(importantJobs([job('survey'), job('chain')]))).toEqual(['survey', 'chain']);
    });

    it('gives a running run no duration', () => {
        expect(parseRun(run({ id: 1, path: 'agent-implement.yml', title: 'x', status: 'in_progress', conclusion: null }))?.durationMs).toBeNull();
    });
});

describe('parseIssue', () => {
    it('keeps the label that sets the stage, with its colour', () => {
        const issue = parseIssue({ ...issue65, state: 'open', labels: [{ name: 'spec:36', color: 'bfd4f2' }, { name: 'needs-a-human', color: 'd93f0b' }] });
        expect(issue).toMatchObject({ stage: 'Necesita una persona', stageLabel: { name: 'needs-a-human', color: 'D93F0B' } });
    });

    it('has no stage label when closed or unlabelled', () => {
        expect(parseIssue(issue65).stageLabel).toBeNull();
        expect(parseIssue({ ...issue65, state: 'open', labels: [] }).stageLabel).toBeNull();
    });
});

describe('labelColor', () => {
    it('accepts only a six-digit hex colour', () => {
        expect(labelColor('fbca04')).toBe('FBCA04');
        expect(labelColor('red;background:url(x)')).toBeNull();
        expect(labelColor(undefined)).toBeNull();
    });
});

describe('timelineEvents', () => {
    it('keeps dated entries, links PRs and drops commits', () => {
        const events = timelineEvents([
            { event: 'labeled', created_at: '2026-12-11T12:05:16Z', label: { name: 'agent:triage', color: '5319e7' }, actor: { login: 'lucia' } },
            { event: 'committed', sha: 'abc' },
            { event: 'commented', created_at: '2026-12-11T12:07:53Z', body: '**`needs-a-human`**: I couldn\'t reproduce it.\n\n[Logs](https://github.com/acme/bank/actions/runs/99)', html_url: 'c' },
            { event: 'cross-referenced', created_at: '2026-12-11T12:09:00Z', source: { issue: { number: 70, title: 'Fix sign', html_url: 'p', pull_request: {} } } },
            { event: 'cross-referenced', created_at: '2026-12-11T12:09:00Z', source: { issue: { number: 71, title: 'Another issue' } } },
        ]);
        expect(events.map((e) => e.kind)).toEqual(['label-added', 'comment', 'pr-linked']);
        expect(events[0]).toMatchObject({ title: 'agent:triage', color: '5319E7' });
        expect(events[1]).toMatchObject({ title: "needs-a-human: I couldn't reproduce it.", runId: 99 });
        expect(events[2]).toMatchObject({ kind: 'pr-linked', title: '#70 Fix sign', url: 'p' });
    });

    it('tags events from a pull request with its number', () => {
        expect(timelineEvents([{ event: 'merged', created_at: '2026-12-11T13:00:00Z' }], 70)).toEqual([
            { at: '2026-12-11T13:00:00Z', kind: 'merged', title: 'Mergeado', pr: 70 },
        ]);
    });

    it('shortens long comment headlines and skips HTML comments', () => {
        expect(commentHeadline('<!-- factory:status -->\n\n## Standards: PASS\nmore')).toBe('Standards: PASS');
        expect(commentHeadline('x'.repeat(200), 10)).toBe(`${'x'.repeat(9)}…`);
        expect(commentHeadline('Building — [logs](https://github.com/acme/bank/actions/runs/1).')).toBe('Building — logs.');
    });
});

describe('loadTrace', () => {
    const triageRun = run({ id: 101, path: 'agent-triage.yml', title: 'Triage #65 · agent:triage', start: '2026-12-11T12:05:20Z', end: '2026-12-11T12:08:00Z' });
    const implementRun = run({ id: 102, path: 'agent-implement.yml', title: 'Implement #65 · agent:implement', start: '2026-12-11T12:10:00Z', end: '2026-12-11T12:20:00Z' });
    const reviewRun = run({ id: 103, path: 'agent-review.yml', title: 'Review PR #70 · agent:review', event: 'pull_request', conclusion: 'failure', start: '2026-12-11T12:21:00Z', end: '2026-12-11T12:25:00Z' });
    const otherRun = run({ id: 104, path: 'agent-triage.yml', title: 'Triage #66 · agent:triage' });
    const skipped = run({ id: 105, path: 'agent-implement.yml', title: 'Triage #65 · agent:triage', conclusion: 'skipped' });
    const deployRun = run({ id: 106, path: 'deploy.yml', title: 'Deploy to Vercel', event: 'workflow_run', start: '2026-12-11T13:05:00Z', end: '2026-12-11T13:07:00Z' });
    const mainTestsRun = run({ id: 107, path: 'run-tests.yml', title: 'Fix sign (#70)', event: 'push', start: '2026-12-11T13:00:10Z', end: '2026-12-11T13:04:00Z' });

    const responses: Record<string, unknown> = {
        'issues/65': issue65,
        'issues/65/timeline?per_page=100': [
            { event: 'labeled', created_at: '2026-12-11T12:05:16Z', label: { name: 'agent:triage' } },
            { event: 'commented', created_at: '2026-12-11T12:20:00Z', body: `Built — [logs](${REPO}/actions/runs/102)` },
            { event: 'cross-referenced', created_at: '2026-12-11T12:19:00Z', source: { issue: { number: 70, title: 'Fix sign', pull_request: {} } } },
        ],
        'actions/runs?per_page=100&created=%3E%3D2026-12-11': { workflow_runs: [otherRun, skipped, triageRun] },
        'pulls/70': { number: 70, title: 'Fix sign', html_url: `${REPO}/pull/70`, state: 'closed', merged_at: '2026-12-11T13:00:00Z', merge_commit_sha: 'abc123', head: { ref: 'agent/issue-65-102' } },
        'actions/runs?per_page=20&head_sha=abc123': { workflow_runs: [deployRun, mainTestsRun] },
        'issues/70/timeline?per_page=100': [{ event: 'merged', created_at: '2026-12-11T13:00:00Z' }],
        'actions/runs?per_page=50&branch=agent%2Fissue-65-102': { workflow_runs: [reviewRun] },
        'actions/runs/102': implementRun,
        'actions/runs/101/jobs?per_page=50': { jobs: [{ id: 9001, name: 'triage', status: 'completed', conclusion: 'success', started_at: '2026-12-11T12:05:25Z', completed_at: '2026-12-11T12:07:55Z', html_url: 'j', steps: [{ name: 'Run Claude', conclusion: 'success', started_at: '2026-12-11T12:05:30Z', completed_at: '2026-12-11T12:07:30Z' }] }] },
        'actions/runs/102/jobs?per_page=50': { jobs: [] },
        'actions/runs/103/jobs?per_page=50': { jobs: [] },
        'actions/runs/106/jobs?per_page=50': { jobs: [] },
    };

    it('links the triage, implement, review and deploy runs, in order, and leaves the rest out', async () => {
        const trace = await loadTrace(fakeClient(responses), 65);
        expect(trace?.runs.map((r) => [r.id, r.agent])).toEqual([
            [101, 'Triaje'],
            [102, 'Implementación'],
            [103, 'Revisión'],
            [106, 'Despliegue'],
        ]);
        expect(trace?.runs[0].jobs[0]).toMatchObject({ id: 9001, durationMs: 150_000, steps: [{ name: 'Run Claude', durationMs: 120_000 }] });
        expect(trace?.pullRequests).toEqual([{ number: 70, title: 'Fix sign', url: `${REPO}/pull/70`, state: 'merged', branch: 'agent/issue-65-102', mergedAt: '2026-12-11T13:00:00Z' }]);
    });

    it('orders the whole story by time and sums it up', async () => {
        const trace = await loadTrace(fakeClient(responses), 65);
        expect(trace?.events.map((e) => `${e.kind}${e.pr ? `@${e.pr}` : ''}`)).toEqual([
            'created',
            'label-added',
            'run',
            'run',
            'pr-linked',
            'comment',
            'run',
            'merged@70',
            'run',
        ]);
        expect(trace?.summary).toEqual({ leadTimeMs: 3_600_000, agentTimeMs: (160 + 600 + 240 + 120) * 1000, runCount: 4, failedRuns: 1 });
    });

    it('skips a linked run GitHub no longer has instead of failing', async () => {
        const client = fakeClient({
            ...responses,
            'issues/65/timeline?per_page=100': [{ event: 'commented', created_at: '2026-12-11T12:20:00Z', body: 'x /actions/runs/777' }],
        });
        const trace = await loadTrace(client, 65);
        expect(trace?.runs.map((r) => r.id)).toEqual([101]);
    });

    it('returns null for a pull request', async () => {
        expect(await loadTrace(fakeClient({ 'issues/70': { number: 70, pull_request: {} } }), 70)).toBeNull();
    });
});

describe('computeMetrics', () => {
    it('counts tickets by stage, the median lead time and each agent', () => {
        const issues = [
            parseIssue(issue65),
            parseIssue({ ...issue65, number: 66, state: 'open', closed_at: null, labels: [{ name: 'needs-a-human' }] }),
            parseIssue({ ...issue65, number: 67, closed_at: '2026-12-11T15:05:00Z' }),
        ];
        const runs = [
            run({ id: 1, path: 'agent-triage.yml', title: 'a' }),
            run({ id: 2, path: 'agent-triage.yml', title: 'b', conclusion: 'failure', end: '2026-12-11T12:06:20Z' }),
            run({ id: 3, path: 'agent-triage.yml', title: 'c', conclusion: 'skipped' }),
            run({ id: 4, path: 'agent-implement.yml', title: 'd', status: 'in_progress', conclusion: null }),
            run({ id: 5, path: 'copilot-setup-steps.yml', title: 'e' }),
        ];
        const metrics = computeMetrics(issues, runs);
        expect(metrics.tickets).toEqual({ open: 1, closed: 2, byStage: [{ stage: 'Hecho', count: 2 }, { stage: 'Necesita una persona', count: 1 }] });
        expect(metrics.leadTime).toEqual({ medianMs: 2 * 3_600_000, count: 2 });
        expect(metrics.agents).toEqual([
            { agent: 'Triaje', total: 2, success: 1, failure: 1, running: 0, medianDurationMs: 110_000, totalDurationMs: 220_000 },
            { agent: 'Implementación', total: 1, success: 0, failure: 0, running: 1, medianDurationMs: null, totalDurationMs: 0 },
        ]);
    });

    it('is empty with no data', () => {
        expect(computeMetrics([], [])).toEqual({
            tickets: { open: 0, closed: 0, byStage: [] },
            leadTime: { medianMs: null, count: 0 },
            agents: [],
            pullRequests: { total: 0, merged: 0, closedUnmerged: 0, open: 0 },
        });
        expect(median([])).toBeNull();
    });
});

describe('pullRequestOutcomes', () => {
    const pull = (number: number, branch: string, state: string, merged_at: string | null = null): Record<string, unknown> => ({ number, state, merged_at, head: { ref: branch } });

    it('counts only agent PRs, by how they ended', () => {
        const pulls = [
            pull(1, 'agent/ticket-65-101', 'closed', '2026-12-11T13:00:00Z'),
            pull(2, 'agent/ticket-66-102', 'closed'),
            pull(3, 'agent/ticket-67-103', 'open'),
            pull(4, 'spec/36', 'closed', '2026-12-11T14:00:00Z'),
            pull(5, 'feat/manual', 'closed'),
        ];
        expect(pullRequestOutcomes(pulls)).toEqual({ total: 3, merged: 1, closedUnmerged: 1, open: 1 });
    });

    it('feeds the overview from the pulls endpoint', async () => {
        // Each agent workflow's own runs; one that fails to load just counts nothing.
        const client = fakeClient({
            'issues?state=all&sort=created&direction=desc&per_page=50': [issue65, { number: 70, pull_request: {} }],
            'pulls?state=all&sort=created&direction=desc&per_page=100': [pull(2, 'agent/ticket-65-101', 'closed')],
        });
        const response = await handleFactoryQuery(new URLSearchParams(), client);
        expect(response.status).toBe(200);
        const body = response.body as { issues: unknown[]; metrics: { pullRequests: unknown } };
        expect(body.issues).toHaveLength(1);
        expect(body.metrics.pullRequests).toEqual({ total: 1, merged: 0, closedUnmerged: 1, open: 0 });
        expect(client.calls.some((path) => path.startsWith('actions/workflows/'))).toBe(true);
    });
});

describe('handleFactoryQuery', () => {
    it('refuses when unconfigured and validates ids', async () => {
        expect((await handleFactoryQuery(new URLSearchParams(), null)).status).toBe(503);
        expect((await handleFactoryQuery(new URLSearchParams('issue=1;rm'), fakeClient({}))).status).toBe(400);
        expect((await handleFactoryQuery(new URLSearchParams('job=../x'), fakeClient({}))).status).toBe(400);
    });

    it('returns the tail of a job log', async () => {
        const log = Array.from({ length: 500 }, (_, i) => `line ${i}`).join('\n');
        const response = await handleFactoryQuery(new URLSearchParams('job=9001'), fakeClient({}, { 'actions/jobs/9001/logs': log }));
        expect(response.status).toBe(200);
        const body = response.body as { text: string; truncated: boolean };
        expect(body.truncated).toBe(true);
        expect(body.text.split('\n')).toHaveLength(400);
        expect(body.text.endsWith('line 499')).toBe(true);
        expect(tailLog('a\nb')).toEqual({ text: 'a\nb', truncated: false });
        expect(tailLog('\u001b[36;1mRun Claude\u001b[0m\r\nok')).toEqual({ text: 'Run Claude\nok', truncated: false });
    });

    it('answers 502, not a stack trace, when GitHub fails', async () => {
        const response = await handleFactoryQuery(new URLSearchParams(), fakeClient({}));
        expect(response.status).toBe(502);
    });
});

describe('fetch client and config', () => {
    it('reads the token and the repo, falling back to FEEDBACK_REPO', () => {
        expect(readFactoryConfig({ FACTORY_GITHUB_TOKEN: 't', FEEDBACK_REPO: 'acme/bank' })).toEqual({ token: 't', repo: 'acme/bank' });
        expect(readFactoryConfig({ FACTORY_GITHUB_TOKEN: 't', FACTORY_REPO: 'not a repo' })).toBeNull();
        expect(readFactoryConfig({ FACTORY_REPO: 'acme/bank' })).toBeNull();
    });

    it('calls the repo path with the token and turns HTTP errors into GitHubError', async () => {
        const seen: { url: string; auth: string | null }[] = [];
        const fetcher = (async (url: string, init?: RequestInit) => {
            seen.push({ url, auth: new Headers(init?.headers).get('authorization') });
            return url.endsWith('/issues/1') ? new Response('{"number":1}') : new Response('nope', { status: 404 });
        }) as typeof fetch;
        const client = createFetchClient({ token: 'secret', repo: 'acme/bank' }, fetcher);
        expect(await client.getJson('issues/1')).toEqual({ number: 1 });
        await expect(client.getJson('issues/2')).rejects.toMatchObject({ status: 404 });
        expect(seen[0]).toEqual({ url: 'https://api.github.com/repos/acme/bank/issues/1', auth: 'Bearer secret' });
    });
});

describe('formatDuration', () => {
    it.each([
        [0, '0 s'],
        [45_000, '45 s'],
        [200_000, '3 min 20 s'],
        [180_000, '3 min'],
        [7_500_000, '2 h 5 min'],
        [3 * 86_400_000 + 4 * 3_600_000, '3 d 4 h'],
    ])('formats %i ms as %s', (ms, text) => {
        expect(formatDuration(ms)).toBe(text);
    });
});

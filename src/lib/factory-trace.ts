/**
 * Factory trace: rebuilds, from the GitHub API, what the software factory did
 * with a ticket (issue): its labels over time, the agent runs it set off
 * (with their jobs, steps and logs), the pull requests they opened and the
 * reviews on them. Also the board-wide metrics.
 *
 * Everything reads through an injectable `GitHubClient`, so the same code runs
 * in `astro dev` (`gh api` as you), in the Vercel function (server token) and
 * in the unit tests (fixtures).
 */

/** Reads the repo the factory runs on. `path` is relative to `repos/<owner>/<repo>/`. */
export interface GitHubClient {
    getJson(path: string): Promise<unknown>;
    getText(path: string): Promise<string>;
}

export interface TraceStep {
    name: string;
    conclusion: string | null;
    durationMs: number | null;
}

export interface TraceJob {
    id: number;
    name: string;
    status: string;
    conclusion: string | null;
    startedAt: string | null;
    durationMs: number | null;
    url: string;
    steps: TraceStep[];
}

export interface TraceRun {
    id: number;
    /** The agent (or pipeline stage) behind the workflow, in Spanish. */
    agent: string;
    workflow: string;
    title: string;
    event: string;
    status: string;
    conclusion: string | null;
    startedAt: string;
    durationMs: number | null;
    url: string;
    jobs: TraceJob[];
}

export type TraceEventKind =
    | 'created'
    | 'label-added'
    | 'label-removed'
    | 'comment'
    | 'run'
    | 'pr-linked'
    | 'review'
    | 'ready'
    | 'auto-merge'
    | 'merged'
    | 'closed'
    | 'reopened';

export interface TraceEvent {
    at: string;
    kind: TraceEventKind;
    title: string;
    detail?: string;
    url?: string;
    actor?: string;
    /** Pull request number when the event happened on a PR rather than on the ticket. */
    pr?: number;
    runId?: number;
    /** A label's GitHub colour (`5319E7`), so the chip matches the board and GitHub. */
    color?: string;
}

export interface TracePullRequest {
    number: number;
    title: string;
    url: string;
    state: string;
    branch: string;
    mergedAt: string | null;
}

export interface IssueSummary {
    number: number;
    title: string;
    url: string;
    state: string;
    author: string;
    createdAt: string;
    closedAt: string | null;
    /** GitHub's `state_reason`: `completed`, `not_planned`, `duplicate`, `reopened` or null. */
    stateReason: string | null;
    labels: string[];
    /** Where the factory has the ticket, in Spanish. */
    stage: string;
    /** The label that sets the stage, with its GitHub colour, to show as a chip; null when closed or unlabelled. */
    stageLabel: { name: string; color: string | null } | null;
}

export interface IssueTrace {
    issue: IssueSummary;
    events: TraceEvent[];
    runs: TraceRun[];
    pullRequests: TracePullRequest[];
    summary: {
        leadTimeMs: number | null;
        agentTimeMs: number;
        runCount: number;
        failedRuns: number;
    };
}

export interface AgentMetrics {
    agent: string;
    total: number;
    success: number;
    failure: number;
    running: number;
    medianDurationMs: number | null;
    /** Every run's duration added up. */
    totalDurationMs: number;
}

/** How the agents' pull requests (`agent/*` branches) ended. */
export interface PullRequestOutcomes {
    total: number;
    merged: number;
    /** Closed without merging: agent work thrown away. */
    closedUnmerged: number;
    open: number;
}

export interface FactoryMetrics {
    tickets: { open: number; closed: number; byStage: { stage: string; count: number }[] };
    leadTime: { medianMs: number | null; count: number };
    agents: AgentMetrics[];
    pullRequests: PullRequestOutcomes;
}

export interface FactoryOverview {
    issues: IssueSummary[];
    metrics: FactoryMetrics;
}

// ---------------------------------------------------------------------------
// Narrowing GitHub's JSON: it is untrusted input, so every field is checked.

type Json = Record<string, unknown>;

function obj(value: unknown): Json {
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Json) : {};
}

function arr(value: unknown): unknown[] {
    return Array.isArray(value) ? value : [];
}

function str(value: unknown): string {
    return typeof value === 'string' ? value : '';
}

function strOrNull(value: unknown): string | null {
    return typeof value === 'string' && value !== '' ? value : null;
}

function num(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function login(value: unknown): string {
    return str(obj(value).login);
}

/** Milliseconds between two ISO dates, or null when either is missing or they run backwards. */
export function durationBetween(start: string | null, end: string | null): number | null {
    if (!start || !end) return null;
    const ms = Date.parse(end) - Date.parse(start);
    return Number.isFinite(ms) && ms >= 0 ? ms : null;
}

export function median(values: number[]): number | null {
    if (values.length === 0) return null;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 1 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

// ---------------------------------------------------------------------------
// Vocabulary: workflows → agents, labels → stages.

const AGENT_BY_WORKFLOW: Record<string, string> = {
    'agent-triage.yml': 'Triaje',
    'agent-implement.yml': 'Implementación',
    'agent-implement-spec.yml': 'Implementación de spec',
    'agent-review.yml': 'Revisión',
    'run-tests.yml': 'Tests',
    'deploy.yml': 'Despliegue',
};

/** The agents the metrics report, in pipeline order. */
export const AGENT_ORDER: string[] = Object.values(AGENT_BY_WORKFLOW);

/** The agent behind a workflow file (`.github/workflows/agent-triage.yml`), or null when it isn't the factory's. */
export function agentForWorkflow(path: string): string | null {
    return AGENT_BY_WORKFLOW[path.split('/').pop() ?? ''] ?? null;
}

/** Most specific first: the first label found decides the stage. */
const STAGE_BY_LABEL: [string, string][] = [
    ['agent:in-progress', 'Agente trabajando'],
    ['agent:in-review', 'En revisión'],
    ['agent:review', 'En revisión'],
    ['needs-a-human', 'Necesita una persona'],
    ['agent:blocked', 'Bloqueado'],
    ['agent:queued', 'En cola'],
    ['agent:implement', 'Para implementar'],
    ['agent:implement-spec', 'Para implementar'],
    ['agent:triage', 'Triaje'],
];

export function stageFor(state: string, labels: string[]): string {
    if (state === 'closed') return 'Hecho';
    return STAGE_BY_LABEL.find(([label]) => labels.includes(label))?.[1] ?? 'Sin triaje';
}

/** The label `stageFor` picked, or null when the stage comes from no label. */
export function stageLabelFor(state: string, labels: string[]): string | null {
    if (state === 'closed') return null;
    return STAGE_BY_LABEL.find(([label]) => labels.includes(label))?.[0] ?? null;
}

const RUN_URL = /\/actions\/runs\/(\d+)/g;

/** Run ids linked from a comment (`[logs](…/actions/runs/123)`). */
export function runIdsInText(text: string): number[] {
    return [...text.matchAll(RUN_URL)].map((match) => Number(match[1]));
}

/** Agent branches end in the run that pushed them: `agent/issue-12-48289896847`. */
export function runIdInBranch(branch: string): number | null {
    const match = /^agent\/.*-(\d{6,})$/.exec(branch);
    return match ? Number(match[1]) : null;
}

/** The first line of a comment without Markdown noise, for the timeline. */
export function commentHeadline(body: string, max = 160): string {
    const line =
        body
            .replace(/<!--[\s\S]*?-->/g, '')
            .split('\n')
            .map((l) => l.replace(/^#+\s*/, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').trim())
            .find((l) => l !== '' && l !== '---') ?? '';
    return line.length > max ? `${line.slice(0, max - 1)}…` : line;
}

// ---------------------------------------------------------------------------
// Parsing.

export function parseIssue(raw: unknown): IssueSummary {
    const issue = obj(raw);
    const rawLabels = arr(issue.labels).map(obj);
    const labels = rawLabels.map((l) => str(l.name)).filter(Boolean);
    const state = str(issue.state);
    const stageName = stageLabelFor(state, labels);
    const stageColor = labelColor(rawLabels.find((l) => str(l.name) === stageName)?.color);
    return {
        number: num(issue.number) ?? 0,
        title: str(issue.title),
        url: str(issue.html_url),
        state,
        author: login(issue.user),
        createdAt: str(issue.created_at),
        closedAt: strOrNull(issue.closed_at),
        stateReason: strOrNull(issue.state_reason),
        labels,
        stage: stageFor(state, labels),
        stageLabel: stageName ? { name: stageName, color: stageColor } : null,
    };
}

export function parseJob(raw: unknown): TraceJob {
    const job = obj(raw);
    const startedAt = strOrNull(job.started_at);
    return {
        id: num(job.id) ?? 0,
        name: str(job.name),
        status: str(job.status),
        conclusion: strOrNull(job.conclusion),
        startedAt,
        durationMs: durationBetween(startedAt, strOrNull(job.completed_at)),
        url: str(job.html_url),
        steps: arr(job.steps).map((s) => {
            const step = obj(s);
            return {
                name: str(step.name),
                conclusion: strOrNull(step.conclusion),
                durationMs: durationBetween(strOrNull(step.started_at), strOrNull(step.completed_at)),
            };
        }),
    };
}

/** The jobs where an agent works; the rest (`apply`, `finish`, `survey`, `chain`) are plumbing. */
const AGENT_JOBS = new Set(['triage', 'decompose', 'implement', 'review']);

/** The jobs worth showing: the agent's, plus any plumbing job that failed. All of them when no agent job ran. */
export function importantJobs(jobs: TraceJob[]): TraceJob[] {
    const shown = jobs.filter((job) => AGENT_JOBS.has(job.name) || job.conclusion === 'failure');
    return shown.length > 0 ? shown : jobs;
}

/**
 * A factory run, or null for other workflows, for runs whose `if:` skipped every job, and for
 * `push` runs: no agent workflow triggers on push, so GitHub only records one when the workflow
 * file fails to parse, titled after the pushed commit.
 */
export function parseRun(raw: unknown, jobs: TraceJob[] = []): TraceRun | null {
    const run = obj(raw);
    const agent = agentForWorkflow(str(run.path));
    const conclusion = strOrNull(run.conclusion);
    if (!agent || conclusion === 'skipped' || str(run.event) === 'push') return null;
    const status = str(run.status);
    const startedAt = str(run.run_started_at) || str(run.created_at);
    return {
        id: num(run.id) ?? 0,
        agent,
        workflow: str(run.name),
        title: str(run.display_title),
        event: str(run.event),
        status,
        conclusion,
        startedAt,
        durationMs: status === 'completed' ? durationBetween(startedAt, str(run.updated_at)) : null,
        url: str(run.html_url),
        jobs,
    };
}

/** Runs triggered by the ticket itself: `run-name` carries `#<n>`; older runs carry the issue title. */
export function runMentionsIssue(raw: unknown, issue: Pick<IssueSummary, 'number' | 'title'>): boolean {
    const run = obj(raw);
    if (str(run.event) !== 'issues') return false;
    const title = str(run.display_title);
    return new RegExp(`#${issue.number}(?!\\d)`).test(title) || title === issue.title;
}

/** A six-digit hex colour as GitHub sends it, or null: it ends up in a style attribute. */
export function labelColor(value: unknown): string | null {
    const color = str(value);
    return /^[0-9a-f]{6}$/i.test(color) ? color.toUpperCase() : null;
}

/** Timeline entries → trace events. Entries without a date (commits) are left out. */
export function timelineEvents(rawTimeline: unknown[], pr?: number): TraceEvent[] {
    const events: TraceEvent[] = [];
    for (const raw of rawTimeline) {
        const entry = obj(raw);
        const kind = str(entry.event);
        const at = str(entry.created_at) || str(entry.submitted_at);
        if (!at) continue;
        const actor = login(entry.actor) || login(entry.user) || undefined;
        const base = { at, actor, ...(pr === undefined ? {} : { pr }) };
        const label = str(obj(entry.label).name);
        const color = labelColor(obj(entry.label).color);
        const colored = color ? { color } : {};
        switch (kind) {
            case 'labeled':
                events.push({ ...base, kind: 'label-added', title: label, ...colored });
                break;
            case 'unlabeled':
                events.push({ ...base, kind: 'label-removed', title: label, ...colored });
                break;
            case 'commented': {
                const body = str(entry.body);
                const runId = runIdsInText(body)[0];
                events.push({
                    ...base,
                    kind: 'comment',
                    title: commentHeadline(body),
                    url: str(entry.html_url) || undefined,
                    ...(runId === undefined ? {} : { runId }),
                });
                break;
            }
            case 'reviewed':
                events.push({
                    ...base,
                    kind: 'review',
                    title: str(entry.state).toLowerCase().replace('_', ' '),
                    detail: commentHeadline(str(entry.body)) || undefined,
                    url: str(entry.html_url) || undefined,
                });
                break;
            case 'cross-referenced': {
                const source = obj(obj(entry.source).issue);
                if (!source.pull_request) break;
                events.push({
                    ...base,
                    kind: 'pr-linked',
                    title: `#${num(source.number) ?? '?'} ${str(source.title)}`,
                    url: str(source.html_url) || undefined,
                });
                break;
            }
            case 'ready_for_review':
                events.push({ ...base, kind: 'ready', title: 'Listo para revisión' });
                break;
            case 'auto_merge_enabled':
                events.push({ ...base, kind: 'auto-merge', title: 'Auto-merge activado' });
                break;
            case 'merged':
                events.push({ ...base, kind: 'merged', title: 'Mergeado' });
                break;
            case 'closed':
                events.push({ ...base, kind: 'closed', title: 'Cerrado' });
                break;
            case 'reopened':
                events.push({ ...base, kind: 'reopened', title: 'Reabierto' });
                break;
        }
    }
    return events;
}

/** Pull requests the ticket's timeline links to. */
export function linkedPullRequests(rawTimeline: unknown[]): number[] {
    const numbers = rawTimeline
        .map((raw) => obj(obj(obj(raw).source).issue))
        .filter((source) => Boolean(source.pull_request))
        .map((source) => num(source.number))
        .filter((n): n is number => n !== null);
    return [...new Set(numbers)];
}

/**
 * Whether a PR is the ticket's own: an agent branch named after it
 * (`agent/issue-12-…`, `agent/spec-3-ticket-12-…`) or a closing keyword in its body.
 */
export function pullRequestImplements(raw: unknown, issueNumber: number): boolean {
    const pr = obj(raw);
    const branch = str(obj(pr.head).ref);
    if (new RegExp(`(?:^|[/-])(?:issue|ticket)-${issueNumber}(?:-|$)`).test(branch)) return true;
    return new RegExp(`\\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\\s+#${issueNumber}(?!\\d)`, 'i').test(str(pr.body));
}

export function parsePullRequest(raw: unknown): TracePullRequest {
    const pr = obj(raw);
    return {
        number: num(pr.number) ?? 0,
        title: str(pr.title),
        url: str(pr.html_url),
        state: pr.merged_at ? 'merged' : str(pr.state),
        branch: str(obj(pr.head).ref),
        mergedAt: strOrNull(pr.merged_at),
    };
}

/** Sorts by time; equal times keep their original order, so the result is stable. */
export function sortEvents(events: TraceEvent[]): TraceEvent[] {
    return events
        .map((event, index) => ({ event, index }))
        .sort((a, b) => Date.parse(a.event.at) - Date.parse(b.event.at) || a.index - b.index)
        .map(({ event }) => event);
}

export function buildTrace(input: {
    issue: IssueSummary;
    timeline: unknown[];
    pullRequests: { pr: TracePullRequest; timeline: unknown[] }[];
    runs: TraceRun[];
}): IssueTrace {
    const { issue, runs } = input;
    const events: TraceEvent[] = [
        { at: issue.createdAt, kind: 'created', title: issue.title, actor: issue.author || undefined, url: issue.url },
        ...timelineEvents(input.timeline),
        ...input.pullRequests.flatMap(({ pr, timeline }) => timelineEvents(timeline, pr.number)),
        ...runs.map((run): TraceEvent => ({
            at: run.startedAt,
            kind: 'run',
            title: run.agent,
            detail: run.title,
            url: run.url,
            runId: run.id,
        })),
    ];
    return {
        issue,
        events: sortEvents(events),
        runs: [...runs].sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt) || a.id - b.id),
        pullRequests: input.pullRequests.map(({ pr }) => pr),
        summary: {
            leadTimeMs: durationBetween(issue.createdAt, issue.closedAt),
            agentTimeMs: runs.reduce((total, run) => total + (run.durationMs ?? 0), 0),
            runCount: runs.length,
            failedRuns: runs.filter((run) => run.conclusion === 'failure' || run.conclusion === 'timed_out').length,
        },
    };
}

/** Counts the outcomes of the pull requests an agent opened, told apart by their `agent/*` branch. */
export function pullRequestOutcomes(rawPulls: unknown[]): PullRequestOutcomes {
    const agentPulls = rawPulls.map(parsePullRequest).filter((pr) => pr.branch.startsWith('agent/'));
    return {
        total: agentPulls.length,
        merged: agentPulls.filter((pr) => pr.state === 'merged').length,
        closedUnmerged: agentPulls.filter((pr) => pr.state === 'closed').length,
        open: agentPulls.filter((pr) => pr.state === 'open').length,
    };
}

export function computeMetrics(issues: IssueSummary[], rawRuns: unknown[], rawPulls: unknown[] = []): FactoryMetrics {
    const stageCounts = new Map<string, number>();
    for (const issue of issues) stageCounts.set(issue.stage, (stageCounts.get(issue.stage) ?? 0) + 1);

    const leadTimes = issues
        .map((issue) => durationBetween(issue.createdAt, issue.closedAt))
        .filter((ms): ms is number => ms !== null);

    const runs = rawRuns.map((raw) => parseRun(raw)).filter((run): run is TraceRun => run !== null);
    const agents = AGENT_ORDER.map((agent): AgentMetrics => {
        const mine = runs.filter((run) => run.agent === agent);
        return {
            agent,
            total: mine.length,
            success: mine.filter((run) => run.conclusion === 'success').length,
            failure: mine.filter((run) => run.conclusion === 'failure' || run.conclusion === 'timed_out').length,
            running: mine.filter((run) => run.status !== 'completed').length,
            medianDurationMs: median(mine.map((run) => run.durationMs).filter((ms): ms is number => ms !== null)),
            totalDurationMs: mine.reduce((total, run) => total + (run.durationMs ?? 0), 0),
        };
    }).filter((metrics) => metrics.total > 0);

    return {
        tickets: {
            open: issues.filter((issue) => issue.state === 'open').length,
            closed: issues.filter((issue) => issue.state === 'closed').length,
            byStage: [...stageCounts].map(([stage, count]) => ({ stage, count })).sort((a, b) => b.count - a.count || a.stage.localeCompare(b.stage)),
        },
        leadTime: { medianMs: median(leadTimes), count: leadTimes.length },
        agents,
        pullRequests: pullRequestOutcomes(rawPulls),
    };
}

// ---------------------------------------------------------------------------
// Loading through a client.

/** Bounds the GitHub calls one trace makes. */
const MAX_RUNS = 20;
const MAX_PULL_REQUESTS = 5;
/** Runs read per agent; most are skipped (every label change fires the workflows), so it reads deep. */
export const RUNS_PER_AGENT = 100;

/** The latest tickets and the metrics over them, over each agent's latest runs and over the last hundred pull requests. */
export async function loadOverview(client: GitHubClient): Promise<FactoryOverview> {
    // Each agent's own latest runs: one busy agent would otherwise push the rest out of a shared window.
    const [rawIssues, rawPulls, ...perWorkflow] = await Promise.all([
        client.getJson('issues?state=all&sort=created&direction=desc&per_page=50'),
        client.getJson('pulls?state=all&sort=created&direction=desc&per_page=100'),
        ...Object.keys(AGENT_BY_WORKFLOW).map((file) => client.getJson(`actions/workflows/${file}/runs?per_page=${RUNS_PER_AGENT}`).catch(() => null)),
    ]);
    const issues = arr(rawIssues)
        .filter((raw) => !obj(raw).pull_request)
        .map(parseIssue);
    return { issues, metrics: computeMetrics(issues, perWorkflow.flatMap((raw) => arr(obj(raw).workflow_runs)), arr(rawPulls)) };
}

async function loadRun(client: GitHubClient, raw: unknown): Promise<TraceRun | null> {
    const run = parseRun(raw);
    if (!run) return null;
    const rawJobs = await client.getJson(`actions/runs/${run.id}/jobs?per_page=50`).catch(() => null);
    const jobs = importantJobs(arr(obj(rawJobs).jobs).map(parseJob));
    return { ...run, jobs };
}

export async function loadTrace(client: GitHubClient, issueNumber: number): Promise<IssueTrace | null> {
    const rawIssue = obj(await client.getJson(`issues/${issueNumber}`));
    if (rawIssue.pull_request || num(rawIssue.number) !== issueNumber) return null;
    const issue = parseIssue(rawIssue);
    const since = issue.createdAt.slice(0, 10);

    const [timeline, recentRuns] = await Promise.all([
        client.getJson(`issues/${issueNumber}/timeline?per_page=100`).then(arr),
        client.getJson(`actions/runs?per_page=100&created=%3E%3D${since}`).then((r) => arr(obj(r).workflow_runs)),
    ]);

    const linked = await Promise.all(
        linkedPullRequests(timeline)
            .slice(0, MAX_PULL_REQUESTS)
            .map(async (number) => {
                const rawPr = await client.getJson(`pulls/${number}`);
                // A PR that only mentions the ticket stays a line on the timeline; only the ticket's own PRs bring their story along.
                if (!pullRequestImplements(rawPr, issueNumber)) return null;
                const pr = parsePullRequest(rawPr);
                // The deploy runs on the merge commit, not on the PR's branch: find it by that commit.
                const mergeSha = pr.mergedAt ? str(obj(rawPr).merge_commit_sha) : '';
                const [prTimeline, branchRuns, mergeRuns] = await Promise.all([
                    client.getJson(`issues/${number}/timeline?per_page=100`).then(arr),
                    pr.branch
                        ? client.getJson(`actions/runs?per_page=50&branch=${encodeURIComponent(pr.branch)}`).then((r) => arr(obj(r).workflow_runs))
                        : Promise.resolve([]),
                    mergeSha
                        ? client
                              .getJson(`actions/runs?per_page=20&head_sha=${mergeSha}`)
                              .then((r) => arr(obj(r).workflow_runs).filter((raw) => agentForWorkflow(str(obj(raw).path)) === 'Despliegue'))
                              .catch(() => [])
                        : Promise.resolve([]),
                ]);
                return { pr, timeline: prTimeline, branchRuns: [...branchRuns, ...mergeRuns] };
            }),
    );
    const pullRequests = linked.filter((entry) => entry !== null);

    // Every way a run points at this ticket: its run-name, a comment's [logs] link, an agent branch's suffix, a PR's branch, the deploy of its merge.
    const byId = new Map<number, unknown>();
    const linkedIds = new Set<number>();
    for (const raw of recentRuns) {
        const id = num(obj(raw).id);
        if (id !== null && runMentionsIssue(raw, issue)) byId.set(id, raw);
    }
    for (const { pr, timeline: prTimeline, branchRuns } of pullRequests) {
        for (const raw of branchRuns) {
            const id = num(obj(raw).id);
            if (id !== null) byId.set(id, raw);
        }
        const fromBranch = runIdInBranch(pr.branch);
        if (fromBranch !== null) linkedIds.add(fromBranch);
        for (const entry of prTimeline) for (const id of runIdsInText(str(obj(entry).body))) linkedIds.add(id);
    }
    for (const entry of timeline) for (const id of runIdsInText(str(obj(entry).body))) linkedIds.add(id);

    const recentById = new Map(recentRuns.map((raw) => [num(obj(raw).id), raw]));
    for (const id of linkedIds) {
        if (byId.has(id)) continue;
        // A link may point at another repo's run or one GitHub has deleted: leave it out rather than fail the trace.
        const raw = recentById.get(id) ?? (await client.getJson(`actions/runs/${id}`).catch(() => null));
        if (raw) byId.set(id, raw);
    }

    const candidates = [...byId.values()]
        .sort((a, b) => (num(obj(a).id) ?? 0) - (num(obj(b).id) ?? 0))
        .filter((raw) => parseRun(raw) !== null)
        .slice(-MAX_RUNS);
    const runs = (await Promise.all(candidates.map((raw) => loadRun(client, raw)))).filter((run): run is TraceRun => run !== null);

    return buildTrace({ issue, timeline, pullRequests: pullRequests.map(({ pr, timeline: t }) => ({ pr, timeline: t })), runs });
}

/** Lines kept from the end of a job log: the end is where an agent's outcome and errors are. */
export const LOG_TAIL_LINES = 400;

// ANSI colour and cursor codes the runner writes into its logs.
// eslint-disable-next-line no-control-regex
const ANSI = /\u001b\[[0-9;?]*[A-Za-z]/g;

export function tailLog(text: string, lines = LOG_TAIL_LINES): { text: string; truncated: boolean } {
    const clean = text.replace(ANSI, '').replace(/\r\n/g, '\n');
    const all = clean.split('\n');
    return all.length > lines ? { text: all.slice(-lines).join('\n'), truncated: true } : { text: clean, truncated: false };
}

export async function loadJobLog(client: GitHubClient, jobId: number): Promise<{ text: string; truncated: boolean }> {
    return tailLog(await client.getText(`actions/jobs/${jobId}/logs`));
}

// ---------------------------------------------------------------------------
// The HTTP surface, shared by the dev middleware and the Vercel function.

export interface FactoryResponse {
    status: number;
    body: object;
}

const POSITIVE_ID = /^[1-9]\d{0,15}$/;

/**
 * `?` → overview; `?issue=<n>` → that ticket's trace; `?job=<id>` → the tail of a job's log.
 * Only ever reads GitHub.
 */
export async function handleFactoryQuery(params: URLSearchParams, client: GitHubClient | null): Promise<FactoryResponse> {
    if (!client) return { status: 503, body: { error: 'La traza de la software factory no está configurada.' } };
    const issue = params.get('issue');
    const job = params.get('job');
    try {
        if (job !== null) {
            if (!POSITIVE_ID.test(job)) return { status: 400, body: { error: 'Job no válido.' } };
            return { status: 200, body: await loadJobLog(client, Number(job)) };
        }
        if (issue !== null) {
            if (!POSITIVE_ID.test(issue)) return { status: 400, body: { error: 'Ticket no válido.' } };
            const trace = await loadTrace(client, Number(issue));
            return trace ? { status: 200, body: trace } : { status: 404, body: { error: `No hay ningún ticket #${issue}.` } };
        }
        return { status: 200, body: await loadOverview(client) };
    } catch (error) {
        if (error instanceof GitHubError && error.status === 404) return { status: 404, body: { error: 'GitHub no encuentra eso.' } };
        console.error('Factory trace failed:', error);
        return { status: 502, body: { error: 'GitHub no respondió. Prueba de nuevo en unos segundos.' } };
    }
}

export class GitHubError extends Error {
    constructor(
        readonly status: number,
        message: string,
    ) {
        super(message);
    }
}

const REPO_PATTERN = /^[\w.-]+\/[\w.-]+$/;

/** A client on `fetch` with a server-side token: what the Vercel function uses. */
export function createFetchClient(config: { token: string; repo: string }, fetcher: typeof fetch = fetch): GitHubClient {
    const request = async (path: string, accept: string): Promise<Response> => {
        const response = await fetcher(`https://api.github.com/repos/${config.repo}/${path}`, {
            headers: {
                Accept: accept,
                Authorization: `Bearer ${config.token}`,
                'User-Agent': 'bkt-bank-factory-trace',
                'X-GitHub-Api-Version': '2022-11-28',
            },
        });
        if (!response.ok) throw new GitHubError(response.status, `GitHub ${response.status} on ${path}`);
        return response;
    };
    return {
        getJson: async (path) => (await request(path, 'application/vnd.github+json')).json(),
        getText: async (path) => (await request(path, 'application/vnd.github+json')).text(),
    };
}

/** Reads the Vercel function's environment. Null when anything is missing. */
export function readFactoryConfig(env: Record<string, string | undefined>): { token: string; repo: string } | null {
    const token = env.FACTORY_GITHUB_TOKEN?.trim();
    const repo = (env.FACTORY_REPO ?? env.FEEDBACK_REPO)?.trim();
    if (!token || !repo || !REPO_PATTERN.test(repo)) return null;
    return { token, repo };
}

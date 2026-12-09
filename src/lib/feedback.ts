export type RunWithoutShell = (command: string, args: string[]) => Promise<string>;

export interface FeedbackInput {
    title: string;
    description: string;
    page: string;
}

export type FeedbackResult =
    | { status: 201; issueUrl: string }
    | { status: 400 | 500; error: string };

export const FEEDBACK_LABEL = 'agent:explore';
const MAX_TITLE = 200;
export const MAX_DESCRIPTION = 20000;

export function parseFeedback(body: unknown): FeedbackInput | string {
    if (typeof body !== 'object' || body === null) return 'Expected a JSON object.';
    const { title, description, page } = body as Record<string, unknown>;
    const t = typeof title === 'string' ? title.trim() : '';
    const d = typeof description === 'string' ? description.trim() : '';
    if (!t) return 'Give the feedback a title.';
    if (!d) return 'Say what happened.';
    if (t.length > MAX_TITLE) return `Keep the title under ${MAX_TITLE} characters.`;
    if (d.length > MAX_DESCRIPTION) return `Keep the description under ${MAX_DESCRIPTION} characters.`;
    return { title: t, description: d, page: typeof page === 'string' && page ? page : '/' };
}

export function issueBody({ description, page }: FeedbackInput): string {
    return `_Sent from the feedback button on \`${page}\`._\n\n${description}\n`;
}

export function githubRepoFromRemote(remoteUrl: string): string | null {
    const match = remoteUrl.trim().match(/github\.com[:/]([^/\s]+\/[^/\s]+?)(?:\.git)?\/?$/);
    return match ? match[1] : null;
}

export async function fileFeedbackIssue(run: RunWithoutShell, body: unknown): Promise<FeedbackResult> {
    const input = parseFeedback(body);
    if (typeof input === 'string') return { status: 400, error: input };

    const remote = await run('git', ['remote', 'get-url', 'origin']);
    const repo = githubRepoFromRemote(remote);
    if (!repo) return { status: 500, error: `origin is not a GitHub repo: ${remote.trim()}` };

    const stdout = await run('gh', [
        'issue', 'create',
        '--repo', repo,
        '--title', input.title,
        '--body', issueBody(input),
        '--label', FEEDBACK_LABEL,
    ]);
    return { status: 201, issueUrl: stdout.trim() };
}

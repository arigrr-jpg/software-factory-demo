/**
 * Dev-only feedback: files what someone types into the feedback dialog as a
 * GitHub issue on origin's repo, by running `gh issue create` as whoever ran
 * `gh auth login`. The `agent:explore` label starts agent-explore.yml.
 *
 * Pure logic with an injectable `run`, so tests never call git or gh.
 */

/** Runs a program with its arguments, never through a shell, and resolves with its stdout. */
export type RunCommand = (command: string, args: string[]) => Promise<string>;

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

/** Validates an untrusted request body. Returns the input or an error message. */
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

/** `owner/repo` from a GitHub remote: https, ssh:// or scp-style `git@`. */
export function githubRepoFromRemote(remoteUrl: string): string | null {
    const match = remoteUrl.trim().match(/github\.com[:/]([^/\s]+\/[^/\s]+?)(?:\.git)?\/?$/);
    return match ? match[1] : null;
}

/**
 * Files the issue on origin's repo. `gh` alone may pick an `upstream`
 * remote, so the target is always origin's.
 */
export async function fileFeedbackIssue(run: RunCommand, body: unknown): Promise<FeedbackResult> {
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

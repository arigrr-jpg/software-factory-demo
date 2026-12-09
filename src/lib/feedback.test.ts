import { describe, expect, it } from 'vitest';
import { MAX_DESCRIPTION, fileFeedbackIssue, githubRepoFromRemote, parseFeedback, type RunWithoutShell } from './feedback';

function fakeRun(remote: string): { run: RunWithoutShell; calls: [string, string[]][] } {
    const calls: [string, string[]][] = [];
    const run: RunWithoutShell = async (command, args) => {
        calls.push([command, args]);
        if (command === 'git') return `${remote}\n`;
        return 'https://github.com/acme/toys/issues/7\n';
    };
    return { run, calls };
}

describe('githubRepoFromRemote', () => {
    it.each([
        ['https://github.com/acme/toys.git', 'acme/toys'],
        ['https://github.com/acme/toys', 'acme/toys'],
        ['git@github.com:acme/toys.git', 'acme/toys'],
        ['ssh://git@github.com/acme/toys.git', 'acme/toys'],
    ])('reads %s', (remote, repo) => {
        expect(githubRepoFromRemote(remote)).toBe(repo);
    });

    it('rejects a non-GitHub remote', () => {
        expect(githubRepoFromRemote('https://gitlab.com/acme/toys.git')).toBeNull();
    });
});

describe('parseFeedback', () => {
    it('trims and defaults the page', () => {
        expect(parseFeedback({ title: ' Bug ', description: ' Broke ' })).toEqual({
            title: 'Bug',
            description: 'Broke',
            page: '/',
        });
    });

    it.each([null, 'text', {}, { title: 'x' }, { title: ' ', description: 'y' }])(
        'rejects %j',
        (body) => {
            expect(typeof parseFeedback(body)).toBe('string');
        },
    );

    it('rejects an overlong title', () => {
        expect(typeof parseFeedback({ title: 'x'.repeat(201), description: 'y' })).toBe('string');
    });

    it('fits a whole spec but rejects an overlong description', () => {
        expect(typeof parseFeedback({ title: 't', description: 'y'.repeat(MAX_DESCRIPTION) })).toBe('object');
        expect(typeof parseFeedback({ title: 't', description: 'y'.repeat(MAX_DESCRIPTION + 1) })).toBe('string');
    });
});

describe('fileFeedbackIssue', () => {
    it("files a labelled issue on origin's repo, passing --repo so gh never picks an upstream remote", async () => {
        const { run, calls } = fakeRun('git@github.com:acme/toys.git');
        const result = await fileFeedbackIssue(run, { title: 'Bug', description: 'Broke', page: '/accounts/1' });

        expect(result).toEqual({ status: 201, issueUrl: 'https://github.com/acme/toys/issues/7' });
        const [, ghArgs] = calls[1];
        expect(ghArgs).toEqual([
            'issue', 'create',
            '--repo', 'acme/toys',
            '--title', 'Bug',
            '--body', '_Sent from the feedback button on `/accounts/1`._\n\nBroke\n',
            '--label', 'agent:explore',
        ]);
    });

    it('never calls gh for invalid input', async () => {
        const { run, calls } = fakeRun('git@github.com:acme/toys.git');
        const result = await fileFeedbackIssue(run, { title: '', description: '' });
        expect(result.status).toBe(400);
        expect(calls).toEqual([]);
    });

    it('refuses a non-GitHub origin', async () => {
        const { run, calls } = fakeRun('https://gitlab.com/acme/toys.git');
        const result = await fileFeedbackIssue(run, { title: 'Bug', description: 'Broke' });
        expect(result.status).toBe(500);
        expect(calls).toHaveLength(1);
    });
});

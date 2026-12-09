import { describe, expect, it } from 'vitest';
import {
    codesMatch,
    createPerNameRateLimiter,
    handleWorkshopFeedback,
    neutralizeMentions,
    parseWorkshopFeedback,
    readWorkshopConfig,
    type WorkshopConfig,
} from './workshop-feedback';

const config: WorkshopConfig = { token: 'test-token', repo: 'acme/toys', code: 'naranja-42' };
const valid = { author: 'Lucía Pérez', code: 'naranja-42', title: 'Exportar movimientos', description: 'Un botón para CSV.', page: '/cards' };

function post(body: unknown, origin = 'https://bkt.example.test'): Request {
    return new Request('https://bkt.example.test/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: origin },
        body: JSON.stringify(body),
    });
}

function fakeGitHub(status = 201): { fetch: typeof fetch; calls: { url: string; init: RequestInit }[] } {
    const calls: { url: string; init: RequestInit }[] = [];
    const fake = (async (url: string, init: RequestInit) => {
        calls.push({ url, init });
        return new Response(JSON.stringify({ html_url: 'https://github.com/acme/toys/issues/7', number: 7 }), { status });
    }) as typeof fetch;
    return { fetch: fake, calls };
}

function deps(overrides: Partial<Parameters<typeof handleWorkshopFeedback>[1]> = {}): Parameters<typeof handleWorkshopFeedback>[1] {
    return { config, fetch: fakeGitHub().fetch, now: () => 1_000_000, limiter: createPerNameRateLimiter(), ...overrides };
}

describe('readWorkshopConfig', () => {
    it('reads all three variables', () => {
        expect(readWorkshopConfig({ FEEDBACK_GITHUB_TOKEN: 't', FEEDBACK_REPO: 'acme/toys', WORKSHOP_CODE: ' c ' }))
            .toEqual({ token: 't', repo: 'acme/toys', code: 'c' });
    });

    it.each([
        [{ FEEDBACK_REPO: 'acme/toys', WORKSHOP_CODE: 'c' }],
        [{ FEEDBACK_GITHUB_TOKEN: 't', FEEDBACK_REPO: 'acme', WORKSHOP_CODE: 'c' }],
        [{ FEEDBACK_GITHUB_TOKEN: 't', FEEDBACK_REPO: 'acme/toys' }],
    ])('is null when something is missing or malformed, so the endpoint refuses instead of half-working', (env) => {
        expect(readWorkshopConfig(env)).toBeNull();
    });
});

describe('parseWorkshopFeedback', () => {
    it('trims the name and keeps a safe page', () => {
        expect(parseWorkshopFeedback({ ...valid, author: '  Lucía   Pérez ' })).toMatchObject({ author: 'Lucía Pérez', page: '/cards' });
    });

    it('replaces a page that could break out of the code span', () => {
        expect(parseWorkshopFeedback({ ...valid, page: '/x`<b>' })).toMatchObject({ page: '/' });
    });

    it.each([
        [{ ...valid, author: '' }, 'Dinos tu nombre.'],
        [{ ...valid, author: '**[x](y)**' }, /solo admite/],
        [{ ...valid, author: 'a'.repeat(61) }, /60 caracteres/],
        [{ ...valid, code: ' ' }, 'Escribe el código del workshop.'],
        [{ ...valid, title: '' }, 'Give the feedback a title.'],
    ])('rejects %o', (body, message) => {
        expect(parseWorkshopFeedback(body)).toMatch(message);
    });
});

describe('codesMatch', () => {
    it('matches only the exact code', () => {
        expect(codesMatch('naranja-42', 'naranja-42')).toBe(true);
        expect(codesMatch('naranja-4', 'naranja-42')).toBe(false);
    });
});

describe('neutralizeMentions', () => {
    it('breaks mentions so a proposal never pings anyone from the token account, but leaves emails readable', () => {
        expect(neutralizeMentions('ping @octocat')).toBe('ping @​octocat');
        expect(neutralizeMentions('a @ b')).toBe('a @ b');
    });
});

describe('createPerNameRateLimiter', () => {
    it('spaces issues per name, case-insensitively', () => {
        const limiter = createPerNameRateLimiter();
        expect(limiter.allowAndRecordIssue('Ana', 0)).toBe(true);
        expect(limiter.allowAndRecordIssue('ana', 10_000)).toBe(false);
        expect(limiter.allowAndRecordIssue('Luis', 10_000)).toBe(true);
        expect(limiter.allowAndRecordIssue('Ana', 31_000)).toBe(true);
    });

    it('caps a name at five an hour', () => {
        const limiter = createPerNameRateLimiter();
        for (let i = 0; i < 5; i++) expect(limiter.allowAndRecordIssue('Ana', i * 60_000)).toBe(true);
        expect(limiter.allowAndRecordIssue('Ana', 6 * 60_000)).toBe(false);
        expect(limiter.allowAndRecordIssue('Ana', 61 * 60_000)).toBe(true);
    });

    it('locks codes after thirty wrong ones in ten minutes', () => {
        const limiter = createPerNameRateLimiter();
        for (let i = 0; i < 30; i++) limiter.recordWrongCode(i);
        expect(limiter.codesLocked(100)).toBe(true);
        expect(limiter.codesLocked(10 * 60 * 1000 + 100)).toBe(false);
    });
});

describe('handleWorkshopFeedback', () => {
    it('files the issue with the label and the author', async () => {
        const github = fakeGitHub();
        const response = await handleWorkshopFeedback(post(valid), deps({ fetch: github.fetch }));

        expect(response.status).toBe(201);
        expect(await response.json()).toEqual({ issueUrl: 'https://github.com/acme/toys/issues/7', issueNumber: 7 });
        expect(github.calls).toHaveLength(1);
        expect(github.calls[0].url).toBe('https://api.github.com/repos/acme/toys/issues');
        expect(new Headers(github.calls[0].init.headers).get('Authorization')).toBe('Bearer test-token');
        const sent = JSON.parse(String(github.calls[0].init.body));
        expect(sent).toMatchObject({ title: 'Exportar movimientos', labels: ['agent:explore'] });
        expect(sent.body).toContain('Propuesta de **Lucía Pérez** desde `/cards`');
        expect(sent.body).not.toContain('naranja-42');
    });

    it('refuses when the function is not configured', async () => {
        const response = await handleWorkshopFeedback(post(valid), deps({ config: null }));
        expect(response.status).toBe(503);
    });

    it('refuses another origin', async () => {
        const github = fakeGitHub();
        const response = await handleWorkshopFeedback(post(valid, 'https://evil.example.test'), deps({ fetch: github.fetch }));
        expect(response.status).toBe(403);
        expect(github.calls).toHaveLength(0);
    });

    it('refuses a wrong code without calling GitHub', async () => {
        const github = fakeGitHub();
        const response = await handleWorkshopFeedback(post({ ...valid, code: 'limon' }), deps({ fetch: github.fetch }));
        expect(response.status).toBe(401);
        expect(github.calls).toHaveLength(0);
    });

    it('refuses an invalid body', async () => {
        const response = await handleWorkshopFeedback(post({ ...valid, description: '' }), deps());
        expect(response.status).toBe(400);
    });

    it('rate-limits a second proposal from the same name', async () => {
        const shared = deps();
        expect((await handleWorkshopFeedback(post(valid), shared)).status).toBe(201);
        expect((await handleWorkshopFeedback(post(valid), shared)).status).toBe(429);
    });

    it('hides GitHub errors behind a generic message', async () => {
        const original = console.error;
        console.error = (): void => {};
        try {
            const response = await handleWorkshopFeedback(post(valid), deps({ fetch: fakeGitHub(403).fetch }));
            expect(response.status).toBe(502);
            expect(JSON.stringify(await response.json())).not.toContain('test-token');
        } finally {
            console.error = original;
        }
    });
});

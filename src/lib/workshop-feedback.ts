/**
 * Workshop feedback: the deployed site's "Proponer cambio" dialog posts here
 * (through the Vercel function in `api/feedback.ts`), and the issue is filed
 * on GitHub with a server-side token. Participants have no GitHub account:
 * a shared workshop code stands in for a login.
 *
 * Everything is injectable (config, fetch, clock, limiter), so tests never
 * call GitHub.
 */
import { createHash, timingSafeEqual } from 'node:crypto';
import { FEEDBACK_LABEL, parseFeedback, type FeedbackInput } from './feedback.js';

export interface WorkshopConfig {
    /** Fine-grained token with Issues: write on `repo` only. */
    token: string;
    /** `owner/repo` the issues go to. */
    repo: string;
    /** The code you give out in the room. */
    code: string;
}

export interface WorkshopFeedbackInput extends FeedbackInput {
    author: string;
    code: string;
}

export interface RateLimiter {
    /** Whether `author` may file now. Records the attempt when allowed. */
    allowIssue(author: string, now: number): boolean;
    recordWrongCode(now: number): void;
    /** Whether too many wrong codes came in lately to accept any more. */
    codesLocked(now: number): boolean;
}

export interface WorkshopFeedbackDeps {
    config: WorkshopConfig | null;
    fetch: typeof fetch;
    now: () => number;
    limiter: RateLimiter;
}

const MAX_AUTHOR = 60;
const MAX_PAGE = 200;
const MAX_BODY_BYTES = 16 * 1024;
const AUTHOR_PATTERN = /^[\p{L}\p{M}\p{N} .'-]+$/u;
const PAGE_PATTERN = /^\/[\w\-./?=&%]*$/;
const REPO_PATTERN = /^[\w.-]+\/[\w.-]+$/;

/** Reads the function's environment. Null when anything is missing, so the endpoint refuses instead of half-working. */
export function readWorkshopConfig(env: Record<string, string | undefined>): WorkshopConfig | null {
    const token = env.FEEDBACK_GITHUB_TOKEN?.trim();
    const repo = env.FEEDBACK_REPO?.trim();
    const code = env.WORKSHOP_CODE?.trim();
    if (!token || !repo || !code || !REPO_PATTERN.test(repo)) return null;
    return { token, repo, code };
}

/** Validates an untrusted body: the dev fields plus the participant's name and the workshop code. */
export function parseWorkshopFeedback(body: unknown): WorkshopFeedbackInput | string {
    const base = parseFeedback(body);
    if (typeof base === 'string') return base;
    const { author, code } = body as Record<string, unknown>;
    const a = typeof author === 'string' ? author.trim().replace(/\s+/g, ' ') : '';
    const c = typeof code === 'string' ? code.trim() : '';
    if (!a) return 'Dinos tu nombre.';
    if (a.length > MAX_AUTHOR) return `El nombre no puede pasar de ${MAX_AUTHOR} caracteres.`;
    if (!AUTHOR_PATTERN.test(a)) return 'El nombre solo admite letras, números, espacios y . \' -';
    if (!c) return 'Escribe el código del workshop.';
    const page = base.page.length <= MAX_PAGE && PAGE_PATTERN.test(base.page) ? base.page : '/';
    return { ...base, page, author: a, code: c };
}

/** Compares in constant time, whatever the lengths. */
export function codesMatch(given: string, expected: string): boolean {
    const digest = (value: string): Buffer => createHash('sha256').update(value).digest();
    return timingSafeEqual(digest(given), digest(expected));
}

/** Breaks `@user` mentions so a proposal never pings anyone from the token's account. */
export function neutralizeMentions(text: string): string {
    return text.replace(/@(?=[A-Za-z0-9-])/g, '@​');
}

export function workshopIssueBody({ author, page, description }: WorkshopFeedbackInput): string {
    return `_Propuesta de **${author}** desde \`${page}\`, enviada con el formulario del workshop._\n\n${neutralizeMentions(description)}\n`;
}

/**
 * Best-effort limits, per function instance: one issue every 30 s and five an
 * hour per name, sixty an hour in total, and codes locked for ten minutes
 * after thirty wrong ones. Not per IP: the whole room shares one.
 */
export function createRateLimiter(): RateLimiter {
    const byAuthor = new Map<string, number[]>();
    let all: number[] = [];
    let wrongCodes: number[] = [];
    const HOUR = 60 * 60 * 1000;
    const recent = (times: number[], now: number, window: number): number[] => times.filter((t) => now - t < window);

    return {
        allowIssue(author, now) {
            const key = author.toLowerCase();
            const mine = recent(byAuthor.get(key) ?? [], now, HOUR);
            all = recent(all, now, HOUR);
            const last = mine.at(-1);
            if ((last !== undefined && now - last < 30_000) || mine.length >= 5 || all.length >= 60) return false;
            byAuthor.set(key, [...mine, now]);
            all.push(now);
            return true;
        },
        recordWrongCode(now) {
            wrongCodes = [...recent(wrongCodes, now, 10 * 60 * 1000), now];
        },
        codesLocked(now) {
            return recent(wrongCodes, now, 10 * 60 * 1000).length >= 30;
        },
    };
}

function json(status: number, body: object): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
}

/** Only the site's own pages may post: the Origin must match the host the request came to. */
function isSameOrigin(request: Request): boolean {
    const origin = request.headers.get('origin');
    if (!origin) return false;
    try {
        return new URL(origin).host === new URL(request.url).host;
    } catch {
        return false;
    }
}

async function readJson(request: Request): Promise<unknown> {
    const text = await request.text();
    if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) return null;
    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
}

export async function handleWorkshopFeedback(request: Request, deps: WorkshopFeedbackDeps): Promise<Response> {
    if (request.method !== 'POST') return json(405, { error: 'Usa POST.' });
    if (!deps.config) return json(503, { error: 'El formulario del workshop no está configurado.' });
    if (!isSameOrigin(request)) return json(403, { error: 'Solo se aceptan propuestas desde esta web.' });

    const now = deps.now();
    if (deps.limiter.codesLocked(now)) return json(429, { error: 'Demasiados códigos incorrectos. Espera unos minutos.' });

    const input = parseWorkshopFeedback(await readJson(request));
    if (typeof input === 'string') return json(400, { error: input });

    if (!codesMatch(input.code, deps.config.code)) {
        deps.limiter.recordWrongCode(now);
        return json(401, { error: 'El código del workshop no es correcto.' });
    }
    if (!deps.limiter.allowIssue(input.author, now)) {
        return json(429, { error: 'Has enviado varias propuestas seguidas. Espera un poco antes de la siguiente.' });
    }

    const response = await deps.fetch(`https://api.github.com/repos/${deps.config.repo}/issues`, {
        method: 'POST',
        headers: {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${deps.config.token}`,
            'Content-Type': 'application/json',
            'User-Agent': 'bkt-bank-workshop-feedback',
            'X-GitHub-Api-Version': '2022-11-28',
        },
        body: JSON.stringify({
            title: neutralizeMentions(input.title),
            body: workshopIssueBody(input),
            labels: [FEEDBACK_LABEL],
        }),
    });
    if (!response.ok) {
        console.error(`GitHub refused the issue: ${response.status} ${await response.text()}`);
        return json(502, { error: 'GitHub no aceptó la propuesta. Avisa a quien dirige el workshop.' });
    }
    const issue = (await response.json()) as { html_url?: unknown; number?: unknown };
    if (typeof issue.html_url !== 'string' || typeof issue.number !== 'number') {
        return json(502, { error: 'GitHub respondió algo inesperado.' });
    }
    return json(201, { issueUrl: issue.html_url, issueNumber: issue.number });
}

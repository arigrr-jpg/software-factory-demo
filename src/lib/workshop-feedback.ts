import { createHash, timingSafeEqual } from 'node:crypto';
import { FEEDBACK_LABEL, parseFeedback, type FeedbackInput } from './feedback.js';

export interface WorkshopConfig {
    token: string;
    repo: string;
    code: string;
}

export interface WorkshopFeedbackInput extends FeedbackInput {
    author: string;
    code: string;
}

export interface RateLimiter {
    allowAndRecordIssue(author: string, now: number): boolean;
    recordWrongCode(now: number): void;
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
const MAX_BODY_BYTES = 64 * 1024;
const AUTHOR_PATTERN = /^[\p{L}\p{M}\p{N} .'-]+$/u;
const PAGE_PATTERN = /^\/[\w\-./?=&%]*$/;
const REPO_PATTERN = /^[\w.-]+\/[\w.-]+$/;

const HOUR_MS = 60 * 60 * 1000;
const MIN_MS_BETWEEN_ISSUES_PER_NAME = 30_000;
const MAX_ISSUES_PER_NAME_PER_HOUR = 5;
const MAX_ISSUES_PER_HOUR = 60;
const WRONG_CODE_WINDOW_MS = 10 * 60 * 1000;
const WRONG_CODES_BEFORE_LOCK = 30;

export function readWorkshopConfig(env: Record<string, string | undefined>): WorkshopConfig | null {
    const token = env.FEEDBACK_GITHUB_TOKEN?.trim();
    const repo = env.FEEDBACK_REPO?.trim();
    const code = env.WORKSHOP_CODE?.trim();
    if (!token || !repo || !code || !REPO_PATTERN.test(repo)) return null;
    return { token, repo, code };
}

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

export function codesMatch(given: string, expected: string): boolean {
    const digest = (value: string): Buffer => createHash('sha256').update(value).digest();
    return timingSafeEqual(digest(given), digest(expected));
}

export function neutralizeMentions(text: string): string {
    return text.replace(/@(?=[A-Za-z0-9-])/g, '@​');
}

export function workshopIssueBody({ author, page, description }: WorkshopFeedbackInput): string {
    return `_Propuesta de **${author}** desde \`${page}\`, enviada con el formulario del workshop._\n\n${neutralizeMentions(description)}\n`;
}

export function createPerNameRateLimiter(): RateLimiter {
    const byAuthor = new Map<string, number[]>();
    let all: number[] = [];
    let wrongCodes: number[] = [];
    const recent = (times: number[], now: number, window: number): number[] => times.filter((t) => now - t < window);

    return {
        allowAndRecordIssue(author, now) {
            const key = author.toLowerCase();
            const mine = recent(byAuthor.get(key) ?? [], now, HOUR_MS);
            all = recent(all, now, HOUR_MS);
            const last = mine.at(-1);
            const tooSoon = last !== undefined && now - last < MIN_MS_BETWEEN_ISSUES_PER_NAME;
            if (tooSoon || mine.length >= MAX_ISSUES_PER_NAME_PER_HOUR || all.length >= MAX_ISSUES_PER_HOUR) return false;
            byAuthor.set(key, [...mine, now]);
            all.push(now);
            return true;
        },
        recordWrongCode(now) {
            wrongCodes = [...recent(wrongCodes, now, WRONG_CODE_WINDOW_MS), now];
        },
        codesLocked(now) {
            return recent(wrongCodes, now, WRONG_CODE_WINDOW_MS).length >= WRONG_CODES_BEFORE_LOCK;
        },
    };
}

function json(status: number, body: object): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
}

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
    if (!deps.limiter.allowAndRecordIssue(input.author, now)) {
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

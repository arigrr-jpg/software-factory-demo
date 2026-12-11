/**
 * Who may make the Factory Insights function call GitHub: whoever has the
 * workshop code, and never more than a set pace. The data is a public repo's,
 * so this guards the GitHub quota (shared by every token of the account,
 * the factory's agents included), not secrets.
 */
import { codesMatch, createRateLimiter, type RateLimiter } from './workshop-feedback.js';

/** The header the page sends the code in. */
export const WORKSHOP_CODE_HEADER = 'x-workshop-code';

export interface RequestLimiter {
    /** Whether one more request fits now. Records it when it does. */
    allow(now: number): boolean;
}

/** At most `max` requests per `windowMs`, per function instance. */
export function createRequestLimiter(max = 120, windowMs = 60_000): RequestLimiter {
    let times: number[] = [];
    return {
        allow(now) {
            times = times.filter((t) => now - t < windowMs);
            if (times.length >= max) return false;
            times.push(now);
            return true;
        },
    };
}

export interface FactoryAccessDeps {
    /** `WORKSHOP_CODE`, or null when unset: then nobody gets in. */
    code: string | null;
    now: () => number;
    requests: RequestLimiter;
    /** Locks the codes for ten minutes after thirty wrong ones, as the feedback form does. */
    wrongCodes: Pick<RateLimiter, 'recordWrongCode' | 'codesLocked'>;
}

export interface AccessDenied {
    status: number;
    body: { error: string; needsCode?: true };
}

export function readWorkshopCode(env: Record<string, string | undefined>): string | null {
    return env.WORKSHOP_CODE?.trim() || null;
}

export function createFactoryAccess(code: string | null): FactoryAccessDeps {
    return { code, now: Date.now, requests: createRequestLimiter(), wrongCodes: createRateLimiter() };
}

/** Null when the request may go on to GitHub; otherwise the answer to send instead. */
export function checkFactoryAccess(request: Request, deps: FactoryAccessDeps): AccessDenied | null {
    if (!deps.code) return { status: 503, body: { error: 'Factory Insights no está configurado.' } };
    const now = deps.now();
    if (deps.wrongCodes.codesLocked(now)) return { status: 429, body: { error: 'Demasiados códigos incorrectos. Espera unos minutos.' } };

    const given = request.headers.get(WORKSHOP_CODE_HEADER)?.trim() ?? '';
    if (!given) return { status: 401, body: { error: 'Escribe el código del workshop para ver Factory Insights.', needsCode: true } };
    if (!codesMatch(given, deps.code)) {
        deps.wrongCodes.recordWrongCode(now);
        return { status: 401, body: { error: 'El código del workshop no es correcto.', needsCode: true } };
    }
    if (!deps.requests.allow(now)) return { status: 429, body: { error: 'Demasiadas peticiones. Espera un minuto.' } };
    return null;
}

import { describe, expect, it } from 'vitest';
import { checkFactoryAccess, createRequestLimiter, readWorkshopCode, type FactoryAccessDeps } from './factory-access';
import { createRateLimiter } from './workshop-feedback';

function request(code?: string): Request {
    return new Request('https://bkt.example/api/factory?issue=1', code === undefined ? {} : { headers: { 'X-Workshop-Code': code } });
}

function deps(overrides: Partial<FactoryAccessDeps> = {}): FactoryAccessDeps {
    return { code: 'naranja-42', now: () => 1_000_000, requests: createRequestLimiter(), wrongCodes: createRateLimiter(), ...overrides };
}

describe('checkFactoryAccess', () => {
    it('lets the right code through', () => {
        expect(checkFactoryAccess(request(' naranja-42 '), deps())).toBeNull();
    });

    it('asks for the code when it is missing or wrong', () => {
        expect(checkFactoryAccess(request(), deps())).toMatchObject({ status: 401, body: { needsCode: true } });
        expect(checkFactoryAccess(request('limon-7'), deps())).toMatchObject({ status: 401, body: { error: 'El código del workshop no es correcto.' } });
    });

    it('refuses everyone when WORKSHOP_CODE is unset', () => {
        expect(checkFactoryAccess(request('naranja-42'), deps({ code: null }))?.status).toBe(503);
    });

    it('locks the codes after thirty wrong ones, even the right one', () => {
        const shared = deps();
        for (let i = 0; i < 30; i++) checkFactoryAccess(request(`wrong-${i}`), shared);
        expect(checkFactoryAccess(request('naranja-42'), shared)?.status).toBe(429);
    });

    it('caps the pace for those with the code', () => {
        const shared = deps({ requests: createRequestLimiter(2, 60_000) });
        expect(checkFactoryAccess(request('naranja-42'), shared)).toBeNull();
        expect(checkFactoryAccess(request('naranja-42'), shared)).toBeNull();
        expect(checkFactoryAccess(request('naranja-42'), shared)?.status).toBe(429);
    });
});

describe('createRequestLimiter', () => {
    it('frees the window as time passes', () => {
        const limiter = createRequestLimiter(1, 60_000);
        expect(limiter.allow(0)).toBe(true);
        expect(limiter.allow(59_999)).toBe(false);
        expect(limiter.allow(60_000)).toBe(true);
    });
});

describe('readWorkshopCode', () => {
    it('trims the code and treats blank as unset', () => {
        expect(readWorkshopCode({ WORKSHOP_CODE: ' naranja-42 ' })).toBe('naranja-42');
        expect(readWorkshopCode({ WORKSHOP_CODE: '  ' })).toBeNull();
        expect(readWorkshopCode({})).toBeNull();
    });
});

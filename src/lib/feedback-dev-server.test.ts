import { describe, it, expect } from 'vitest';
import type { IncomingMessage } from 'node:http';
import { isLocalSameOrigin } from './feedback-dev-server';

function request(remoteAddress: string, origin: string | undefined, host: string): IncomingMessage {
    return { socket: { remoteAddress }, headers: { origin, host } } as unknown as IncomingMessage;
}

describe('isLocalSameOrigin', () => {
    it('accepts the dev server page on this machine', () => {
        expect(isLocalSameOrigin(request('127.0.0.1', 'http://localhost:4321', 'localhost:4321'))).toBe(true);
    });

    it.each([
        ['a LAN visitor, because the dev server listens on 0.0.0.0', request('192.168.1.20', 'http://192.168.1.5:4321', '192.168.1.5:4321')],
        ['another site, because the issue is filed with your gh login', request('127.0.0.1', 'https://evil.example', 'localhost:4321')],
        ['a request without Origin', request('127.0.0.1', undefined, 'localhost:4321')],
    ])('refuses %s', (_reason, req) => {
        expect(isLocalSameOrigin(req)).toBe(false);
    });
});

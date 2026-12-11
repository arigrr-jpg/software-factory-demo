import { describe, it, expect } from 'vitest';
import { isNavLinkActive } from './nav';

describe('isNavLinkActive', () => {
    it.each([
        ['/', true],
        ['/accounts/1', true],
        ['/cards', false],
    ])('marks the home link active on %s: %s', (path: string, expected: boolean) => {
        expect(isNavLinkActive(path, '/')).toBe(expected);
    });

    it.each([
        ['/cards', true],
        ['/about', false],
        ['/', false],
    ])('marks a plain link active by its href on %s: %s', (path: string, expected: boolean) => {
        expect(isNavLinkActive(path, '/cards')).toBe(expected);
    });

    it.each([
        ['/resumen/2026-11', true],
        ['/resumen/2026-10', true],
        ['/resumen', true],
        ['/resumenes', false],
        ['/', false],
        ['/cards', false],
    ])('marks the Monthly summary link active on %s: %s', (path: string, expected: boolean) => {
        expect(isNavLinkActive(path, '/resumen/2026-11', '/resumen')).toBe(expected);
    });
});

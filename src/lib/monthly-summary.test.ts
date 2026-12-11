import { describe, it, expect } from 'vitest';
import { formatMonth } from './monthly-summary';

describe('formatMonth', () => {
    it.each([
        ['2026-11', 'noviembre de 2026'],
        ['2026-10', 'octubre de 2026'],
        ['2027-01', 'enero de 2027'],
        ['2026-12', 'diciembre de 2026'],
        ['2026-09', 'septiembre de 2026'],
    ])('formats %s as %s', (month, expected) => {
        expect(formatMonth(month)).toBe(expected);
    });

    it('returns the same name for the same month', () => {
        expect(formatMonth('2026-11')).toBe(formatMonth('2026-11'));
    });

    it.each(['2026-13', '2026-00', '2026-1', '2026-11-05', ''])('rejects the malformed month key %j', (month) => {
        expect(() => formatMonth(month)).toThrow('Invalid month key');
    });
});

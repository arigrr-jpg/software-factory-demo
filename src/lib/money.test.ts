import { describe, it, expect } from 'vitest';
import { formatDate, formatDayMonth, formatIban, formatMoneyRounded, maskIban } from './money';

describe('formatIban', () => {
    it('keeps the country code and check digits together, then groups in blocks of three', () => {
        expect(formatIban('ES0001820000000000000001')).toBe('ES00 018 200 000 000 000 000 01');
    });

    it('leaves no trailing space when the rest splits evenly in threes', () => {
        expect(formatIban('DE00123456789')).toBe('DE00 123 456 789');
    });

    it('returns a bare prefix unchanged', () => {
        expect(formatIban('ES00')).toBe('ES00');
    });
});

describe('maskIban', () => {
    it('keeps only the last three characters', () => {
        expect(maskIban('ES0001820000000000000001')).toBe('•••• 001');
    });
});

describe('formatDate', () => {
    it('formats an ISO date as dd/mm/yyyy', () => {
        expect(formatDate('2026-11-05')).toBe('05/11/2026');
    });
});

describe('formatDayMonth', () => {
    it.each([
        ['2026-10-01', '1 oct'],
        ['2026-11-30', '30 nov'],
    ])('formats %s as %s', (iso, expected) => {
        expect(formatDayMonth(iso)).toBe(expected);
    });
});

describe('formatMoneyRounded', () => {
    it('drops the cents for axis labels', () => {
        expect(formatMoneyRounded(1_050_000)).toBe('10.500\u00a0€');
        expect(formatMoneyRounded(99)).toBe('1\u00a0€');
    });
});

import { describe, it, expect } from 'vitest';
import { formatDate, formatDayMonth, formatIban, formatMoneyCompact, formatMoneyRounded, formatShortDate, maskIban } from './money';

describe('formatIban', () => {
    it.each([
        ['ES0001820000000000000001', 'ES00 018 200 000 000 000 000 01'],
        ['DE00123456789', 'DE00 123 456 789'],
        ['ES00', 'ES00'],
    ])('keeps the prefix of %s together, then groups in blocks of three', (iban, expected) => {
        expect(formatIban(iban)).toBe(expected);
    });

    it('returns an empty IBAN unchanged', () => {
        expect(formatIban('')).toBe('');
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

describe('formatMoneyCompact', () => {
    it.each([
        [120000, '1.200 €'],
        [18579, '185,79 €'],
        [141250, '1.412,50 €'],
        [50000, '500 €'],
        [0, '0 €'],
    ])('formats %i cents as %s', (cents, expected) => {
        expect(formatMoneyCompact(cents).replace(/\u00a0/g, ' ')).toBe(expected);
    });
});

describe('formatShortDate', () => {
    it('formats an ISO date as day, short month and year', () => {
        expect(formatShortDate('2027-06-30')).toBe('30 jun 2027');
    });

    it('drops the abbreviation dot from long month names', () => {
        expect(formatShortDate('2026-09-01')).toBe('1 sept 2026');
    });
});

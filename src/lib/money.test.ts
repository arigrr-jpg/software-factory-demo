import { describe, it, expect } from 'vitest';
import { formatDate, formatDayMonth, formatIban, formatMoneyRounded, maskIban } from './money';

describe('formatIban', () => {
    it('groups the IBAN in blocks of four', () => {
        expect(formatIban('ES0001820000000000000001')).toBe('ES00 0182 0000 0000 0000 0001');
    });
});

describe('maskIban', () => {
    it('keeps only the last four characters', () => {
        expect(maskIban('ES0001820000000000000001')).toBe('•••• 0001');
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

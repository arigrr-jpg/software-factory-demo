import { describe, it, expect } from 'vitest';
import { formatChangePct, formatDate, formatDayMonth, formatIban, formatMoney, formatMoneyRounded, formatMonth, maskIban } from './money';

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

describe('formatMoney', () => {
    it.each([
        [123_456, '1.234,56\u00a0€'],
        [1_234_567, '12.345,67\u00a0€'],
        [99_999, '999,99\u00a0€'],
        [-123_456, '-1.234,56\u00a0€'],
    ])('formats %i cents as %s, with a thousands separator from four digits', (cents, expected) => {
        expect(formatMoney(cents)).toBe(expected);
    });
});

describe('formatMoneyRounded', () => {
    it('groups four-digit amounts with a thousands separator', () => {
        expect(formatMoneyRounded(123_400)).toBe('1.234\u00a0€');
        expect(formatMoneyRounded(900_000)).toBe('9.000\u00a0€');
    });

    it('drops the cents for axis labels', () => {
        expect(formatMoneyRounded(1_050_000)).toBe('10.500\u00a0€');
        expect(formatMoneyRounded(99)).toBe('1\u00a0€');
    });
});

describe('formatMonth', () => {
    it.each([
        ['2026-11', 'Noviembre 2026'],
        ['2026-01', 'Enero 2026'],
        ['2027-12', 'Diciembre 2027'],
    ])('formats %s as %s', (yearMonth, expected) => {
        expect(formatMonth(yearMonth)).toBe(expected);
    });
});

describe('formatChangePct', () => {
    it.each([
        [12, '+12\u00a0%'],
        [-8, '\u22128\u00a0%'],
        [0, '0\u00a0%'],
        [null, '—'],
    ])('formats %s as %s', (pct, expected) => {
        expect(formatChangePct(pct)).toBe(expected);
    });
});

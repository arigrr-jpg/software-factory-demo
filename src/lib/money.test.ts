import { describe, it, expect } from 'vitest';
import { compactIban, formatDate, formatDayMonth, formatIban, formatMoney, formatMoneyChange, formatMoneyRounded, formatPercentChange, maskIban } from './money';

describe('formatIban', () => {
    it.each([
        ['ES0001820000000000000001', 'ES00 0182 0000 0000 0000 0001'],
        ['DE00123456789', 'DE00 1234 5678 9'],
        ['ES00', 'ES00'],
        ['ES0', 'ES0'],
    ])('groups %s in blocks of four from the first character', (iban, expected) => {
        expect(formatIban(iban)).toBe(expected);
    });

    it('returns an empty IBAN unchanged', () => {
        expect(formatIban('')).toBe('');
    });

    it('never leaves a block longer than four characters', () => {
        const blocks = formatIban('GB00123456789012345678901234').split(' ');
        expect(blocks.every((block) => block.length <= 4)).toBe(true);
        expect(blocks.slice(0, -1).every((block) => block.length === 4)).toBe(true);
    });
});

describe('compactIban', () => {
    it('removes the grouping spaces formatIban adds', () => {
        expect(compactIban(formatIban('ES0001820000000000000001'))).toBe('ES0001820000000000000001');
    });

    it('removes tabs, newlines and repeated spaces', () => {
        expect(compactIban(' ES00\t018  200\n01 ')).toBe('ES0001820001');
    });

    it('returns an already compact IBAN unchanged', () => {
        expect(compactIban('DE00123456789')).toBe('DE00123456789');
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

describe('formatMoneyChange', () => {
    it.each([
        [25_926, '+259,26\u00a0€'],
        [-123_456, '-1.234,56\u00a0€'],
        [0, '0,00\u00a0€'],
    ])('formats a change of %i cents as %s', (cents, expected) => {
        expect(formatMoneyChange(cents)).toBe(expected);
    });
});

describe('formatPercentChange', () => {
    it.each([
        [17.79, '+17,8\u00a0%'],
        [-5.25, '-5,3\u00a0%'],
        [0, '0\u00a0%'],
        [100, '+100\u00a0%'],
    ])('formats a change of %d percent as %s', (percent, expected) => {
        expect(formatPercentChange(percent)).toBe(expected);
    });
});

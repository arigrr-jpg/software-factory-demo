import { describe, it, expect } from 'vitest';
import { balanceChart, dailyBalances, monthlySummaries, spendingByCategory, summarizeCashFlow } from './insights';
import type { Transaction } from '../types/bank';

function tx(id: number, bookingDate: string, amountCents: number, category: string | null): Transaction {
    return {
        id,
        accountId: 1,
        bookingDate,
        description: `T${id}`,
        amountCents,
        category: category === null ? null : { id, name: category },
    };
}

const sample: Transaction[] = [
    tx(1, '2026-10-01', -85000, 'Vivienda'),
    tx(2, '2026-10-02', 215000, 'Nómina'),
    tx(3, '2026-10-03', -6000, 'Ocio'),
    tx(4, '2026-10-04', -4000, 'Ocio'),
    tx(5, '2026-10-05', -30000, 'Ahorro'),
    tx(6, '2026-10-06', 30000, 'Ahorro'),
];

describe('spendingByCategory', () => {
    it('groups debits by category, biggest first, ignoring internal transfers and credits', () => {
        const result = spendingByCategory(sample);
        expect(result.map((r) => [r.name, r.cents])).toEqual([
            ['Vivienda', 85000],
            ['Ocio', 10000],
        ]);
        expect(result[0].share).toBeCloseTo(85000 / 95000);
    });

    it('returns an empty list when there are no transactions', () => {
        expect(spendingByCategory([])).toEqual([]);
    });

    it('is deterministic regardless of input order and breaks ties by name', () => {
        const tied: Transaction[] = [tx(1, '2026-10-01', -100, 'B'), tx(2, '2026-10-01', -100, 'A')];
        expect(spendingByCategory(tied).map((r) => r.name)).toEqual(['A', 'B']);
        expect(spendingByCategory([...tied].reverse()).map((r) => r.name)).toEqual(['A', 'B']);
    });

    it('labels transactions without category', () => {
        expect(spendingByCategory([tx(1, '2026-10-01', -500, null)])[0].name).toBe('Sin categoría');
    });
});

describe('summarizeCashFlow', () => {
    it('sums income and spending in cents excluding internal transfers', () => {
        expect(summarizeCashFlow(sample)).toEqual({ incomeCents: 215000, expenseCents: 95000 });
    });

    it('returns zeros for an empty list', () => {
        expect(summarizeCashFlow([])).toEqual({ incomeCents: 0, expenseCents: 0 });
    });
});

describe('monthlySummaries', () => {
    it('returns one summary per month, newest month first', () => {
        const result = monthlySummaries([
            tx(1, '2026-10-02', 1000, 'Nómina'),
            tx(2, '2026-12-01', 1000, 'Nómina'),
            tx(3, '2026-11-15', 1000, 'Nómina'),
        ]);
        expect(result.map((r) => r.month)).toEqual(['2026-12', '2026-11', '2026-10']);
    });

    it('excludes internal transfers from income and spending', () => {
        expect(monthlySummaries(sample)).toEqual([
            { month: '2026-10', incomeCents: 215000, expenseCents: 95000, netSavingsCents: 120000, expenseChangePct: null },
        ]);
    });

    it('gives negative net savings when more went out than came in', () => {
        const [month] = monthlySummaries([tx(1, '2026-11-01', 5000, 'Nómina'), tx(2, '2026-11-02', -8000, 'Ocio')]);
        expect(month.netSavingsCents).toBe(-3000);
    });

    it('compares spending with the previous month with data, rounding the percentage', () => {
        const result = monthlySummaries([
            tx(1, '2026-10-01', -3000, 'Ocio'),
            tx(2, '2026-11-01', -3500, 'Ocio'),
            tx(3, '2027-01-01', -1000, 'Ocio'),
        ]);
        // Nov: +500/3000 = 16.67 % -> 17; Jan (no December data): -2500/3500 = -71.43 % -> -71.
        expect(result.map((r) => [r.month, r.expenseChangePct])).toEqual([
            ['2027-01', -71],
            ['2026-11', 17],
            ['2026-10', null],
        ]);
    });

    it('has no spending change when the previous month had no spending', () => {
        const result = monthlySummaries([tx(1, '2026-10-01', 1000, 'Nómina'), tx(2, '2026-11-01', -500, 'Ocio')]);
        expect(result.map((r) => r.expenseChangePct)).toEqual([null, null]);
    });

    it('returns an empty list when there are no transactions', () => {
        expect(monthlySummaries([])).toEqual([]);
    });
});

describe('dailyBalances', () => {
    it('returns one end-of-day balance per calendar day, filling days without movements', () => {
        const days = dailyBalances(1000, [
            tx(3, '2026-10-03', 500, 'X'),
            tx(1, '2026-10-01', -200, 'X'),
            tx(2, '2026-10-01', -100, 'X'),
        ]);
        expect(days).toEqual([
            { date: '2026-10-01', balanceCents: 700, changeCents: -300, movementCount: 2 },
            { date: '2026-10-02', balanceCents: 700, changeCents: 0, movementCount: 0 },
            { date: '2026-10-03', balanceCents: 1200, changeCents: 500, movementCount: 1 },
        ]);
    });

    it('crosses month boundaries', () => {
        const days = dailyBalances(0, [tx(1, '2026-10-31', 1, 'X'), tx(2, '2026-11-01', 1, 'X')]);
        expect(days.map((d) => d.date)).toEqual(['2026-10-31', '2026-11-01']);
    });

    it('returns an empty list without transactions', () => {
        expect(dailyBalances(1000, [])).toEqual([]);
    });
});

describe('balanceChart', () => {
    it('uses round gridlines that contain the whole series', () => {
        const { ticks } = balanceChart([1_012_345, 1_203_914]);
        expect(ticks.map((t) => t.valueCents)).toEqual([1_000_000, 1_050_000, 1_100_000, 1_150_000, 1_200_000, 1_250_000]);
        expect(ticks[0].y).toBe(100);
        expect(ticks[ticks.length - 1].y).toBe(0);
    });

    it('spreads points across the width and places them on the value scale', () => {
        const { points, line, area } = balanceChart([0, 100, 200], 2);
        expect(points).toEqual([
            { x: 0, y: 100 },
            { x: 50, y: 50 },
            { x: 100, y: 0 },
        ]);
        expect(line).toBe('M0.00,100.00 L50.00,50.00 L100.00,0.00');
        expect(area.endsWith('L100.00,100 L0.00,100 Z')).toBe(true);
    });

    it('handles a flat series and an empty one', () => {
        expect(balanceChart([500, 500]).line).not.toContain('NaN');
        expect(balanceChart([])).toEqual({ points: [], line: '', area: '', ticks: [] });
    });
});

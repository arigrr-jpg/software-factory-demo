import { describe, it, expect } from 'vitest';
import { balanceChart, dailyBalances, dateLabelIndexes, spendingByCategory, summarizeCashFlow } from './insights';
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

    it('gives each category a share of total spending between 0 and 1, summing to 1', () => {
        const shares = spendingByCategory(sample).map((r) => r.share);
        expect(shares.every((share) => share > 0 && share <= 1)).toBe(true);
        expect(shares.reduce((sum, share) => sum + share, 0)).toBeCloseTo(1);
    });

    it('labels transactions without category', () => {
        expect(spendingByCategory([tx(1, '2026-10-01', -500, null)])[0].name).toBe('Sin categoría');
    });
});

describe('summarizeCashFlow', () => {
    it('sums income and spending as positive cents, excluding internal transfers', () => {
        expect(summarizeCashFlow(sample)).toEqual({ incomeCents: 215000, expenseCents: 95000 });
    });

    it('returns zeros for an empty list', () => {
        expect(summarizeCashFlow([])).toEqual({ incomeCents: 0, expenseCents: 0 });
    });
});

describe('dailyBalances', () => {
    it('returns one end-of-day balance per calendar day, filling days without movements so the chart x axis is proportional to time', () => {
        const days = dailyBalances(1000, [
            tx(3, '2026-10-03', 500, 'X'),
            tx(1, '2026-10-01', -200, 'X'),
            tx(2, '2026-10-01', -100, 'X'),
        ]);
        expect(days).toEqual([
            { date: '2026-10-01', balanceCents: 700, netChangeCents: -300, movementCount: 2 },
            { date: '2026-10-02', balanceCents: 700, netChangeCents: 0, movementCount: 0 },
            { date: '2026-10-03', balanceCents: 1200, netChangeCents: 500, movementCount: 1 },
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
    it('uses round 1/2/2.5/5 x 10^n gridlines that contain the whole series, lowest first', () => {
        const { ticks } = balanceChart([1_012_345, 1_203_914]);
        expect(ticks.map((t) => t.valueCents)).toEqual([1_000_000, 1_050_000, 1_100_000, 1_150_000, 1_200_000, 1_250_000]);
        expect(ticks[0].y).toBe(100);
        expect(ticks[ticks.length - 1].y).toBe(0);
    });

    it('places points in percent of the plot (x from the left, y from the top) and draws paths in a 0..100 viewBox', () => {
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

describe('dateLabelIndexes', () => {
    it('labels one day per week and always the last day', () => {
        expect(dateLabelIndexes(15)).toEqual([0, 7, 14]);
    });

    it('drops a weekly label that falls too close to the last day', () => {
        expect(dateLabelIndexes(10)).toEqual([0, 9]);
    });

    it('returns no labels without days', () => {
        expect(dateLabelIndexes(0)).toEqual([]);
    });
});

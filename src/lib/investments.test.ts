import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDatabase } from '../../db/test-helpers';
import { holdings } from '../../db/schema';
import type { Database } from './db';
import type { HoldingRow } from '../../db/schema';
import { getAllHoldings, percentOf, portfolioWeights, summarizePortfolio, valueHolding } from './investments';

function row(id: number, symbol: string, units: number, priceCents: number, averageCostCents: number = priceCents): HoldingRow {
    return { id, symbol, name: `Name ${symbol}`, type: 'Acción', units, averageCostCents, priceCents };
}

describe('investments data layer', () => {
    let db: Database;

    beforeEach(async () => {
        db = await createTestDatabase();
        await db.insert(holdings).values([
            { symbol: 'ZZZ', name: 'Zeta', type: 'Acción', units: 10, averageCostCents: 1000, priceCents: 1250 },
            { symbol: 'AAA', name: 'Alfa', type: 'ETF', units: 3, averageCostCents: 2000, priceCents: 1500 },
        ]);
    });

    it('returns holdings ordered by name', async () => {
        const result = await getAllHoldings(db);
        expect(result.map((h) => h.symbol)).toEqual(['AAA', 'ZZZ']);
    });

    it('values each holding in cents: market value, cost and gain', async () => {
        const result = await getAllHoldings(db);
        expect(result[0]).toMatchObject({ marketValueCents: 4500, costCents: 6000, gainCents: -1500 });
        expect(result[1]).toMatchObject({ marketValueCents: 12500, costCents: 10000, gainCents: 2500 });
    });

    it('returns an empty list when there are no holdings', async () => {
        const empty = await createTestDatabase();
        expect(await getAllHoldings(empty)).toEqual([]);
    });
});

describe('summarizePortfolio', () => {
    it('adds up value, cost and gain and gives the gain as a percent of the cost', () => {
        const list = [
            valueHolding({ id: 1, symbol: 'A', name: 'A', type: 'Acción', units: 10, averageCostCents: 1000, priceCents: 1250 }),
            valueHolding({ id: 2, symbol: 'B', name: 'B', type: 'ETF', units: 3, averageCostCents: 2000, priceCents: 1500 }),
        ];
        expect(summarizePortfolio(list)).toEqual({
            marketValueCents: 17000,
            costCents: 16000,
            gainCents: 1000,
            gainPercent: 6.25,
        });
    });

    it('is all zero for an empty portfolio', () => {
        expect(summarizePortfolio([])).toEqual({ marketValueCents: 0, costCents: 0, gainCents: 0, gainPercent: 0 });
    });
});

describe('valueHolding', () => {
    it('gives the gain as a percent of the cost', () => {
        // Aceros del Cantábrico in the seed: 250 units bought at 6,40 €, now at 5,72 €.
        expect(valueHolding(row(1, 'ACC', 250, 572, 640)).gainPercent).toBe(-10.625);
    });

    it('gives a 0 % gain when nothing was invested', () => {
        expect(valueHolding(row(1, 'FREE', 10, 500, 0)).gainPercent).toBe(0);
    });
});

describe('portfolioWeights', () => {
    it('orders by market value, largest first, with unrounded weights', () => {
        const list = [row(1, 'A', 1, 1000), row(2, 'B', 1, 3000), row(3, 'C', 1, 4000)].map(valueHolding);
        expect(portfolioWeights(list)).toEqual([
            { symbol: 'C', name: 'Name C', marketValueCents: 4000, weightPercent: 50 },
            { symbol: 'B', name: 'Name B', marketValueCents: 3000, weightPercent: 37.5 },
            { symbol: 'A', name: 'Name A', marketValueCents: 1000, weightPercent: 12.5 },
        ]);
    });

    it('breaks ties by symbol, ascending', () => {
        const list = [row(1, 'ZZ', 1, 1000), row(2, 'MM', 1, 2000), row(3, 'AA', 1, 1000)].map(valueHolding);
        expect(portfolioWeights(list).map((w) => w.symbol)).toEqual(['MM', 'AA', 'ZZ']);
    });

    it('returns an empty list for an empty portfolio', () => {
        expect(portfolioWeights([])).toEqual([]);
    });

    it('weighs every holding 0 when the portfolio is worth nothing', () => {
        const list = [row(1, 'A', 0, 1000), row(2, 'B', 5, 0)].map(valueHolding);
        expect(portfolioWeights(list).map((w) => w.weightPercent)).toEqual([0, 0]);
    });
});

describe('percentOf', () => {
    it('gives the part as an unrounded percent of the whole', () => {
        expect(percentOf(-170, 1600)).toBe(-10.625);
    });

    it('gives 0 when the whole is 0', () => {
        expect(percentOf(500, 0)).toBe(0);
    });
});

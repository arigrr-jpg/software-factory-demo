import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDatabase } from '../../db/test-helpers';
import { holdings } from '../../db/schema';
import type { Database } from './db';
import { getAllHoldings, summarizePortfolio, valueHolding } from './investments';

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

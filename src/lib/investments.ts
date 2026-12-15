import { asc } from 'drizzle-orm';
import type { Database } from './db';
import { holdings, type HoldingRow } from '../../db/schema';

/** A holding with its market value, cost and gain, all in integer cents. */
export interface Holding extends HoldingRow {
    marketValueCents: number;
    costCents: number;
    gainCents: number;
}

/** The whole portfolio's market value, cost and gain in cents, and the gain as a percent of the cost. */
export interface PortfolioSummary {
    marketValueCents: number;
    costCents: number;
    gainCents: number;
    /** For display only; money stays in cents. 0 when nothing was invested. */
    gainPercent: number;
}

/** Value one holding row: units × price and units × average cost. */
export function valueHolding(row: HoldingRow): Holding {
    const marketValueCents = row.units * row.priceCents;
    const costCents = row.units * row.averageCostCents;
    return { ...row, marketValueCents, costCents, gainCents: marketValueCents - costCents };
}

/** Every holding in the portfolio, valued, ordered by name then id. */
export async function getAllHoldings(db: Database): Promise<Holding[]> {
    const rows = await db.select().from(holdings).orderBy(asc(holdings.name), asc(holdings.id));
    return rows.map(valueHolding);
}

/** Add up the holdings' value, cost and gain. */
export function summarizePortfolio(list: Holding[]): PortfolioSummary {
    const marketValueCents = list.reduce((sum, h) => sum + h.marketValueCents, 0);
    const costCents = list.reduce((sum, h) => sum + h.costCents, 0);
    const gainCents = marketValueCents - costCents;
    return {
        marketValueCents,
        costCents,
        gainCents,
        gainPercent: costCents === 0 ? 0 : (gainCents * 100) / costCents,
    };
}

import { asc } from 'drizzle-orm';
import type { Database } from './db';
import { holdings, type HoldingRow } from '../../db/schema';

/** A holding with its market value, cost and gain, all in integer cents. */
export interface Holding extends HoldingRow {
    marketValueCents: number;
    costCents: number;
    gainCents: number;
    /** The gain as a percent of the cost, for display only; money stays in cents. 0 when nothing was invested. */
    gainPercent: number;
}

/** A holding's weight in the portfolio: its market value as a percent of the whole portfolio's. */
export interface HoldingWeight {
    symbol: string;
    name: string;
    marketValueCents: number;
    /** Unrounded, for display only. 0 for every holding when the portfolio is worth nothing. */
    weightPercent: number;
}

/** The whole portfolio's market value, cost and gain in cents, and the gain as a percent of the cost. */
export interface PortfolioSummary {
    marketValueCents: number;
    costCents: number;
    gainCents: number;
    /** For display only; money stays in cents. 0 when nothing was invested. */
    gainPercent: number;
}

/** `part` as a percent of `whole`, unrounded, for display only; 0 when `whole` is 0. */
export function percentOf(part: number, whole: number): number {
    return whole === 0 ? 0 : (part * 100) / whole;
}

/** Value one holding row: units × price and units × average cost. */
export function valueHolding(row: HoldingRow): Holding {
    const marketValueCents = row.units * row.priceCents;
    const costCents = row.units * row.averageCostCents;
    const gainCents = marketValueCents - costCents;
    return { ...row, marketValueCents, costCents, gainCents, gainPercent: percentOf(gainCents, costCents) };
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
        gainPercent: percentOf(gainCents, costCents),
    };
}

/** Code-unit order, not locale order, so static builds stay reproducible. */
function compareSymbols(a: string, b: string): number {
    if (a === b) return 0;
    return a < b ? -1 : 1;
}

/** Each holding's weight in the portfolio, by market value (largest first), ties broken by symbol. */
export function portfolioWeights(list: Holding[]): HoldingWeight[] {
    const totalCents = list.reduce((sum, h) => sum + h.marketValueCents, 0);
    return list
        .map((h) => ({
            symbol: h.symbol,
            name: h.name,
            marketValueCents: h.marketValueCents,
            weightPercent: percentOf(h.marketValueCents, totalCents),
        }))
        .sort((a, b) => b.marketValueCents - a.marketValueCents || compareSymbols(a.symbol, b.symbol));
}

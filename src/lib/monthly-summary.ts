import { asc, sql } from 'drizzle-orm';
import type { Database } from './db';
import { transactions } from '../../db/schema';
import { getAllTransactions } from './accounts';
import { spendingByCategory, summarizeCashFlow } from './insights';

const MONTH_NAMES: readonly string[] = [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
];

const MONTH_KEY = /^(\d{4})-(\d{2})$/;

/** Turns a `YYYY-MM` month key into its Spanish name, e.g. `2026-11` → `noviembre de 2026`. */
export function formatMonth(month: string): string {
    const match = MONTH_KEY.exec(month);
    const monthIndex = match ? Number(match[2]) - 1 : -1;
    if (!match || monthIndex < 0 || monthIndex > 11) {
        throw new Error(`Invalid month key: ${month}`);
    }
    return `${MONTH_NAMES[monthIndex]} de ${match[1]}`;
}

// --- Months with Transactions ---

/** Every distinct `YYYY-MM` month with at least one Transaction, across all Accounts, oldest first. */
export async function getSummaryMonths(db: Database): Promise<string[]> {
    const month = sql<string>`substr(${transactions.bookingDate}, 1, 7)`;
    const rows = await db.selectDistinct({ month }).from(transactions).orderBy(asc(month));
    return rows.map((row) => row.month);
}

// --- Monthly summary ---

/** One month's totals across every Account. Internal transfers are left out. */
export interface MonthlySummary {
    /** Month key, `YYYY-MM`. */
    month: string;
    /** Total external Credits, in positive integer cents. */
    incomeCents: number;
    /** Total external Debits, in positive integer cents. */
    expenseCents: number;
    /** `incomeCents - expenseCents`, signed integer cents. */
    netCents: number;
    /** The three Categories with the most spending, biggest first, then by name. */
    topCategories: { name: string; cents: number }[];
}

const TOP_CATEGORY_COUNT = 3;

/** Income, spending, net saving and top spending Categories for the `YYYY-MM` month. */
export async function getMonthlySummary(db: Database, month: string): Promise<MonthlySummary> {
    const monthTransactions = (await getAllTransactions(db)).filter(
        (transaction) => transaction.bookingDate.slice(0, 7) === month,
    );
    const { incomeCents, expenseCents } = summarizeCashFlow(monthTransactions);
    const topCategories = spendingByCategory(monthTransactions)
        .slice(0, TOP_CATEGORY_COUNT)
        .map(({ name, cents }) => ({ name, cents }));
    return { month, incomeCents, expenseCents, netCents: incomeCents - expenseCents, topCategories };
}

// --- Comparison with the previous month ---

/** How a month's income and spending changed against the previous month. */
export interface MonthlyComparison {
    /** `current.incomeCents - previous.incomeCents`, signed integer cents. */
    incomeDeltaCents: number;
    /** `current.expenseCents - previous.expenseCents`, signed integer cents. */
    expenseDeltaCents: number;
    /** Income change relative to the previous month, in percent. Absent when the previous income was 0. */
    incomePercent?: number;
    /** Spending change relative to the previous month, in percent. Absent when the previous spending was 0. */
    expensePercent?: number;
}

/** Change in percent from `previousCents` to `currentCents`, or `undefined` when there is no base to compare with. */
function percentChange(previousCents: number, currentCents: number): number | undefined {
    return previousCents === 0 ? undefined : ((currentCents - previousCents) / previousCents) * 100;
}

/**
 * Compares a Monthly summary with the previous month's. Returns `null` when there is no
 * previous month, so a page can say so instead of showing a misleading zero.
 */
export function compareMonthlySummaries(
    previous: MonthlySummary | null,
    current: MonthlySummary,
): MonthlyComparison | null {
    if (previous === null) {
        return null;
    }
    const comparison: MonthlyComparison = {
        incomeDeltaCents: current.incomeCents - previous.incomeCents,
        expenseDeltaCents: current.expenseCents - previous.expenseCents,
    };
    const incomePercent = percentChange(previous.incomeCents, current.incomeCents);
    if (incomePercent !== undefined) {
        comparison.incomePercent = incomePercent;
    }
    const expensePercent = percentChange(previous.expenseCents, current.expenseCents);
    if (expensePercent !== undefined) {
        comparison.expensePercent = expensePercent;
    }
    return comparison;
}

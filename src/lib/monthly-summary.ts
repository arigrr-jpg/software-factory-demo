import type { Database } from './db';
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

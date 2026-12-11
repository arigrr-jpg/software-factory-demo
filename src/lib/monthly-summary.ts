import { asc, sql } from 'drizzle-orm';
import type { Database } from './db';
import { transactions } from '../../db/schema';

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

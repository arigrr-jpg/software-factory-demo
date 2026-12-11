import type { Transaction } from '../types/bank';

/** Categories that only move money between own accounts and must not count as income or spending. */
const INTERNAL_CATEGORIES: ReadonlySet<string> = new Set(['Ahorro']);

const UNCATEGORIZED = 'Sin categoría';

export interface CategorySpend {
    name: string;
    /** Total spent, in positive cents. */
    cents: number;
    /** Share of the total spending, between 0 and 1. */
    share: number;
}

export interface CashFlow {
    incomeCents: number;
    /** Total spent, in positive cents. */
    expenseCents: number;
}

function isExternal(transaction: Transaction): boolean {
    return !INTERNAL_CATEGORIES.has(transaction.category?.name ?? '');
}

/** Spending (debits) grouped by category, biggest first, then by name. Internal transfers are ignored. */
export function spendingByCategory(transactions: Transaction[]): CategorySpend[] {
    const totals = new Map<string, number>();
    for (const transaction of transactions) {
        if (transaction.amountCents >= 0 || !isExternal(transaction)) continue;
        const name = transaction.category?.name ?? UNCATEGORIZED;
        totals.set(name, (totals.get(name) ?? 0) + -transaction.amountCents);
    }
    const grand = [...totals.values()].reduce((sum, cents) => sum + cents, 0);
    return [...totals.entries()]
        .map(([name, cents]) => ({ name, cents, share: grand === 0 ? 0 : cents / grand }))
        .sort((a, b) => b.cents - a.cents || a.name.localeCompare(b.name, 'es'));
}

/** Total income and spending, in cents. Internal transfers are ignored. */
export function summarizeCashFlow(transactions: Transaction[]): CashFlow {
    let incomeCents = 0;
    let expenseCents = 0;
    for (const transaction of transactions) {
        if (!isExternal(transaction)) continue;
        if (transaction.amountCents >= 0) incomeCents += transaction.amountCents;
        else expenseCents += -transaction.amountCents;
    }
    return { incomeCents, expenseCents };
}

export interface MonthlySummary {
    /** Calendar month, YYYY-MM. */
    month: string;
    incomeCents: number;
    /** Total spent, in positive cents. */
    expenseCents: number;
    /** Income minus spending, signed (negative when more went out than came in). */
    netSavingsCents: number;
    /** Change in spending against the previous month with data, as a rounded percentage; null when there is nothing to compare. */
    expenseChangePct: number | null;
}

/**
 * One cash-flow summary per calendar month, newest month first, with the same rules as
 * `summarizeCashFlow` (internal transfers are ignored). The spending change compares each month
 * with the previous month that has transactions.
 */
export function monthlySummaries(transactions: Transaction[]): MonthlySummary[] {
    const byMonth = new Map<string, Transaction[]>();
    for (const transaction of transactions) {
        const month = transaction.bookingDate.slice(0, 7);
        const group = byMonth.get(month) ?? [];
        group.push(transaction);
        byMonth.set(month, group);
    }
    const months = [...byMonth.keys()].sort();
    const summaries: MonthlySummary[] = [];
    let previousExpenseCents: number | null = null;
    for (const month of months) {
        const { incomeCents, expenseCents } = summarizeCashFlow(byMonth.get(month) ?? []);
        const expenseChangePct =
            previousExpenseCents === null || previousExpenseCents === 0
                ? null
                : Math.round(((expenseCents - previousExpenseCents) / previousExpenseCents) * 100);
        summaries.push({ month, incomeCents, expenseCents, netSavingsCents: incomeCents - expenseCents, expenseChangePct });
        previousExpenseCents = expenseCents;
    }
    return summaries.reverse();
}

export interface DailyBalance {
    /** ISO date, YYYY-MM-DD. */
    date: string;
    /** Balance at the end of the day. */
    balanceCents: number;
    /** Net movement booked that day. */
    changeCents: number;
    movementCount: number;
}

function nextDay(isoDate: string): string {
    const date = new Date(`${isoDate}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + 1);
    return date.toISOString().slice(0, 10);
}

/**
 * End-of-day balance for every calendar day between the first and last booking date, so a chart's
 * x axis is proportional to time. Days without movements repeat the previous balance.
 */
export function dailyBalances(openingCents: number, transactions: Transaction[]): DailyBalance[] {
    if (transactions.length === 0) return [];
    const byDate = new Map<string, { changeCents: number; movementCount: number }>();
    for (const transaction of transactions) {
        const day = byDate.get(transaction.bookingDate) ?? { changeCents: 0, movementCount: 0 };
        day.changeCents += transaction.amountCents;
        day.movementCount += 1;
        byDate.set(transaction.bookingDate, day);
    }
    const dates = [...byDate.keys()].sort();
    const last = dates[dates.length - 1];
    const days: DailyBalance[] = [];
    let running = openingCents;
    for (let date = dates[0]; date <= last; date = nextDay(date)) {
        const day = byDate.get(date) ?? { changeCents: 0, movementCount: 0 };
        running += day.changeCents;
        days.push({ date, balanceCents: running, ...day });
    }
    return days;
}

export interface BalanceChart {
    /** Point positions in percent of the plot area: x from the left, y from the top. */
    points: { x: number; y: number }[];
    /** SVG paths in a 0..100 x 0..100 viewBox (draw with preserveAspectRatio="none"). */
    line: string;
    area: string;
    /** Gridline values, lowest first, with their y position in percent from the top. */
    ticks: { valueCents: number; y: number }[];
}

/** Smallest 1/2/2.5/5 x 10^n step that splits `span` into at most `count` intervals. */
function niceStep(span: number, count: number): number {
    const raw = span / count;
    const magnitude = 10 ** Math.floor(Math.log10(raw));
    const factor = [1, 2, 2.5, 5, 10].find((f) => f * magnitude >= raw) ?? 10;
    return factor * magnitude;
}

/** Scale a series of balances into chart geometry with round gridlines (about `tickCount` intervals). */
export function balanceChart(values: number[], tickCount: number = 4): BalanceChart {
    if (values.length === 0) return { points: [], line: '', area: '', ticks: [] };
    const min = Math.min(...values);
    const max = Math.max(...values);
    const step = niceStep(Math.max(max - min, 100), tickCount);
    const low = Math.floor(min / step) * step;
    const high = Math.max(Math.ceil(max / step) * step, low + step);
    const yOf = (value: number): number => ((high - value) / (high - low)) * 100;
    const points = values.map((value, index) => ({
        x: values.length === 1 ? 50 : (index / (values.length - 1)) * 100,
        y: yOf(value),
    }));
    const line = `M${points.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' L')}`;
    const area = `${line} L${points[points.length - 1].x.toFixed(2)},100 L${points[0].x.toFixed(2)},100 Z`;
    const ticks: BalanceChart['ticks'] = [];
    for (let value = low; value <= high; value += step) ticks.push({ valueCents: value, y: yOf(value) });
    return { points, line, area, ticks };
}

import type { Cents, IsoDate, Transaction } from '../types/bank';

type Percent = number;
type Fraction = number;

const INTERNAL_TRANSFER_CATEGORIES: ReadonlySet<string> = new Set(['Ahorro']);

const UNCATEGORIZED = 'Sin categoría';

export interface CategorySpend {
    name: string;
    cents: Cents;
    share: Fraction;
}

export interface CashFlow {
    incomeCents: Cents;
    expenseCents: Cents;
}

function isExternal(transaction: Transaction): boolean {
    return !INTERNAL_TRANSFER_CATEGORIES.has(transaction.category?.name ?? '');
}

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

export interface DailyBalance {
    date: IsoDate;
    balanceCents: Cents;
    netChangeCents: Cents;
    movementCount: number;
}

function nextDay(isoDate: IsoDate): IsoDate {
    const date = new Date(`${isoDate}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + 1);
    return date.toISOString().slice(0, 10);
}

export function dailyBalances(openingCents: Cents, transactions: Transaction[]): DailyBalance[] {
    if (transactions.length === 0) return [];
    const byDate = new Map<string, { netChangeCents: number; movementCount: number }>();
    for (const transaction of transactions) {
        const day = byDate.get(transaction.bookingDate) ?? { netChangeCents: 0, movementCount: 0 };
        day.netChangeCents += transaction.amountCents;
        day.movementCount += 1;
        byDate.set(transaction.bookingDate, day);
    }
    const dates = [...byDate.keys()].sort();
    const last = dates[dates.length - 1];
    const days: DailyBalance[] = [];
    let running = openingCents;
    for (let date = dates[0]; date <= last; date = nextDay(date)) {
        const day = byDate.get(date) ?? { netChangeCents: 0, movementCount: 0 };
        running += day.netChangeCents;
        days.push({ date, balanceCents: running, ...day });
    }
    return days;
}

export interface BalanceChart {
    points: { x: Percent; y: Percent }[];
    line: string;
    area: string;
    ticks: { valueCents: Cents; y: Percent }[];
}

const ROUND_STEP_FACTORS = [1, 2, 2.5, 5, 10];

function smallestRoundStep(span: number, maxIntervals: number): number {
    const raw = span / maxIntervals;
    const magnitude = 10 ** Math.floor(Math.log10(raw));
    const factor = ROUND_STEP_FACTORS.find((f) => f * magnitude >= raw) ?? 10;
    return factor * magnitude;
}

export function balanceChart(values: Cents[], targetIntervals: number = 4): BalanceChart {
    if (values.length === 0) return { points: [], line: '', area: '', ticks: [] };
    const min = Math.min(...values);
    const max = Math.max(...values);
    const step = smallestRoundStep(Math.max(max - min, 100), targetIntervals);
    const low = Math.floor(min / step) * step;
    const high = Math.max(Math.ceil(max / step) * step, low + step);
    const yOf = (value: Cents): Percent => ((high - value) / (high - low)) * 100;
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

const DAYS_PER_WEEK = 7;

export function dateLabelIndexes(dayCount: number): number[] {
    if (dayCount === 0) return [];
    const lastIndex = dayCount - 1;
    const weeklyStarts = Array.from({ length: dayCount }, (_, index) => index).filter(
        (index) => index % DAYS_PER_WEEK === 0 && lastIndex - index >= DAYS_PER_WEEK - 1,
    );
    return [...weeklyStarts, lastIndex];
}

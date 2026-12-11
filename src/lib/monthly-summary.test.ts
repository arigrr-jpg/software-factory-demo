import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDatabase } from '../../db/test-helpers';
import { accounts, categories, transactions } from '../../db/schema';
import type { Database } from './db';
import { compareMonthlySummaries, formatMonth, getMonthlySummary, getSummaryMonths } from './monthly-summary';
import type { MonthlySummary } from './monthly-summary';

describe('formatMonth', () => {
    it.each([
        ['2026-11', 'noviembre de 2026'],
        ['2026-10', 'octubre de 2026'],
        ['2027-01', 'enero de 2027'],
        ['2026-12', 'diciembre de 2026'],
        ['2026-09', 'septiembre de 2026'],
    ])('formats %s as %s', (month, expected) => {
        expect(formatMonth(month)).toBe(expected);
    });

    it('returns the same name for the same month', () => {
        expect(formatMonth('2026-11')).toBe(formatMonth('2026-11'));
    });

    it.each(['2026-13', '2026-00', '2026-1', '2026-11-05', ''])('rejects the malformed month key %j', (month) => {
        expect(() => formatMonth(month)).toThrow('Invalid month key');
    });
});

// --- Monthly summary ---

interface MovementFixture {
    account: 'main' | 'savings';
    category: string;
    bookingDate: string;
    amountCents: number;
}

async function seedMovements(db: Database, movements: MovementFixture[]): Promise<void> {
    const [main] = await db
        .insert(accounts)
        .values({ name: 'Nómina', iban: 'ES01', type: 'Corriente', currency: 'EUR', openingBalanceCents: 0 })
        .returning({ id: accounts.id });
    const [savings] = await db
        .insert(accounts)
        .values({ name: 'Ahorro', iban: 'ES02', type: 'Ahorro', currency: 'EUR', openingBalanceCents: 0 })
        .returning({ id: accounts.id });
    const categoryIds = new Map<string, number>();
    for (const name of new Set(movements.map((m) => m.category))) {
        const [row] = await db
            .insert(categories)
            .values({ name, description: name })
            .returning({ id: categories.id });
        categoryIds.set(name, row.id);
    }
    if (movements.length === 0) return;
    await db.insert(transactions).values(
        movements.map((m, index) => ({
            accountId: m.account === 'main' ? main.id : savings.id,
            categoryId: categoryIds.get(m.category) ?? 0,
            bookingDate: m.bookingDate,
            description: `Movimiento ${index}`,
            amountCents: m.amountCents,
        })),
    );
}

describe('getSummaryMonths', () => {
    let db: Database;

    beforeEach(async () => {
        db = await createTestDatabase();
    });

    function movementOn(account: 'main' | 'savings', bookingDate: string): MovementFixture {
        return { account, category: 'Ocio', bookingDate, amountCents: -100 };
    }

    it('returns no months on an empty database', async () => {
        expect(await getSummaryMonths(db)).toEqual([]);
    });

    it('returns each month once, oldest first, across every Account', async () => {
        await seedMovements(db, [
            movementOn('main', '2026-11-15'),
            movementOn('savings', '2026-09-02'),
            movementOn('main', '2026-10-01'),
            movementOn('savings', '2026-11-30'),
            movementOn('savings', '2026-10-31'),
            movementOn('main', '2026-09-20'),
        ]);
        expect(await getSummaryMonths(db)).toEqual(['2026-09', '2026-10', '2026-11']);
    });

    it('leaves out a month without Transactions', async () => {
        await seedMovements(db, [movementOn('main', '2027-01-10'), movementOn('savings', '2026-11-05')]);
        expect(await getSummaryMonths(db)).toEqual(['2026-11', '2027-01']);
    });
});

describe('getMonthlySummary', () => {
    let db: Database;

    beforeEach(async () => {
        db = await createTestDatabase();
    });

    it('returns zeros and no Categories for a month without Transactions', async () => {
        await seedMovements(db, [{ account: 'main', category: 'Compras', bookingDate: '2026-10-03', amountCents: -1000 }]);

        const summary = await getMonthlySummary(db, '2026-11');

        expect(summary).toEqual({ month: '2026-11', incomeCents: 0, expenseCents: 0, netCents: 0, topCategories: [] });
    });

    it('ignores Transactions from other months', async () => {
        await seedMovements(db, [
            { account: 'main', category: 'Nómina', bookingDate: '2026-10-31', amountCents: 500000 },
            { account: 'main', category: 'Compras', bookingDate: '2026-11-01', amountCents: -1500 },
            { account: 'main', category: 'Nómina', bookingDate: '2026-11-30', amountCents: 200000 },
            { account: 'main', category: 'Compras', bookingDate: '2026-12-01', amountCents: -9900 },
        ]);

        const summary = await getMonthlySummary(db, '2026-11');

        expect(summary.incomeCents).toBe(200000);
        expect(summary.expenseCents).toBe(1500);
        expect(summary.topCategories).toEqual([{ name: 'Compras', cents: 1500 }]);
    });

    it('counts «Ahorro» Transactions as neither income nor spending', async () => {
        await seedMovements(db, [
            { account: 'main', category: 'Ahorro', bookingDate: '2026-11-05', amountCents: -30000 },
            { account: 'savings', category: 'Ahorro', bookingDate: '2026-11-05', amountCents: 30000 },
            { account: 'main', category: 'Compras', bookingDate: '2026-11-06', amountCents: -2000 },
        ]);

        const summary = await getMonthlySummary(db, '2026-11');

        expect(summary.incomeCents).toBe(0);
        expect(summary.expenseCents).toBe(2000);
        expect(summary.netCents).toBe(-2000);
        expect(summary.topCategories.map((c) => c.name)).toEqual(['Compras']);
    });

    it('orders Categories tied on amount by name', async () => {
        await seedMovements(db, [
            { account: 'main', category: 'Restaurantes', bookingDate: '2026-11-02', amountCents: -5000 },
            { account: 'main', category: 'Compras', bookingDate: '2026-11-03', amountCents: -5000 },
            { account: 'main', category: 'Ocio', bookingDate: '2026-11-04', amountCents: -5000 },
        ]);

        const summary = await getMonthlySummary(db, '2026-11');

        expect(summary.topCategories).toEqual([
            { name: 'Compras', cents: 5000 },
            { name: 'Ocio', cents: 5000 },
            { name: 'Restaurantes', cents: 5000 },
        ]);
    });

    it('returns only the top three Categories by spending', async () => {
        await seedMovements(db, [
            { account: 'main', category: 'Vivienda', bookingDate: '2026-11-01', amountCents: -94500 },
            { account: 'main', category: 'Transporte', bookingDate: '2026-11-02', amountCents: -4000 },
            { account: 'main', category: 'Compras', bookingDate: '2026-11-03', amountCents: -21994 },
            { account: 'main', category: 'Ocio', bookingDate: '2026-11-04', amountCents: -1200 },
            { account: 'main', category: 'Restaurantes', bookingDate: '2026-11-05', amountCents: -19330 },
        ]);

        const summary = await getMonthlySummary(db, '2026-11');

        expect(summary.topCategories).toEqual([
            { name: 'Vivienda', cents: 94500 },
            { name: 'Compras', cents: 21994 },
            { name: 'Restaurantes', cents: 19330 },
        ]);
        expect(summary.expenseCents).toBe(141024);
    });

    it('adds exact cents across two Accounts', async () => {
        await seedMovements(db, [
            { account: 'main', category: 'Nómina', bookingDate: '2026-11-28', amountCents: 258101 },
            { account: 'savings', category: 'Intereses', bookingDate: '2026-11-30', amountCents: 37 },
            { account: 'main', category: 'Compras', bookingDate: '2026-11-10', amountCents: -1999 },
            { account: 'savings', category: 'Compras', bookingDate: '2026-11-11', amountCents: -1 },
            { account: 'savings', category: 'Ocio', bookingDate: '2026-11-12', amountCents: -303 },
        ]);

        const summary = await getMonthlySummary(db, '2026-11');

        expect(summary).toEqual({
            month: '2026-11',
            incomeCents: 258138,
            expenseCents: 2303,
            netCents: 255835,
            topCategories: [
                { name: 'Compras', cents: 2000 },
                { name: 'Ocio', cents: 303 },
            ],
        });
        expect(Number.isInteger(summary.netCents)).toBe(true);
    });

    it('returns a negative net saving when spending exceeds income', async () => {
        await seedMovements(db, [
            { account: 'main', category: 'Nómina', bookingDate: '2026-11-28', amountCents: 1000 },
            { account: 'main', category: 'Vivienda', bookingDate: '2026-11-01', amountCents: -2550 },
        ]);

        const summary = await getMonthlySummary(db, '2026-11');

        expect(summary.netCents).toBe(-1550);
    });
});

// --- Comparison with the previous month ---

function summary(month: string, incomeCents: number, expenseCents: number): MonthlySummary {
    return { month, incomeCents, expenseCents, netCents: incomeCents - expenseCents, topCategories: [] };
}

describe('compareMonthlySummaries', () => {
    it('reports higher spending as a positive delta and percent', () => {
        const comparison = compareMonthlySummaries(summary('2026-10', 258112, 145707), summary('2026-11', 258138, 171629));
        expect(comparison?.expenseDeltaCents).toBe(25922);
        expect(comparison?.expensePercent).toBeCloseTo(17.7905, 3);
    });

    it('reports lower spending as a negative delta and percent', () => {
        const comparison = compareMonthlySummaries(summary('2026-10', 100000, 80000), summary('2026-11', 100000, 60000));
        expect(comparison?.expenseDeltaCents).toBe(-20000);
        expect(comparison?.expensePercent).toBe(-25);
    });

    it('reports lower income as a negative delta and percent', () => {
        const comparison = compareMonthlySummaries(summary('2026-10', 200000, 0), summary('2026-11', 150000, 0));
        expect(comparison?.incomeDeltaCents).toBe(-50000);
        expect(comparison?.incomePercent).toBe(-25);
    });

    it('reports higher income as a positive delta and percent', () => {
        const comparison = compareMonthlySummaries(summary('2026-10', 258112, 0), summary('2026-11', 258138, 0));
        expect(comparison?.incomeDeltaCents).toBe(26);
        expect(comparison?.incomePercent).toBeCloseTo(0.01007, 4);
    });

    it('reports no change as zero deltas and zero percent', () => {
        expect(compareMonthlySummaries(summary('2026-10', 1000, 500), summary('2026-11', 1000, 500))).toEqual({
            incomeDeltaCents: 0,
            expenseDeltaCents: 0,
            incomePercent: 0,
            expensePercent: 0,
        });
    });

    it('returns null when there is no previous month', () => {
        expect(compareMonthlySummaries(null, summary('2026-10', 258112, 145707))).toBeNull();
    });

    it('leaves expensePercent out when the previous month had no spending', () => {
        const comparison = compareMonthlySummaries(summary('2026-10', 1000, 0), summary('2026-11', 1000, 4500));
        expect(comparison?.expenseDeltaCents).toBe(4500);
        expect(comparison?.expensePercent).toBeUndefined();
        expect(comparison).not.toHaveProperty('expensePercent');
        expect(comparison?.incomePercent).toBe(0);
    });

    it('leaves incomePercent out when the previous month had no income', () => {
        const comparison = compareMonthlySummaries(summary('2026-10', 0, 2000), summary('2026-11', 7000, 2000));
        expect(comparison?.incomeDeltaCents).toBe(7000);
        expect(comparison?.incomePercent).toBeUndefined();
        expect(comparison).not.toHaveProperty('incomePercent');
        expect(comparison?.expensePercent).toBe(0);
    });
});

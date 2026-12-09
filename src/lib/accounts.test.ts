import { eq } from 'drizzle-orm';
import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDatabase } from '../../db/test-helpers';
import { accounts, cards, categories, savingsGoals, transactions } from '../../db/schema';
import type { Database } from './db';
import {
    getAccountById,
    getAllAccountIds,
    getAllAccounts,
    getAllCards,
    getAllTransactions,
    getReferenceDate,
    getSavingsGoalsByAccount,
    getTransactionsByAccount,
} from './accounts';

async function seedFixtures(db: Database): Promise<{ accountId: number }> {
    const [category] = await db
        .insert(categories)
        .values({ name: 'Ocio', description: 'cat' })
        .returning({ id: categories.id });
    const [account] = await db
        .insert(accounts)
        .values({ name: 'Nómina', iban: 'ES01', type: 'Corriente', currency: 'EUR', openingBalanceCents: 100000 })
        .returning({ id: accounts.id });
    await db.insert(accounts).values({
        name: 'Ahorro',
        iban: 'ES02',
        type: 'Ahorro',
        currency: 'EUR',
        openingBalanceCents: 5000,
    });
    await db.insert(transactions).values([
        { accountId: account.id, categoryId: category.id, bookingDate: '2026-10-01', description: 'A', amountCents: -2500 },
        { accountId: account.id, categoryId: category.id, bookingDate: '2026-11-01', description: 'B', amountCents: 10000 },
    ]);
    await db.insert(cards).values({
        accountId: account.id,
        label: 'Débito',
        network: 'Visa',
        last4: '1234',
        expiry: '2029-01',
        status: 'Activa',
    });
    return { accountId: account.id };
}

describe('accounts data layer', () => {
    let db: Database;
    let accountId: number;

    beforeEach(async () => {
        db = await createTestDatabase();
        ({ accountId } = await seedFixtures(db));
    });

    it('returns accounts ordered by name with balance = opening + transactions', async () => {
        const result = await getAllAccounts(db);
        expect(result.map((a) => a.name)).toEqual(['Ahorro', 'Nómina']);
        expect(result.find((a) => a.name === 'Nómina')?.balanceCents).toBe(107500);
        expect(result.find((a) => a.name === 'Ahorro')?.balanceCents).toBe(5000);
    });

    it('returns account ids ordered by name', async () => {
        const ids = await getAllAccountIds(db);
        expect(ids).toHaveLength(2);
        expect(ids[1]).toBe(accountId);
    });

    it('returns null for a missing account', async () => {
        expect(await getAccountById(db, 9999)).toBeNull();
    });

    it('returns transactions newest first with their category', async () => {
        const result = await getTransactionsByAccount(db, accountId);
        expect(result.map((t) => t.description)).toEqual(['B', 'A']);
        expect(result[0].category?.name).toBe('Ocio');
    });

    it('returns all transactions newest first with their account name', async () => {
        const result = await getAllTransactions(db);
        expect(result.map((t) => t.description)).toEqual(['B', 'A']);
        expect(result[0].accountName).toBe('Nómina');
        expect(result[0].amountCents).toBe(10000);
    });

    it('returns cards with their account name', async () => {
        const result = await getAllCards(db);
        expect(result).toHaveLength(1);
        expect(result[0].accountName).toBe('Nómina');
    });

    it('returns the latest booking date across all accounts as the reference date', async () => {
        const [savings] = await db.select({ id: accounts.id }).from(accounts).where(eq(accounts.name, 'Ahorro'));
        const [category] = await db.select({ id: categories.id }).from(categories);
        await db.insert(transactions).values({
            accountId: savings.id,
            categoryId: category.id,
            bookingDate: '2026-11-30',
            description: 'Intereses',
            amountCents: 625,
        });
        expect(await getReferenceDate(db)).toBe('2026-11-30');
    });

    it('returns a null reference date when there are no transactions', async () => {
        const empty = await createTestDatabase();
        expect(await getReferenceDate(empty)).toBeNull();
    });

    it('returns empty results on an empty database', async () => {
        const empty = await createTestDatabase();
        expect(await getAllAccounts(empty)).toEqual([]);
        expect(await getAllCards(empty)).toEqual([]);
        expect(await getAllTransactions(empty)).toEqual([]);
    });
});

describe('getSavingsGoalsByAccount', () => {
    let db: Database;
    let savingsId: number;
    let checkingId: number;
    let categoryId: number;

    beforeEach(async () => {
        db = await createTestDatabase();
        const [category] = await db
            .insert(categories)
            .values({ name: 'Ahorro' })
            .returning({ id: categories.id });
        categoryId = category.id;
        const [savings, checking] = await db
            .insert(accounts)
            .values([
                { name: 'Cuenta Ahorro', iban: 'ES10', type: 'Ahorro', currency: 'EUR', openingBalanceCents: 850000 },
                { name: 'Cuenta Nómina', iban: 'ES20', type: 'Corriente', currency: 'EUR', openingBalanceCents: 100000 },
            ])
            .returning({ id: accounts.id });
        savingsId = savings.id;
        checkingId = checking.id;
    });

    async function insertGoal(accountId: number, name: string, openingCents: number): Promise<number> {
        const [goal] = await db
            .insert(savingsGoals)
            .values({ accountId, name, targetCents: 300000, openingCents, startDate: '2026-06-01', deadline: null })
            .returning({ id: savingsGoals.id });
        return goal.id;
    }

    it('sums the opening amount and the credits tagged with the goal', async () => {
        const japanId = await insertGoal(savingsId, 'Viaje a Japón', 60000);
        await db.insert(transactions).values([
            { accountId: savingsId, categoryId, bookingDate: '2026-10-26', description: 'T', amountCents: 30000, savingsGoalId: japanId },
            { accountId: savingsId, categoryId, bookingDate: '2026-11-26', description: 'T', amountCents: 30000, savingsGoalId: japanId },
        ]);

        const result = await getSavingsGoalsByAccount(db, savingsId);

        expect(result).toEqual([
            {
                id: japanId,
                accountId: savingsId,
                name: 'Viaje a Japón',
                targetCents: 300000,
                savedCents: 120000,
                startDate: '2026-06-01',
                deadline: null,
            },
        ]);
    });

    it('ignores credits tagged with another goal of the account', async () => {
        const japanId = await insertGoal(savingsId, 'Viaje a Japón', 60000);
        const bikeId = await insertGoal(savingsId, 'Bicicleta nueva', 50000);
        await db.insert(transactions).values([
            { accountId: savingsId, categoryId, bookingDate: '2026-10-26', description: 'Japón', amountCents: 30000, savingsGoalId: japanId },
        ]);

        const result = await getSavingsGoalsByAccount(db, savingsId);

        expect(result.map((goal) => [goal.id, goal.savedCents])).toEqual([
            [bikeId, 50000],
            [japanId, 90000],
        ]);
    });

    it('ignores untagged credits', async () => {
        await insertGoal(savingsId, 'Viaje a Japón', 60000);
        await db.insert(transactions).values([
            { accountId: savingsId, categoryId, bookingDate: '2026-10-31', description: 'Intereses', amountCents: 1250 },
        ]);

        const [japan] = await getSavingsGoalsByAccount(db, savingsId);

        expect(japan.savedCents).toBe(60000);
    });

    it('ignores debits tagged with the goal', async () => {
        const japanId = await insertGoal(savingsId, 'Viaje a Japón', 60000);
        await db.insert(transactions).values([
            { accountId: savingsId, categoryId, bookingDate: '2026-11-01', description: 'Cargo', amountCents: -5000, savingsGoalId: japanId },
        ]);

        const [japan] = await getSavingsGoalsByAccount(db, savingsId);

        expect(japan.savedCents).toBe(60000);
    });

    it('ignores credits in another account, even when tagged with the goal', async () => {
        const japanId = await insertGoal(savingsId, 'Viaje a Japón', 60000);
        await db.insert(transactions).values([
            { accountId: checkingId, categoryId, bookingDate: '2026-10-26', description: 'Otra cuenta', amountCents: 99900, savingsGoalId: japanId },
        ]);

        const [japan] = await getSavingsGoalsByAccount(db, savingsId);

        expect(japan.savedCents).toBe(60000);
    });

    it('orders goals by name, the same on every call', async () => {
        const zetaId = await insertGoal(savingsId, 'Zeta', 0);
        const alphaId = await insertGoal(savingsId, 'Alfa', 0);
        const midId = await insertGoal(savingsId, 'Media', 0);

        const first = await getSavingsGoalsByAccount(db, savingsId);
        const second = await getSavingsGoalsByAccount(db, savingsId);

        expect(first.map((goal) => goal.id)).toEqual([alphaId, midId, zetaId]);
        expect(second).toEqual(first);
    });

    it('returns an empty list for an account with no goals', async () => {
        await insertGoal(savingsId, 'Viaje a Japón', 60000);
        expect(await getSavingsGoalsByAccount(db, checkingId)).toEqual([]);
    });
});

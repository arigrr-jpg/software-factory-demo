import { describe, it, expect, beforeEach } from 'vitest';
import { eq } from 'drizzle-orm';
import { createTestDatabase } from '../../db/test-helpers';
import { accounts, cards, categories, savingsGoals, transactions } from '../../db/schema';
import type { Database } from './db';
import {
    getAccountById,
    getAllAccountIds,
    getAllAccounts,
    getAllCards,
    getAllTransactions,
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

    describe('savings goal on transactions', () => {
        let savingsAccountId: number;
        let goalId: number;

        beforeEach(async () => {
            const [savingsAccount] = await db.select({ id: accounts.id }).from(accounts).where(eq(accounts.iban, 'ES02'));
            savingsAccountId = savingsAccount.id;
            const [category] = await db.select({ id: categories.id }).from(categories);
            const [goal] = await db
                .insert(savingsGoals)
                .values({
                    accountId: savingsAccountId,
                    name: 'Viaje a Japón',
                    targetCents: 300000,
                    openingCents: 60000,
                    startDate: '2026-06-01',
                    deadline: '2027-06-30',
                })
                .returning({ id: savingsGoals.id });
            goalId = goal.id;
            await db.insert(transactions).values([
                { accountId: savingsAccountId, categoryId: category.id, bookingDate: '2026-11-26', description: 'Traspaso', amountCents: 30000, savingsGoalId: goalId },
                { accountId: savingsAccountId, categoryId: category.id, bookingDate: '2026-11-30', description: 'Intereses', amountCents: 625 },
            ]);
        });

        it('returns { id, name } for a tagged credit and null for an untagged one by account', async () => {
            const result = await getTransactionsByAccount(db, savingsAccountId);
            expect(result.map((t) => [t.description, t.savingsGoal])).toEqual([
                ['Intereses', null],
                ['Traspaso', { id: goalId, name: 'Viaje a Japón' }],
            ]);
        });

        it('returns { id, name } for a tagged credit and null for untagged ones across accounts', async () => {
            const result = await getAllTransactions(db);
            expect(result.find((t) => t.description === 'Traspaso')?.savingsGoal).toEqual({ id: goalId, name: 'Viaje a Japón' });
            expect(result.filter((t) => t.description !== 'Traspaso').every((t) => t.savingsGoal === null)).toBe(true);
        });
    });

    it('returns cards with their account name', async () => {
        const result = await getAllCards(db);
        expect(result).toHaveLength(1);
        expect(result[0].accountName).toBe('Nómina');
    });

    it('returns empty results on an empty database', async () => {
        const empty = await createTestDatabase();
        expect(await getAllAccounts(empty)).toEqual([]);
        expect(await getAllCards(empty)).toEqual([]);
        expect(await getAllTransactions(empty)).toEqual([]);
    });
});

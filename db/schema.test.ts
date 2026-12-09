import { beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { createTestDatabase } from './test-helpers';
import { accounts, categories, savingsGoals, transactions } from './schema';
import type { Database } from '../src/lib/db';

async function insertAccount(db: Database, iban: string): Promise<number> {
    const [row] = await db
        .insert(accounts)
        .values({ name: `Ahorro ${iban}`, iban, type: 'Ahorro', currency: 'EUR', openingBalanceCents: 0 })
        .returning({ id: accounts.id });
    return row.id;
}

describe('savings_goals schema', () => {
    let db: Database;
    let accountId: number;

    beforeEach(async () => {
        db = await createTestDatabase();
        accountId = await insertAccount(db, 'ES01');
    });

    it('stores a goal with an optional deadline', async () => {
        await db.insert(savingsGoals).values({
            accountId,
            name: 'Fondo de emergencia',
            targetCents: 600000,
            openingCents: 600000,
            startDate: '2025-01-01',
        });
        const [goal] = await db.select().from(savingsGoals);
        expect(goal.deadline).toBeNull();
        expect(goal.targetCents).toBe(600000);
    });

    it('rejects a duplicate goal name within the same account', async () => {
        const goal = { accountId, name: 'Viaje', targetCents: 1000, openingCents: 0, startDate: '2026-01-01' };
        await db.insert(savingsGoals).values(goal);
        await expect(db.insert(savingsGoals).values(goal)).rejects.toThrow();
    });

    it('allows the same goal name in another account', async () => {
        const otherAccountId = await insertAccount(db, 'ES02');
        const goal = { name: 'Viaje', targetCents: 1000, openingCents: 0, startDate: '2026-01-01' };
        await db.insert(savingsGoals).values({ ...goal, accountId });
        await db.insert(savingsGoals).values({ ...goal, accountId: otherAccountId });
        expect(await db.select().from(savingsGoals)).toHaveLength(2);
    });

    it('links a transaction to a goal, or to none', async () => {
        const [category] = await db
            .insert(categories)
            .values({ name: 'Ahorro' })
            .returning({ id: categories.id });
        const [goal] = await db
            .insert(savingsGoals)
            .values({ accountId, name: 'Viaje', targetCents: 1000, openingCents: 0, startDate: '2026-01-01' })
            .returning({ id: savingsGoals.id });
        const base = { accountId, categoryId: category.id, bookingDate: '2026-11-26', amountCents: 30000 };
        await db.insert(transactions).values([
            { ...base, description: 'Con hucha', savingsGoalId: goal.id },
            { ...base, description: 'Sin hucha' },
        ]);
        const [tagged] = await db.select().from(transactions).where(eq(transactions.description, 'Con hucha'));
        const [untagged] = await db.select().from(transactions).where(eq(transactions.description, 'Sin hucha'));
        expect(tagged.savingsGoalId).toBe(goal.id);
        expect(untagged.savingsGoalId).toBeNull();
    });
});

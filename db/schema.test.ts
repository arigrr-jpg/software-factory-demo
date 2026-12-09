import { beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { createTestDatabase } from './test-helpers';
import { accounts, categories, savingsGoals, transactions } from './schema';
import type { Database } from '../src/lib/db';

type SavingsGoalInsert = typeof savingsGoals.$inferInsert;

async function insertAccount(db: Database, iban: string): Promise<number> {
    const [row] = await db
        .insert(accounts)
        .values({ name: `Ahorro ${iban}`, iban, type: 'Ahorro', currency: 'EUR', openingBalanceCents: 0 })
        .returning({ id: accounts.id });
    return row.id;
}

function savingsGoal(accountId: number, overrides: Partial<SavingsGoalInsert> = {}): SavingsGoalInsert {
    return { accountId, name: 'Viaje', targetCents: 1000, openingCents: 0, startDate: '2026-01-01', ...overrides };
}

describe('savings_goals schema', () => {
    let db: Database;
    let accountId: number;

    beforeEach(async () => {
        db = await createTestDatabase();
        accountId = await insertAccount(db, 'ES01');
    });

    it('stores a savings goal without a deadline', async () => {
        await db.insert(savingsGoals).values(savingsGoal(accountId, { name: 'Fondo de emergencia', targetCents: 600000 }));
        const [stored] = await db.select().from(savingsGoals);
        expect(stored.deadline).toBeNull();
        expect(stored.targetCents).toBe(600000);
    });

    it('rejects a duplicate savings goal name within the same account', async () => {
        await db.insert(savingsGoals).values(savingsGoal(accountId));
        await expect(db.insert(savingsGoals).values(savingsGoal(accountId))).rejects.toMatchObject({
            cause: { message: expect.stringMatching(/UNIQUE constraint failed/) },
        });
    });

    it('allows the same savings goal name in another account', async () => {
        const otherAccountId = await insertAccount(db, 'ES02');
        await db.insert(savingsGoals).values([savingsGoal(accountId), savingsGoal(otherAccountId)]);
        expect(await db.select().from(savingsGoals)).toHaveLength(2);
    });

    describe('transactions.savings_goal_id', () => {
        let categoryId: number;

        beforeEach(async () => {
            const [category] = await db.insert(categories).values({ name: 'Ahorro' }).returning({ id: categories.id });
            categoryId = category.id;
        });

        function credit(description: string, savingsGoalId?: number): typeof transactions.$inferInsert {
            return { accountId, categoryId, bookingDate: '2026-11-26', amountCents: 30000, description, savingsGoalId };
        }

        it('links a transaction to a savings goal', async () => {
            const [japan] = await db.insert(savingsGoals).values(savingsGoal(accountId)).returning({ id: savingsGoals.id });
            await db.insert(transactions).values(credit('Con hucha', japan.id));
            const [tagged] = await db.select().from(transactions).where(eq(transactions.description, 'Con hucha'));
            expect(tagged.savingsGoalId).toBe(japan.id);
        });

        it('leaves a transaction without a savings goal by default', async () => {
            await db.insert(transactions).values(credit('Sin hucha'));
            const [untagged] = await db.select().from(transactions).where(eq(transactions.description, 'Sin hucha'));
            expect(untagged.savingsGoalId).toBeNull();
        });
    });
});

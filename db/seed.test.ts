import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { asc, eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestDatabase } from './test-helpers';
import { accounts, savingsGoals, transactions } from './schema';
import { seedDatabase } from './seed';
import type { Database } from '../src/lib/db';

const here = dirname(fileURLToPath(import.meta.url));
const SAVINGS_IBAN = 'ES0001820000000000000002';

async function savingsAccountId(db: Database): Promise<number> {
    const [row] = await db.select().from(accounts).where(eq(accounts.iban, SAVINGS_IBAN));
    return row.id;
}

describe('seedDatabase', () => {
    let db: Database;

    beforeEach(async () => {
        db = await createTestDatabase();
    });

    it('seeds the three demo savings goals on Cuenta Ahorro', async () => {
        await seedDatabase(db);
        const accountId = await savingsAccountId(db);

        const seeded = await db.select().from(savingsGoals).orderBy(asc(savingsGoals.id));
        expect(seeded).toHaveLength(3);
        expect(seeded.map(({ id: _id, ...savingsGoal }) => savingsGoal)).toEqual([
            {
                accountId,
                name: 'Viaje a Japón',
                targetCents: 300000,
                openingCents: 60000,
                startDate: '2026-06-01',
                deadline: '2027-06-30',
            },
            {
                accountId,
                name: 'Bicicleta nueva',
                targetCents: 90000,
                openingCents: 50000,
                startDate: '2026-09-01',
                deadline: '2027-03-01',
            },
            {
                accountId,
                name: 'Fondo de emergencia',
                targetCents: 600000,
                openingCents: 600000,
                startDate: '2025-01-01',
                deadline: null,
            },
        ]);
    });

    it('tags only the two savings credits with Viaje a Japón', async () => {
        await seedDatabase(db);
        const [japan] = await db.select().from(savingsGoals).where(eq(savingsGoals.name, 'Viaje a Japón'));

        const tagged = await db
            .select()
            .from(transactions)
            .where(eq(transactions.savingsGoalId, japan.id))
            .orderBy(asc(transactions.bookingDate));
        expect(tagged.map((tx) => [tx.accountId, tx.bookingDate, tx.description, tx.amountCents])).toEqual([
            [japan.accountId, '2026-10-26', 'Traspaso desde nómina', 30000],
            [japan.accountId, '2026-11-26', 'Traspaso desde nómina', 30000],
        ]);

        const all = await db.select().from(transactions);
        expect(all.filter((tx) => tx.savingsGoalId !== null)).toHaveLength(2);
    });

    it('keeps Cuenta Ahorro at 9.112,50 €', async () => {
        await seedDatabase(db);
        const accountId = await savingsAccountId(db);
        const [account] = await db.select().from(accounts).where(eq(accounts.id, accountId));
        const rows = await db.select().from(transactions).where(eq(transactions.accountId, accountId));

        const balance = account.openingBalanceCents + rows.reduce((sum, tx) => sum + tx.amountCents, 0);
        expect(balance).toBe(911250);
    });

    it('is idempotent', async () => {
        await seedDatabase(db);
        await seedDatabase(db);

        expect(await db.select().from(savingsGoals)).toHaveLength(3);
        const tagged = (await db.select().from(transactions)).filter((tx) => tx.savingsGoalId !== null);
        expect(tagged).toHaveLength(2);
    });

    it('tags the savings credits of a database seeded before savings goals', async () => {
        await seedDatabase(db);
        await db.update(transactions).set({ savingsGoalId: null });

        await seedDatabase(db);

        const tagged = (await db.select().from(transactions)).filter((tx) => tx.savingsGoalId !== null);
        expect(tagged.map((tx) => tx.bookingDate).sort()).toEqual(['2026-10-26', '2026-11-26']);
    });

    describe('with an invalid savings goal CSV', () => {
        let dir: string;

        beforeEach(() => {
            dir = mkdtempSync(join(tmpdir(), 'bkt-seed-'));
            for (const file of ['accounts.csv', 'transactions.csv', 'cards.csv']) {
                writeFileSync(join(dir, file), readFileSync(join(here, file), 'utf-8'));
            }
        });

        afterEach(() => {
            rmSync(dir, { recursive: true, force: true });
        });

        it.each([
            ['a target of 0', `${SAVINGS_IBAN},Viaje a Japón,0.00,0.00,2026-06-01,2027-06-30`, 'target must be greater than 0'],
            ['an unknown account', 'ES9999999999999999999999,Viaje a Japón,3000.00,600.00,2026-06-01,2027-06-30', 'does not exist'],
        ])('fails before inserting anything on %s', async (_case, row, message) => {
            writeFileSync(join(dir, 'savings_goals.csv'), `account_iban,name,target,opening,start_date,deadline\n${row}\n`);

            await expect(seedDatabase(db, dir)).rejects.toThrow(message);
            expect(await db.select().from(accounts)).toHaveLength(0);
            expect(await db.select().from(transactions)).toHaveLength(0);
        });
    });
});

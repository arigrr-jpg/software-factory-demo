import { describe, it, expect } from 'vitest';
import { createTestDatabase } from './test-helpers';
import { accounts, cards, categories, transactions } from './schema';
import { seedDatabase } from './seed';

describe('seedDatabase', () => {
    it('is idempotent: seeding twice adds no rows the first run already created', async () => {
        const db = await createTestDatabase();
        await seedDatabase(db);
        const count = async (): Promise<number[]> =>
            Promise.all([accounts, categories, transactions, cards].map(async (t) => (await db.select().from(t)).length));
        const first = await count();

        await seedDatabase(db);

        expect(first.every((n) => n > 0)).toBe(true);
        expect(await count()).toEqual(first);
    });
});

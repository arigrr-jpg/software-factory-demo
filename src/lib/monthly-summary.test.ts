import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDatabase } from '../../db/test-helpers';
import { accounts, categories, transactions } from '../../db/schema';
import type { Database } from './db';
import { formatMonth, getSummaryMonths } from './monthly-summary';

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

describe('getSummaryMonths', () => {
    let db: Database;

    beforeEach(async () => {
        db = await createTestDatabase();
    });

    async function seedTransactions(bookingDates: { account: 'Nómina' | 'Ahorro'; date: string }[]): Promise<void> {
        const [category] = await db
            .insert(categories)
            .values({ name: 'Ocio', description: 'cat' })
            .returning({ id: categories.id });
        const inserted = await db
            .insert(accounts)
            .values([
                { name: 'Nómina', iban: 'ES01', type: 'Corriente', currency: 'EUR', openingBalanceCents: 0 },
                { name: 'Ahorro', iban: 'ES02', type: 'Ahorro', currency: 'EUR', openingBalanceCents: 0 },
            ])
            .returning({ id: accounts.id, name: accounts.name });
        const accountIds = new Map(inserted.map((row) => [row.name, row.id]));
        await db.insert(transactions).values(
            bookingDates.map(({ account, date }, index) => ({
                accountId: accountIds.get(account) ?? 0,
                categoryId: category.id,
                bookingDate: date,
                description: `T${index}`,
                amountCents: -100,
            })),
        );
    }

    it('returns no months on an empty database', async () => {
        expect(await getSummaryMonths(db)).toEqual([]);
    });

    it('returns each month once, oldest first, across every account', async () => {
        await seedTransactions([
            { account: 'Nómina', date: '2026-11-15' },
            { account: 'Ahorro', date: '2026-09-02' },
            { account: 'Nómina', date: '2026-10-01' },
            { account: 'Ahorro', date: '2026-11-30' },
            { account: 'Ahorro', date: '2026-10-31' },
            { account: 'Nómina', date: '2026-09-20' },
        ]);
        expect(await getSummaryMonths(db)).toEqual(['2026-09', '2026-10', '2026-11']);
    });

    it('leaves out a month without transactions', async () => {
        await seedTransactions([
            { account: 'Nómina', date: '2027-01-10' },
            { account: 'Ahorro', date: '2026-11-05' },
        ]);
        expect(await getSummaryMonths(db)).toEqual(['2026-11', '2027-01']);
    });
});

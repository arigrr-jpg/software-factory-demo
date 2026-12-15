import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { and, eq } from 'drizzle-orm';
import { createDatabase, type Database } from '../src/lib/db';
import { accounts, cards, categories, holdings, transactions } from './schema';
import {
    categoryDescription,
    parseAccountsCsv,
    parseCardsCsv,
    parseHoldingsCsv,
    parseTransactionsCsv,
    uniqueCategories,
} from './transforms';

const here = dirname(fileURLToPath(import.meta.url));

function readCsv(dir: string, file: string): string {
    return readFileSync(join(dir, file), 'utf-8');
}

/** Seed the database from the CSV files in `dir`. Idempotent: skips rows that already exist. */
export async function seedDatabase(db: Database, dir: string = here): Promise<void> {
    const accountRows = parseAccountsCsv(readCsv(dir, 'accounts.csv'));
    const transactionRows = parseTransactionsCsv(readCsv(dir, 'transactions.csv'));
    const cardRows = parseCardsCsv(readCsv(dir, 'cards.csv'));
    const holdingRows = parseHoldingsCsv(readCsv(dir, 'holdings.csv'));

    const accountIds = new Map<string, number>();
    for (const row of accountRows) {
        const existing = await db.select().from(accounts).where(eq(accounts.iban, row.iban)).limit(1);
        if (existing.length > 0) {
            accountIds.set(row.iban, existing[0].id);
            continue;
        }
        const [created] = await db
            .insert(accounts)
            .values({
                name: row.name,
                iban: row.iban,
                type: row.type,
                currency: row.currency,
                openingBalanceCents: row.openingBalanceCents,
            })
            .returning({ id: accounts.id });
        accountIds.set(row.iban, created.id);
    }

    const categoryIds = new Map<string, number>();
    for (const name of uniqueCategories(transactionRows)) {
        const existing = await db.select().from(categories).where(eq(categories.name, name)).limit(1);
        if (existing.length > 0) {
            categoryIds.set(name, existing[0].id);
            continue;
        }
        const [created] = await db
            .insert(categories)
            .values({ name, description: categoryDescription(name) })
            .returning({ id: categories.id });
        categoryIds.set(name, created.id);
    }

    for (const row of transactionRows) {
        const accountId = accountIds.get(row.accountIban)!;
        const existing = await db
            .select()
            .from(transactions)
            .where(
                and(
                    eq(transactions.accountId, accountId),
                    eq(transactions.bookingDate, row.date),
                    eq(transactions.description, row.description),
                    eq(transactions.amountCents, row.amountCents),
                ),
            )
            .limit(1);
        if (existing.length > 0) {
            continue;
        }
        await db.insert(transactions).values({
            accountId,
            categoryId: categoryIds.get(row.category)!,
            bookingDate: row.date,
            description: row.description,
            amountCents: row.amountCents,
        });
    }

    for (const row of cardRows) {
        const accountId = accountIds.get(row.accountIban)!;
        const existing = await db
            .select()
            .from(cards)
            .where(and(eq(cards.accountId, accountId), eq(cards.last4, row.last4)))
            .limit(1);
        if (existing.length > 0) {
            continue;
        }
        await db.insert(cards).values({
            accountId,
            label: row.label,
            network: row.network,
            last4: row.last4,
            expiry: row.expiry,
            status: row.status,
        });
    }

    for (const row of holdingRows) {
        const existing = await db.select().from(holdings).where(eq(holdings.symbol, row.symbol)).limit(1);
        if (existing.length > 0) {
            continue;
        }
        await db.insert(holdings).values(row);
    }
}

// Allow running directly: `tsx db/seed.ts`
if (import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    const db = createDatabase();
    seedDatabase(db)
        .then(() => {
            console.log('Database seeded.');
            process.exit(0);
        })
        .catch((error) => {
            console.error('Seeding failed:', error);
            process.exit(1);
        });
}

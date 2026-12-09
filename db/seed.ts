import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { and, eq } from 'drizzle-orm';
import { createDatabase, type Database } from '../src/lib/db';
import { accounts, cards, categories, savingsGoals, transactions } from './schema';
import {
    categoryDescription,
    parseAccountsCsv,
    parseCardsCsv,
    parseSavingsGoalsCsv,
    parseTransactionsCsv,
    savingsGoalKey,
    uniqueCategories,
    validateSavingsGoalAccounts,
    validateSavingsGoals,
    validateTransactionSavingsGoals,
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
    const savingsGoalRows = parseSavingsGoalsCsv(readCsv(dir, 'savings_goals.csv'));

    // Validate everything before the first insert so a bad row never leaves a half-seeded database.
    validateSavingsGoals(savingsGoalRows);
    validateSavingsGoalAccounts(savingsGoalRows, accountRows);
    validateTransactionSavingsGoals(transactionRows, savingsGoalRows);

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

    const savingsGoalIds = new Map<string, number>();
    for (const row of savingsGoalRows) {
        const accountId = accountIds.get(row.accountIban)!;
        const existing = await db
            .select()
            .from(savingsGoals)
            .where(and(eq(savingsGoals.accountId, accountId), eq(savingsGoals.name, row.name)))
            .limit(1);
        if (existing.length > 0) {
            savingsGoalIds.set(savingsGoalKey(row.accountIban, row.name), existing[0].id);
            continue;
        }
        const [created] = await db
            .insert(savingsGoals)
            .values({
                accountId,
                name: row.name,
                targetCents: row.targetCents,
                openingCents: row.openingCents,
                startDate: row.startDate,
                deadline: row.deadline,
            })
            .returning({ id: savingsGoals.id });
        savingsGoalIds.set(savingsGoalKey(row.accountIban, row.name), created.id);
    }

    for (const row of transactionRows) {
        const accountId = accountIds.get(row.accountIban)!;
        const savingsGoalId =
            row.savingsGoal === null
                ? null
                : savingsGoalIds.get(savingsGoalKey(row.accountIban, row.savingsGoal))!;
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
            // Databases seeded before savings goals get the column untagged; backfill the CSV's tag.
            if (savingsGoalId !== null && existing[0].savingsGoalId === null) {
                await db.update(transactions).set({ savingsGoalId }).where(eq(transactions.id, existing[0].id));
            }
            continue;
        }
        await db.insert(transactions).values({
            accountId,
            categoryId: categoryIds.get(row.category)!,
            bookingDate: row.date,
            description: row.description,
            amountCents: row.amountCents,
            savingsGoalId,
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

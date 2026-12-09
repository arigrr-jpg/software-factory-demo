import { asc, desc, eq, sql } from 'drizzle-orm';
import type { Database } from './db';
import { accounts, cards, categories, savingsGoals, transactions } from '../../db/schema';
import type { Account, BankCard, Transaction } from '../types/bank';

/** A transaction together with the name of the account it belongs to. */
export type TransactionWithAccount = Transaction & { accountName: string };

/** Sum of transaction amounts per account id, in cents. */
async function getTransactionTotals(db: Database): Promise<Map<number, number>> {
    const rows = await db
        .select({
            accountId: transactions.accountId,
            total: sql<number>`coalesce(sum(${transactions.amountCents}), 0)`,
        })
        .from(transactions)
        .groupBy(transactions.accountId);
    return new Map(rows.map((row) => [row.accountId, Number(row.total)]));
}

/** The savings goal a joined transaction row points at, or null when untagged. */
function toSavingsGoal(id: number | null, name: string | null): Transaction['savingsGoal'] {
    return id !== null && name !== null ? { id, name } : null;
}

/** All accounts with their current balance, ordered by name. */
export async function getAllAccounts(db: Database): Promise<Account[]> {
    const [rows, totals] = await Promise.all([
        db.select().from(accounts).orderBy(asc(accounts.name)),
        getTransactionTotals(db),
    ]);
    return rows.map((row) => ({
        id: row.id,
        name: row.name,
        iban: row.iban,
        type: row.type,
        currency: row.currency,
        balanceCents: row.openingBalanceCents + (totals.get(row.id) ?? 0),
    }));
}

/** All account ids ordered by name. */
export async function getAllAccountIds(db: Database): Promise<number[]> {
    const rows = await db.select({ id: accounts.id }).from(accounts).orderBy(asc(accounts.name));
    return rows.map((row) => row.id);
}

/** A single account by id, or null when it does not exist. */
export async function getAccountById(db: Database, id: number): Promise<Account | null> {
    const all = await getAllAccounts(db);
    return all.find((account) => account.id === id) ?? null;
}

/** Transactions of an account, newest first. */
export async function getTransactionsByAccount(db: Database, accountId: number): Promise<Transaction[]> {
    const rows = await db
        .select({
            id: transactions.id,
            accountId: transactions.accountId,
            bookingDate: transactions.bookingDate,
            description: transactions.description,
            amountCents: transactions.amountCents,
            categoryId: categories.id,
            categoryName: categories.name,
            savingsGoalId: savingsGoals.id,
            savingsGoalName: savingsGoals.name,
        })
        .from(transactions)
        .leftJoin(categories, eq(transactions.categoryId, categories.id))
        .leftJoin(savingsGoals, eq(transactions.savingsGoalId, savingsGoals.id))
        .where(eq(transactions.accountId, accountId))
        .orderBy(desc(transactions.bookingDate), desc(transactions.id));
    return rows.map((row) => ({
        id: row.id,
        accountId: row.accountId,
        bookingDate: row.bookingDate,
        description: row.description,
        amountCents: row.amountCents,
        category:
            row.categoryId !== null && row.categoryName !== null
                ? { id: row.categoryId, name: row.categoryName }
                : null,
        savingsGoal: toSavingsGoal(row.savingsGoalId, row.savingsGoalName),
    }));
}

/** All cards with the name of their linked account, ordered by label. */
export async function getAllCards(db: Database): Promise<BankCard[]> {
    const rows = await db
        .select({
            id: cards.id,
            accountId: cards.accountId,
            accountName: accounts.name,
            label: cards.label,
            network: cards.network,
            last4: cards.last4,
            expiry: cards.expiry,
            status: cards.status,
        })
        .from(cards)
        .innerJoin(accounts, eq(cards.accountId, accounts.id))
        .orderBy(asc(cards.label));
    return rows;
}

/** Transactions of every account, newest first, each with its account name. */
export async function getAllTransactions(db: Database): Promise<TransactionWithAccount[]> {
    const rows = await db
        .select({
            id: transactions.id,
            accountId: transactions.accountId,
            accountName: accounts.name,
            bookingDate: transactions.bookingDate,
            description: transactions.description,
            amountCents: transactions.amountCents,
            categoryId: categories.id,
            categoryName: categories.name,
            savingsGoalId: savingsGoals.id,
            savingsGoalName: savingsGoals.name,
        })
        .from(transactions)
        .innerJoin(accounts, eq(transactions.accountId, accounts.id))
        .leftJoin(categories, eq(transactions.categoryId, categories.id))
        .leftJoin(savingsGoals, eq(transactions.savingsGoalId, savingsGoals.id))
        .orderBy(desc(transactions.bookingDate), desc(transactions.id));
    return rows.map((row) => ({
        id: row.id,
        accountId: row.accountId,
        accountName: row.accountName,
        bookingDate: row.bookingDate,
        description: row.description,
        amountCents: row.amountCents,
        category:
            row.categoryId !== null && row.categoryName !== null
                ? { id: row.categoryId, name: row.categoryName }
                : null,
        savingsGoal: toSavingsGoal(row.savingsGoalId, row.savingsGoalName),
    }));
}

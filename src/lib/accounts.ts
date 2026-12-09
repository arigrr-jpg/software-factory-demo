import { and, asc, desc, eq, gt, sql } from 'drizzle-orm';
import type { Database } from './db';
import { accounts, cards, categories, savingsGoals, transactions } from '../../db/schema';
import type { Account, BankCard, SavingsGoal, Transaction } from '../types/bank';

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
        })
        .from(transactions)
        .leftJoin(categories, eq(transactions.categoryId, categories.id))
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
    }));
}

/**
 * The reference date for date-dependent figures: the latest transaction booking date
 * (ISO `YYYY-MM-DD`), or null when there are no transactions. Never the system clock,
 * so static builds stay reproducible.
 */
export async function getReferenceDate(db: Database): Promise<string | null> {
    const [row] = await db
        .select({ latest: sql<string | null>`max(${transactions.bookingDate})` })
        .from(transactions);
    return row?.latest ?? null;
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
        })
        .from(transactions)
        .innerJoin(accounts, eq(transactions.accountId, accounts.id))
        .leftJoin(categories, eq(transactions.categoryId, categories.id))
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
    }));
}

/** Savings goals of an account, ordered by name then id, with saved = opening + tagged credits. */
export async function getSavingsGoalsByAccount(db: Database, accountId: number): Promise<SavingsGoal[]> {
    const rows = await db
        .select({
            id: savingsGoals.id,
            accountId: savingsGoals.accountId,
            name: savingsGoals.name,
            targetCents: savingsGoals.targetCents,
            openingCents: savingsGoals.openingCents,
            startDate: savingsGoals.startDate,
            deadline: savingsGoals.deadline,
            taggedCents: sql<number>`coalesce(sum(${transactions.amountCents}), 0)`,
        })
        .from(savingsGoals)
        .leftJoin(
            transactions,
            and(
                eq(transactions.savingsGoalId, savingsGoals.id),
                eq(transactions.accountId, savingsGoals.accountId),
                gt(transactions.amountCents, 0),
            ),
        )
        .where(eq(savingsGoals.accountId, accountId))
        .groupBy(savingsGoals.id)
        .orderBy(asc(savingsGoals.name), asc(savingsGoals.id));
    return rows.map(({ openingCents, taggedCents, ...goal }) => ({
        ...goal,
        savedCents: openingCents + Number(taggedCents),
    }));
}

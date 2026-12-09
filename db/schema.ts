import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';
import type { Cents } from '../src/types/bank';

export const accounts = sqliteTable('accounts', {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    iban: text('iban').notNull().unique(),
    type: text('type').notNull(),
    currency: text('currency').notNull(),
    openingBalanceCents: integer('opening_balance_cents').$type<Cents>().notNull(),
});

export const categories = sqliteTable('categories', {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull().unique(),
    description: text('description'),
});

export const transactions = sqliteTable('transactions', {
    id: integer('id').primaryKey({ autoIncrement: true }),
    accountId: integer('account_id')
        .notNull()
        .references(() => accounts.id),
    categoryId: integer('category_id')
        .notNull()
        .references(() => categories.id),
    bookingDate: text('booking_date').notNull(),
    description: text('description').notNull(),
    amountCents: integer('amount_cents').$type<Cents>().notNull(),
});

export const cards = sqliteTable('cards', {
    id: integer('id').primaryKey({ autoIncrement: true }),
    accountId: integer('account_id')
        .notNull()
        .references(() => accounts.id),
    label: text('label').notNull(),
    network: text('network').notNull(),
    last4: text('last4').notNull(),
    expiry: text('expiry').notNull(),
    status: text('status').notNull(),
});

export type AccountRow = typeof accounts.$inferSelect;
export type CategoryRow = typeof categories.$inferSelect;
export type TransactionRow = typeof transactions.$inferSelect;
export type CardRow = typeof cards.$inferSelect;

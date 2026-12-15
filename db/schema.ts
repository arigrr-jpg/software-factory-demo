import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';

export const accounts = sqliteTable('accounts', {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    iban: text('iban').notNull().unique(),
    type: text('type').notNull(),
    currency: text('currency').notNull(),
    openingBalanceCents: integer('opening_balance_cents').notNull(),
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
    // Signed amount in cents: negative = debit, positive = credit.
    amountCents: integer('amount_cents').notNull(),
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

// A position in the customer's investment portfolio: whole units of one instrument,
// bought at an average cost and valued at one fixed price (both per unit, in cents).
export const holdings = sqliteTable('holdings', {
    id: integer('id').primaryKey({ autoIncrement: true }),
    symbol: text('symbol').notNull().unique(),
    name: text('name').notNull(),
    type: text('type').notNull(),
    units: integer('units').notNull(),
    averageCostCents: integer('average_cost_cents').notNull(),
    priceCents: integer('price_cents').notNull(),
});

export type AccountRow = typeof accounts.$inferSelect;
export type CategoryRow = typeof categories.$inferSelect;
export type TransactionRow = typeof transactions.$inferSelect;
export type CardRow = typeof cards.$inferSelect;
export type HoldingRow = typeof holdings.$inferSelect;

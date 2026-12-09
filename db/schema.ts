import { sqliteTable, integer, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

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

export const savingsGoals = sqliteTable(
    'savings_goals',
    {
        id: integer('id').primaryKey({ autoIncrement: true }),
        accountId: integer('account_id')
            .notNull()
            .references(() => accounts.id),
        name: text('name').notNull(),
        targetCents: integer('target_cents').notNull(),
        openingCents: integer('opening_cents').notNull(),
        // ISO dates (YYYY-MM-DD); a null deadline means no deadline.
        startDate: text('start_date').notNull(),
        deadline: text('deadline'),
    },
    (table) => [uniqueIndex('savings_goals_account_id_name_unique').on(table.accountId, table.name)],
);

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
    savingsGoalId: integer('savings_goal_id').references(() => savingsGoals.id),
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
export type SavingsGoalRow = typeof savingsGoals.$inferSelect;
export type TransactionRow = typeof transactions.$inferSelect;
export type CardRow = typeof cards.$inferSelect;

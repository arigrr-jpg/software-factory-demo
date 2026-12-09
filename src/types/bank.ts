export interface Account {
    id: number;
    name: string;
    iban: string;
    type: string;
    currency: string;
    /** Opening balance plus the sum of all transactions, in cents. */
    balanceCents: number;
}

export interface Category {
    id: number;
    name: string;
}

export interface Transaction {
    id: number;
    accountId: number;
    bookingDate: string;
    description: string;
    /** Signed amount in cents: negative = debit, positive = credit. */
    amountCents: number;
    category: Category | null;
    /** The savings goal this transfer was tagged with, or null when untagged. */
    savingsGoal: { id: number; name: string } | null;
}

export interface BankCard {
    id: number;
    accountId: number;
    accountName: string;
    label: string;
    network: string;
    last4: string;
    expiry: string;
    status: string;
}

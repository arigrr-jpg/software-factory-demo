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

export interface SavingsGoal {
    id: number;
    accountId: number;
    name: string;
    /** Target amount in cents, always > 0. */
    targetCents: number;
    /** Amount saved so far in cents. */
    savedCents: number;
    /** ISO date (YYYY-MM-DD) the goal started. */
    startDate: string;
    /** ISO date (YYYY-MM-DD) to reach the target by, or null for no deadline. */
    deadline: string | null;
}

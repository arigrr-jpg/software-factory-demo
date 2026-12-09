// Pure functions used by the seed script. No database access here.

export interface AccountCsvRow {
    iban: string;
    name: string;
    type: string;
    currency: string;
    openingBalanceCents: number;
}

export interface TransactionCsvRow {
    accountIban: string;
    date: string;
    description: string;
    category: string;
    amountCents: number;
    savingsGoal: string | null;
}

export interface SavingsGoalCsvRow {
    accountIban: string;
    name: string;
    targetCents: number;
    openingCents: number;
    startDate: string;
    deadline: string | null;
}

export interface CardCsvRow {
    accountIban: string;
    label: string;
    network: string;
    last4: string;
    expiry: string;
    status: string;
}

/**
 * Parse a simple comma-separated text (no quoted commas) into records keyed by header.
 * Throws when a row has more cells than the header, so no value is dropped silently.
 */
export function parseCsv(text: string): Record<string, string>[] {
    const lines = text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
    if (lines.length === 0) {
        return [];
    }
    const headers = lines[0].split(',').map((h) => h.trim());
    return lines.slice(1).map((line) => {
        const cells = line.split(',').map((c) => c.trim());
        if (cells.length > headers.length) {
            throw new Error(
                `CSV row "${line}" has ${cells.length} cells but the header has ${headers.length}.`,
            );
        }
        return Object.fromEntries(headers.map((header, i) => [header, cells[i] ?? '']));
    });
}

/** Convert a decimal amount string ("-54.30") into integer cents (-5430). */
export function toCents(amount: string): number {
    return Math.round(Number.parseFloat(amount) * 100);
}

export function parseAccountsCsv(text: string): AccountCsvRow[] {
    return parseCsv(text).map((r) => ({
        iban: r.iban,
        name: r.name,
        type: r.type,
        currency: r.currency,
        openingBalanceCents: toCents(r.opening_balance),
    }));
}

export function parseTransactionsCsv(text: string): TransactionCsvRow[] {
    return parseCsv(text).map((r) => ({
        accountIban: r.account_iban,
        date: r.date,
        description: r.description,
        category: r.category,
        amountCents: toCents(r.amount),
        savingsGoal: emptyToNull(r.savings_goal),
    }));
}

export function parseSavingsGoalsCsv(text: string): SavingsGoalCsvRow[] {
    return parseCsv(text).map((r) => ({
        accountIban: r.account_iban,
        name: r.name,
        targetCents: toCents(r.target),
        openingCents: toCents(r.opening),
        startDate: r.start_date,
        deadline: emptyToNull(r.deadline),
    }));
}

/** Identify a savings goal by its account and name, which are unique together. */
export function savingsGoalKey(accountIban: string, name: string): string {
    return `${accountIban}\u0000${name}`;
}

function emptyToNull(value: string | undefined): string | null {
    return value === undefined || value === '' ? null : value;
}

function savingsGoalLabel(savingsGoal: SavingsGoalCsvRow): string {
    return `Savings goal "${savingsGoal.name}" (${savingsGoal.accountIban})`;
}

function transactionLabel(tx: TransactionCsvRow): string {
    return `Transaction "${tx.description}" on ${tx.date} (${tx.accountIban})`;
}

function isIsoDate(value: string): boolean {
    return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

/** Throw on the first invalid savings goal row so the seed never stores wrong figures. */
export function validateSavingsGoals(rows: SavingsGoalCsvRow[]): void {
    const seen = new Set<string>();
    for (const savingsGoal of rows) {
        if (!savingsGoal.name || !savingsGoal.accountIban) {
            throw new Error(`${savingsGoalLabel(savingsGoal)}: name and account are required.`);
        }
        if (!Number.isFinite(savingsGoal.targetCents) || !Number.isFinite(savingsGoal.openingCents)) {
            throw new Error(`${savingsGoalLabel(savingsGoal)}: target and opening amount must be numbers.`);
        }
        if (!isIsoDate(savingsGoal.startDate) || (savingsGoal.deadline !== null && !isIsoDate(savingsGoal.deadline))) {
            throw new Error(`${savingsGoalLabel(savingsGoal)}: start date and deadline must be YYYY-MM-DD dates.`);
        }
        if (!(savingsGoal.targetCents > 0)) {
            throw new Error(`${savingsGoalLabel(savingsGoal)}: target must be greater than 0.`);
        }
        if (!(savingsGoal.openingCents >= 0)) {
            throw new Error(`${savingsGoalLabel(savingsGoal)}: opening amount must not be negative.`);
        }
        if (savingsGoal.deadline !== null && !(savingsGoal.deadline > savingsGoal.startDate)) {
            throw new Error(
                `${savingsGoalLabel(savingsGoal)}: deadline ${savingsGoal.deadline} must be after start date ${savingsGoal.startDate}.`,
            );
        }
        const key = savingsGoalKey(savingsGoal.accountIban, savingsGoal.name);
        if (seen.has(key)) {
            throw new Error(`${savingsGoalLabel(savingsGoal)}: name is repeated within the account.`);
        }
        seen.add(key);
    }
}

/** Throw when a savings goal belongs to an account that is not in the accounts CSV. */
export function validateSavingsGoalAccounts(savingsGoals: SavingsGoalCsvRow[], accounts: AccountCsvRow[]): void {
    const ibans = new Set(accounts.map((account) => account.iban));
    for (const savingsGoal of savingsGoals) {
        if (!ibans.has(savingsGoal.accountIban)) {
            throw new Error(`${savingsGoalLabel(savingsGoal)}: account ${savingsGoal.accountIban} does not exist.`);
        }
    }
}

/** Throw when a transaction names a missing savings goal or is not a credit on the savings goal's account. */
export function validateTransactionSavingsGoals(
    transactions: TransactionCsvRow[],
    savingsGoals: SavingsGoalCsvRow[],
): void {
    for (const tx of transactions) {
        if (tx.savingsGoal === null) {
            continue;
        }
        const label = transactionLabel(tx);
        const namedSavingsGoals = savingsGoals.filter((g) => g.name === tx.savingsGoal);
        if (namedSavingsGoals.length === 0) {
            throw new Error(`${label}: savings goal "${tx.savingsGoal}" does not exist.`);
        }
        if (!namedSavingsGoals.some((g) => g.accountIban === tx.accountIban)) {
            throw new Error(
                `${label}: savings goal "${tx.savingsGoal}" belongs to another account.`,
            );
        }
        if (!(tx.amountCents > 0)) {
            throw new Error(
                `${label}: tagged with savings goal "${tx.savingsGoal}" but is not a credit (amount must be > 0).`,
            );
        }
    }
}

export function parseCardsCsv(text: string): CardCsvRow[] {
    return parseCsv(text).map((r) => ({
        accountIban: r.account_iban,
        label: r.label,
        network: r.network,
        last4: r.last4,
        expiry: r.expiry,
        status: r.status,
    }));
}

/** Unique category names, sorted for deterministic seeding. */
export function uniqueCategories(rows: TransactionCsvRow[]): string[] {
    return [...new Set(rows.map((r) => r.category))].sort((a, b) => a.localeCompare(b, 'es'));
}

/** Short description for a category, derived from its name. */
export function categoryDescription(name: string): string {
    return `Movimientos de la categoría ${name}.`;
}

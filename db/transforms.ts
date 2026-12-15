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
}

export interface CardCsvRow {
    accountIban: string;
    label: string;
    network: string;
    last4: string;
    expiry: string;
    status: string;
}

export interface HoldingCsvRow {
    symbol: string;
    name: string;
    type: string;
    units: number;
    averageCostCents: number;
    priceCents: number;
}

/** Parse a simple comma-separated text (no quoted commas) into records keyed by header. */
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
    }));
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

export function parseHoldingsCsv(text: string): HoldingCsvRow[] {
    return parseCsv(text).map((r) => ({
        symbol: r.symbol,
        name: r.name,
        type: r.type,
        units: Number.parseInt(r.units, 10),
        averageCostCents: toCents(r.average_cost),
        priceCents: toCents(r.price),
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

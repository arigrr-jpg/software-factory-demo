/** Format an amount in cents as localized currency, e.g. 123456 -> "1.234,56 €". */
export function formatMoney(cents: number, currency: string = 'EUR'): string {
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency }).format(cents / 100);
}

/** Group an IBAN in blocks of four characters: "ES0001..." -> "ES00 0182 ...". */
export function formatIban(iban: string): string {
    return iban.replace(/(.{4})/g, '$1 ').trim();
}

/** Mask all but the last four characters of an IBAN. */
export function maskIban(iban: string): string {
    return `•••• ${iban.slice(-4)}`;
}

/** Format an ISO date (YYYY-MM-DD) as dd/mm/yyyy without timezone surprises. */
export function formatDate(isoDate: string): string {
    const [year, month, day] = isoDate.split('-');
    return `${day}/${month}/${year}`;
}

const SHORT_DAY_MONTH = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** Format an ISO date (YYYY-MM-DD) as a short "1 oct" label for chart axes. */
export function formatDayMonth(isoDate: string): string {
    return SHORT_DAY_MONTH.format(new Date(`${isoDate}T00:00:00Z`)).replace('.', '');
}

/** Format cents as whole currency units for chart axes, e.g. 1050000 -> "10.500 €". */
export function formatMoneyRounded(cents: number, currency: string = 'EUR'): string {
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency, maximumFractionDigits: 0 }).format(cents / 100);
}

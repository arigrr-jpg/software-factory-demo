/** Format an amount in cents as localized currency, e.g. 123456 -> "1.234,56 €". */
export function formatMoney(cents: number, currency: string = 'EUR'): string {
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency }).format(cents / 100);
}

/**
 * Keep the country code and check digits together, then group the rest in blocks of three:
 * "ES0001820000000000000001" -> "ES00 018 200 000 000 000 000 01".
 */
export function formatIban(iban: string): string {
    return [iban.slice(0, 4), ...(iban.slice(4).match(/.{1,3}/g) ?? [])].join(' ');
}

/** Mask all but the last three characters of an IBAN. */
export function maskIban(iban: string): string {
    return `•••• ${iban.slice(-3)}`;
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

/**
 * Format cents with thousands grouping, dropping the decimals on whole amounts:
 * 120000 -> "1.200 €", 18579 -> "185,79 €".
 */
export function formatMoneyCompact(cents: number, currency: string = 'EUR'): string {
    const whole = cents % 100 === 0;
    return new Intl.NumberFormat('es-ES', {
        style: 'currency',
        currency,
        useGrouping: 'always',
        minimumFractionDigits: whole ? 0 : 2,
        maximumFractionDigits: whole ? 0 : 2,
    }).format(cents / 100);
}

const SHORT_DATE = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** Format an ISO date (YYYY-MM-DD) as "30 jun 2027". */
export function formatShortDate(isoDate: string): string {
    return SHORT_DATE.format(new Date(`${isoDate}T00:00:00Z`)).replace('.', '');
}

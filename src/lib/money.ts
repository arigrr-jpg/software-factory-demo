/**
 * Format an amount in cents as localized currency, e.g. 123456 -> "1.234,56 €".
 * `useGrouping: 'always'` groups four-digit amounts too; the `es` locale's default
 * ('min2') only groups from five digits, which mixed "1234,56 €" with "12.345,67 €".
 */
export function formatMoney(cents: number, currency: string = 'EUR'): string {
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency, useGrouping: 'always' }).format(cents / 100);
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
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency, maximumFractionDigits: 0, useGrouping: 'always' }).format(cents / 100);
}

const MONTH_NAMES: readonly string[] = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

/** Format a calendar month (YYYY-MM) as "Noviembre 2026" without timezone surprises. */
export function formatMonth(yearMonth: string): string {
    const [year, month] = yearMonth.split('-');
    return `${MONTH_NAMES[Number(month) - 1]} ${year}`;
}

/** Format a rounded percentage change as "+12 %", "−8 %" (U+2212) or "0 %"; null becomes "—". */
export function formatChangePct(pct: number | null): string {
    if (pct === null) return '—';
    const sign = pct > 0 ? '+' : pct < 0 ? '\u2212' : '';
    return `${sign}${Math.abs(pct)}\u00a0%`;
}

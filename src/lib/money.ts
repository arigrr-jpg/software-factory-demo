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

/** Strip every whitespace character from an IBAN, e.g. "ES00 018 200" -> "ES00018200", for copying it. */
export function compactIban(iban: string): string {
    return iban.replace(/\s+/g, '');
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

/** Format a signed change in cents with an explicit sign, e.g. 25926 -> "+259,26 €", -100 -> "-1,00 €". */
export function formatMoneyChange(cents: number, currency: string = 'EUR'): string {
    return cents > 0 ? `+${formatMoney(cents, currency)}` : formatMoney(cents, currency);
}

const PERCENT_CHANGE = new Intl.NumberFormat('es-ES', {
    style: 'percent',
    maximumFractionDigits: 1,
    signDisplay: 'exceptZero',
});

/** Format a change already in percent with an explicit sign and one decimal, e.g. 17.79 -> "+17,8 %". */
export function formatPercentChange(percent: number): string {
    return PERCENT_CHANGE.format(percent / 100);
}

const PERCENT = new Intl.NumberFormat('es-ES', {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
});

/** Format a value already in percent with exactly one decimal and no sign, e.g. 28.65 -> "28,7 %", 22 -> "22,0 %". */
export function formatPercent(percent: number): string {
    return PERCENT.format(percent / 100);
}

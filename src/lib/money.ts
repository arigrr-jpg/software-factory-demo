import type { Cents, IsoDate } from '../types/bank';

export function formatMoney(cents: Cents, currency: string = 'EUR'): string {
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency }).format(cents / 100);
}

export function formatIban(iban: string): string {
    return [iban.slice(0, 4), ...(iban.slice(4).match(/.{1,3}/g) ?? [])].join(' ');
}

export function maskIban(iban: string): string {
    return `•••• ${iban.slice(-3)}`;
}

export function formatDate(isoDate: IsoDate): string {
    const [year, month, day] = isoDate.split('-');
    return `${day}/${month}/${year}`;
}

const SHORT_DAY_MONTH = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export function formatDayMonth(isoDate: IsoDate): string {
    return SHORT_DAY_MONTH.format(new Date(`${isoDate}T00:00:00Z`)).replace('.', '');
}

export function formatMoneyRounded(cents: Cents, currency: string = 'EUR'): string {
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency, maximumFractionDigits: 0 }).format(cents / 100);
}

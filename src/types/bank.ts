export type Cents = number;

export type IsoDate = string;

export interface Account {
    id: number;
    name: string;
    iban: string;
    type: string;
    currency: string;
    balanceCents: Cents;
}

export interface Category {
    id: number;
    name: string;
}

export interface Transaction {
    id: number;
    accountId: number;
    bookingDate: IsoDate;
    description: string;
    amountCents: Cents;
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

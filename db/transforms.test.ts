import { describe, it, expect } from 'vitest';
import {
    parseCsv,
    parseSavingsGoalsCsv,
    parseTransactionsCsv,
    toCents,
    uniqueCategories,
    validateSavingsGoalAccounts,
    validateSavingsGoals,
    validateTransactionSavingsGoals,
    type AccountCsvRow,
    type SavingsGoalCsvRow,
    type TransactionCsvRow,
} from './transforms';

describe('parseCsv', () => {
    it('throws when a row has more cells than the header', () => {
        expect(() => parseCsv('a,b\n1,2,3')).toThrow('CSV row "1,2,3" has 3 cells but the header has 2.');
    });

    it('returns an empty array for empty input', () => {
        expect(parseCsv('  \n')).toEqual([]);
    });

    it('maps rows to records keyed by header', () => {
        expect(parseCsv('a,b\n1,2\n3,4')).toEqual([
            { a: '1', b: '2' },
            { a: '3', b: '4' },
        ]);
    });
});

describe('toCents', () => {
    it.each([
        ['-54.30', -5430],
        ['2150.00', 215000],
        ['6.12', 612],
        ['0.10', 10],
    ])('converts %s to %i cents', (input, expected) => {
        expect(toCents(input)).toBe(expected);
    });
});

describe('uniqueCategories', () => {
    it('returns unique category names sorted alphabetically', () => {
        const rows = parseTransactionsCsv(
            'account_iban,date,description,category,amount\nX,2026-01-01,a,Ocio,-1\nX,2026-01-02,b,Compras,-2\nX,2026-01-03,c,Ocio,-3',
        );
        expect(uniqueCategories(rows)).toEqual(['Compras', 'Ocio']);
    });
});

const SAVINGS_IBAN = 'ES00 0000 0000 0000 0000 0001';
const OTHER_IBAN = 'ES00 0000 0000 0000 0000 0002';

function savingsGoal(overrides: Partial<SavingsGoalCsvRow> = {}): SavingsGoalCsvRow {
    return {
        accountIban: SAVINGS_IBAN,
        name: 'Viaje a Japón',
        targetCents: 300000,
        openingCents: 60000,
        startDate: '2026-06-01',
        deadline: '2027-06-30',
        ...overrides,
    };
}

function transaction(overrides: Partial<TransactionCsvRow> = {}): TransactionCsvRow {
    return {
        accountIban: SAVINGS_IBAN,
        date: '2026-11-26',
        description: 'Traspaso desde nómina',
        category: 'Ahorro',
        amountCents: 30000,
        savingsGoal: 'Viaje a Japón',
        ...overrides,
    };
}

describe('parseSavingsGoalsCsv', () => {
    it('converts euros to cents and an empty deadline to null', () => {
        const rows = parseSavingsGoalsCsv(
            'account_iban,name,target,opening,start_date,deadline\n' +
                'X,Viaje a Japón,3000.00,600.50,2026-06-01,2027-06-30\n' +
                'X,Fondo de emergencia,6000,6000,2025-01-01,',
        );
        expect(rows).toEqual([
            {
                accountIban: 'X',
                name: 'Viaje a Japón',
                targetCents: 300000,
                openingCents: 60050,
                startDate: '2026-06-01',
                deadline: '2027-06-30',
            },
            {
                accountIban: 'X',
                name: 'Fondo de emergencia',
                targetCents: 600000,
                openingCents: 600000,
                startDate: '2025-01-01',
                deadline: null,
            },
        ]);
    });
});

describe('parseSavingsGoalsCsv edge cases', () => {
    it('returns an empty array for empty input', () => {
        expect(parseSavingsGoalsCsv('  \n')).toEqual([]);
    });

    it('gives a null deadline when the header lacks the column', () => {
        const [row] = parseSavingsGoalsCsv('account_iban,name,target,opening,start_date\nX,Fondo,100,0,2025-01-01');
        expect(row.deadline).toBeNull();
    });
});

describe('parseTransactionsCsv savings_goal column', () => {
    it.each([
        ['filled', 'savings_goal', ',Viaje a Japón', 'Viaje a Japón'],
        ['empty', 'savings_goal', ',', null],
        ['missing in the row', 'savings_goal', '', null],
        ['missing in the header', '', '', null],
    ])('reads the savings goal when the column is %s', (_case, header, cell, expected) => {
        const headers = `account_iban,date,description,category,amount${header ? `,${header}` : ''}`;
        const [row] = parseTransactionsCsv(`${headers}\nX,2026-11-26,Traspaso,Ahorro,300.00${cell}`);
        expect(row.savingsGoal).toBe(expected);
    });

    it('throws when a row tags a savings goal but the header lacks the column', () => {
        expect(() =>
            parseTransactionsCsv(
                'account_iban,date,description,category,amount\nX,2026-11-26,Traspaso,Ahorro,300.00,Viaje a Japón',
            ),
        ).toThrow(/has 6 cells but the header has 5/);
    });
});

describe('validateSavingsGoals', () => {
    it('accepts valid savings goals, with and without a deadline', () => {
        expect(() =>
            validateSavingsGoals([savingsGoal(), savingsGoal({ name: 'Fondo', deadline: null, openingCents: 0 })]),
        ).not.toThrow();
    });

    it('accepts the same name on different accounts', () => {
        expect(() => validateSavingsGoals([savingsGoal(), savingsGoal({ accountIban: OTHER_IBAN })])).not.toThrow();
    });

    it.each([
        ['the target is 0', savingsGoal({ targetCents: 0 }), /"Viaje a Japón".*target must be greater than 0/],
        ['the target is negative', savingsGoal({ targetCents: -100 }), /"Viaje a Japón".*target must be greater than 0/],
        ['the name is empty', savingsGoal({ name: '' }), /Savings goal "".*name and account are required/],
        ['the account is empty', savingsGoal({ accountIban: '' }), /"Viaje a Japón".*name and account are required/],
        ['the target is not a number', savingsGoal({ targetCents: Number.NaN }), /"Viaje a Japón".*must be numbers/],
        ['the opening is not a number', savingsGoal({ openingCents: Number.NaN }), /"Viaje a Japón".*must be numbers/],
        ['the start date is empty', savingsGoal({ startDate: '' }), /"Viaje a Japón".*must be YYYY-MM-DD dates/],
        ['the deadline is not zero-padded', savingsGoal({ deadline: '2027-6-30' }), /"Viaje a Japón".*must be YYYY-MM-DD dates/],
        ['the deadline is not a date', savingsGoal({ deadline: 'soon' }), /"Viaje a Japón".*must be YYYY-MM-DD dates/],
        ['the opening is negative', savingsGoal({ openingCents: -1 }), /"Viaje a Japón".*opening amount must not be negative/],
        [
            'the deadline equals the start date',
            savingsGoal({ deadline: '2026-06-01' }),
            /"Viaje a Japón".*deadline 2026-06-01 must be after start date 2026-06-01/,
        ],
        [
            'the deadline is before the start date',
            savingsGoal({ deadline: '2026-05-31' }),
            /"Viaje a Japón".*deadline 2026-05-31 must be after start date 2026-06-01/,
        ],
    ])('throws when %s', (_case, row, message) => {
        expect(() => validateSavingsGoals([row])).toThrow(message);
    });

    it('throws when a name repeats within one account', () => {
        expect(() => validateSavingsGoals([savingsGoal(), savingsGoal({ targetCents: 100 })])).toThrow(
            /"Viaje a Japón".*name is repeated within the account/,
        );
    });
});

describe('validateSavingsGoalAccounts', () => {
    const account: AccountCsvRow = {
        iban: SAVINGS_IBAN,
        name: 'Cuenta Ahorro',
        type: 'Ahorro',
        currency: 'EUR',
        openingBalanceCents: 0,
    };

    it('accepts savings goals on known accounts', () => {
        expect(() => validateSavingsGoalAccounts([savingsGoal()], [account])).not.toThrow();
    });

    it('throws when a savings goal belongs to an unknown account', () => {
        expect(() => validateSavingsGoalAccounts([savingsGoal({ accountIban: OTHER_IBAN })], [account])).toThrow(
            `Savings goal "Viaje a Japón" (${OTHER_IBAN}): account ${OTHER_IBAN} does not exist.`,
        );
    });
});

describe('validateTransactionSavingsGoals', () => {
    it('accepts untagged transactions and tagged credits on the savings goal account', () => {
        expect(() =>
            validateTransactionSavingsGoals(
                [transaction(), transaction({ savingsGoal: null, amountCents: -500, accountIban: OTHER_IBAN })],
                [savingsGoal()],
            ),
        ).not.toThrow();
    });

    it('throws when the named savings goal does not exist', () => {
        expect(() =>
            validateTransactionSavingsGoals([transaction({ savingsGoal: 'Coche' })], [savingsGoal()]),
        ).toThrow('Transaction "Traspaso desde nómina" on 2026-11-26 (ES00 0000 0000 0000 0000 0001): savings goal "Coche" does not exist.');
    });

    it('throws when the transaction is on another account', () => {
        expect(() =>
            validateTransactionSavingsGoals([transaction({ accountIban: OTHER_IBAN })], [savingsGoal()]),
        ).toThrow(/savings goal "Viaje a Japón" belongs to another account/);
    });

    it.each([
        ['a debit', -30000],
        ['zero', 0],
    ])('throws when the tagged transaction is %s', (_case, amountCents) => {
        expect(() =>
            validateTransactionSavingsGoals([transaction({ amountCents })], [savingsGoal()]),
        ).toThrow(/tagged with savings goal "Viaje a Japón" but is not a credit/);
    });
});

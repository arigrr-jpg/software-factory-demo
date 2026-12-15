import { describe, it, expect } from 'vitest';
import { parseCsv, parseHoldingsCsv, parseTransactionsCsv, toCents, uniqueCategories } from './transforms';

describe('parseCsv', () => {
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

describe('parseHoldingsCsv', () => {
    it('reads whole units and converts the per-unit cost and price to cents', () => {
        const csv = 'symbol,name,type,units,average_cost,price\nFVN,Ferrovía Norte,Acción,120,14.20,16.85';
        expect(parseHoldingsCsv(csv)).toEqual([
            { symbol: 'FVN', name: 'Ferrovía Norte', type: 'Acción', units: 120, averageCostCents: 1420, priceCents: 1685 },
        ]);
    });

    it('returns an empty array for blank input', () => {
        expect(parseHoldingsCsv('  \n')).toEqual([]);
    });
});

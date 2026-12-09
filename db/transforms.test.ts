import { describe, it, expect } from 'vitest';
import { parseCsv, parseTransactionsCsv, toCents, uniqueCategories } from './transforms';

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

    it('splits on every comma because quoted fields are not supported', () => {
        expect(parseCsv('a,b\n"x,y",z')).toEqual([{ a: '"x', b: 'y"' }]);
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

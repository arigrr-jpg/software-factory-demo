import { describe, it, expect } from 'vitest';
import { matchesTransactionSearch, normalizeSearchQuery, searchResultLabel } from './transaction-search';

describe('normalizeSearchQuery', () => {
  it('trims and lower-cases the query', () => {
    expect(normalizeSearchQuery('  NÓMINA ')).toBe('nómina');
  });

  it('returns an empty string for a blank query', () => {
    expect(normalizeSearchQuery('   ')).toBe('');
  });
});

describe('matchesTransactionSearch', () => {
  it.each<[string, string, boolean]>([
    ['Nómina Noviembre', 'nómina', true],
    ['Nómina Noviembre', 'NÓMINA', true],
    ['Nómina Noviembre', 'novi', true],
    ['Nómina Noviembre', '  nómina  ', true],
    ['Supermercado', 'nómina', false],
    ['Suscripción streaming', 'suscripción music', false],
  ])('matches %j against %j → %s', (description: string, query: string, expected: boolean) => {
    expect(matchesTransactionSearch(description, query)).toBe(expected);
  });

  it('matches every description when the query is empty or blank', () => {
    expect(matchesTransactionSearch('Supermercado', '')).toBe(true);
    expect(matchesTransactionSearch('Supermercado', '   ')).toBe(true);
  });

  it('does not ignore accents', () => {
    expect(matchesTransactionSearch('Nómina', 'nomina')).toBe(false);
  });
});

describe('searchResultLabel', () => {
  it('shows the total when nothing is filtered', () => {
    expect(searchResultLabel(20, 20)).toBe('20 movimientos');
    expect(searchResultLabel(1, 1)).toBe('1 movimiento');
  });

  it('shows how many of the total match', () => {
    expect(searchResultLabel(3, 20)).toBe('3 de 20 movimientos');
  });

  it('says when nothing matches', () => {
    expect(searchResultLabel(0, 20)).toBe('Ningún movimiento coincide con la búsqueda');
  });
});

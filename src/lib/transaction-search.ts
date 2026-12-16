/**
 * Free-text search over an account's transactions (account detail page).
 * Pure and framework-free so the page's client script and the unit tests share it.
 * It matches the description only, as a case-insensitive substring.
 */

/** Normalises a search query: trimmed and lower-cased. An empty result means "no filter". */
export function normalizeSearchQuery(query: string): string {
  return query.trim().toLocaleLowerCase('es');
}

/** True when the description contains the query, ignoring case. An empty query matches everything. */
export function matchesTransactionSearch(description: string, query: string): boolean {
  const needle = normalizeSearchQuery(query);
  if (needle === '') return true;
  return description.toLocaleLowerCase('es').includes(needle);
}

/** Text for the live region that announces how many transactions the search shows. */
export function searchResultLabel(shown: number, total: number): string {
  if (shown === total) return `${total} ${total === 1 ? 'movimiento' : 'movimientos'}`;
  if (shown === 0) return 'Ningún movimiento coincide con la búsqueda';
  return `${shown} de ${total} movimientos`;
}

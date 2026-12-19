// Sort helpers for the Orders table. Numeric and date columns sort
// numerically; status sorts lexicographically. Direction cycles
// none -> desc -> asc -> none.

export type SortColumn = 'created_at' | 'amount_usdc' | 'status';
export type SortOrder = 'asc' | 'desc';

export const SORT_COLUMNS: SortColumn[] = ['created_at', 'amount_usdc', 'status'];

export function isValidSortColumn(value: string | null | undefined): value is SortColumn {
  return value === 'created_at' || value === 'amount_usdc' || value === 'status';
}

export function isValidSortOrder(value: string | null | undefined): value is SortOrder {
  return value === 'asc' || value === 'desc';
}

/** Cycle none -> desc -> asc -> none for a given column. */
export function nextSortState(
  column: SortColumn,
  currentColumn: SortColumn | null,
  currentOrder: SortOrder | null,
): { sort: SortColumn | null; order: SortOrder | null } {
  if (currentColumn !== column) return { sort: column, order: 'desc' };
  if (currentOrder === 'desc') return { sort: column, order: 'asc' };
  if (currentOrder === 'asc') return { sort: null, order: null };
  return { sort: column, order: 'desc' };
}

function compareValues(a: unknown, b: unknown, column: SortColumn): number {
  if (column === 'amount_usdc') {
    const na = Number(a);
    const nb = Number(b);
    if (!Number.isFinite(na) && !Number.isFinite(nb)) return 0;
    if (!Number.isFinite(na)) return -1;
    if (!Number.isFinite(nb)) return 1;
    return na - nb;
  }
  if (column === 'created_at') {
    const ta = Date.parse(String(a ?? ''));
    const tb = Date.parse(String(b ?? ''));
    const na = Number.isFinite(ta) ? ta : 0;
    const nb = Number.isFinite(tb) ? tb : 0;
    return na - nb;
  }
  return String(a ?? '').localeCompare(String(b ?? ''));
}

export function sortOrders<T extends Record<string, unknown>>(
  rows: T[],
  column: SortColumn | null,
  order: SortOrder | null,
): T[] {
  if (!column || !order) return rows;
  const factor = order === 'desc' ? -1 : 1;
  return [...rows].sort((ra, rb) => factor * compareValues(ra[column], rb[column], column));
}

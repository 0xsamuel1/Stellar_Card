import { describe, it, expect } from 'vitest';
import { nextSortState, sortOrders, isValidSortColumn, isValidSortOrder } from './sort';

const rows = [
  { id: 'a', amount_usdc: '10.5', status: 'failed', created_at: '2024-01-01T00:00:00Z' },
  { id: 'b', amount_usdc: '2.25', status: 'delivered', created_at: '2024-03-01T00:00:00Z' },
  { id: 'c', amount_usdc: '100', status: 'pending', created_at: '2024-02-01T00:00:00Z' },
];

describe('order column sorting', () => {
  it('sorts amount_usdc numerically ascending and descending', () => {
    expect(sortOrders(rows, 'amount_usdc', 'asc').map((r) => r.id)).toEqual(['b', 'a', 'c']);
    expect(sortOrders(rows, 'amount_usdc', 'desc').map((r) => r.id)).toEqual(['c', 'a', 'b']);
  });

  it('sorts created_at as dates ascending and descending', () => {
    expect(sortOrders(rows, 'created_at', 'asc').map((r) => r.id)).toEqual(['a', 'c', 'b']);
    expect(sortOrders(rows, 'created_at', 'desc').map((r) => r.id)).toEqual(['b', 'c', 'a']);
  });

  it('sorts status lexicographically', () => {
    expect(sortOrders(rows, 'status', 'asc').map((r) => r.id)).toEqual(['b', 'a', 'c']);
  });

  it('returns the input unchanged when sort is null', () => {
    expect(sortOrders(rows, null, null)).toBe(rows);
  });

  it('cycles none -> desc -> asc -> none', () => {
    expect(nextSortState('amount_usdc', null, null)).toEqual({ sort: 'amount_usdc', order: 'desc' });
    expect(nextSortState('amount_usdc', 'amount_usdc', 'desc')).toEqual({
      sort: 'amount_usdc',
      order: 'asc',
    });
    expect(nextSortState('amount_usdc', 'amount_usdc', 'asc')).toEqual({ sort: null, order: null });
  });

  it('switching columns restarts at desc', () => {
    expect(nextSortState('status', 'amount_usdc', 'asc')).toEqual({ sort: 'status', order: 'desc' });
  });

  it('validates URL query values', () => {
    expect(isValidSortColumn('amount_usdc')).toBe(true);
    expect(isValidSortColumn('nope')).toBe(false);
    expect(isValidSortOrder('desc')).toBe(true);
    expect(isValidSortOrder('sideways')).toBe(false);
  });
});

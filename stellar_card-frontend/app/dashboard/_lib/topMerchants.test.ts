// Unit tests for computeTopMerchants — sorting, ranking, and edge cases.

import { describe, it, expect } from 'vitest';
import { computeTopMerchants } from './format';

// Fixed "now" = 2026-12-17T12:00:00Z so month boundaries are predictable.
const NOW = Date.UTC(2026, 11, 17, 12, 0, 0); // month = December 2026

function order(
  card_brand: string | null,
  amount_usdc: string,
  status = 'delivered',
  created_at = '2026-12-10T10:00:00Z',
) {
  return { card_brand, amount_usdc, status, created_at };
}

describe('computeTopMerchants', () => {
  it('returns empty array when there are no orders', () => {
    expect(computeTopMerchants([], NOW)).toEqual([]);
  });

  it('returns empty array when no orders are delivered', () => {
    const orders = [
      order('Amazon', '20.00', 'pending'),
      order('Amazon', '15.00', 'failed'),
    ];
    expect(computeTopMerchants(orders, NOW)).toEqual([]);
  });

  it('excludes orders from prior months', () => {
    const orders = [
      order('Amazon', '50.00', 'delivered', '2026-11-30T23:59:59Z'), // November
      order('iTunes', '10.00', 'delivered', '2026-12-01T00:00:00Z'), // December
    ];
    const result = computeTopMerchants(orders, NOW);
    expect(result).toHaveLength(1);
    expect(result[0]?.name).toBe('iTunes');
  });

  it('sorts merchants by totalUsdc descending', () => {
    const orders = [
      order('iTunes', '5.00'),
      order('Amazon', '30.00'),
      order('Steam', '15.00'),
      order('Amazon', '10.00'),
    ];
    const result = computeTopMerchants(orders, NOW);
    expect(result.map((r) => r.name)).toEqual(['Amazon', 'Steam', 'iTunes']);
    expect(result[0]?.totalUsdc).toBeCloseTo(40.0);
    expect(result[1]?.totalUsdc).toBeCloseTo(15.0);
    expect(result[2]?.totalUsdc).toBeCloseTo(5.0);
  });

  it('accumulates orderCount correctly', () => {
    const orders = [
      order('Amazon', '10.00'),
      order('Amazon', '20.00'),
      order('Amazon', '5.00'),
    ];
    const result = computeTopMerchants(orders, NOW);
    expect(result).toHaveLength(1);
    expect(result[0]?.orderCount).toBe(3);
    expect(result[0]?.totalUsdc).toBeCloseTo(35.0);
  });

  it('limits results to the top 5 by default', () => {
    const orders = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((name, i) =>
      order(name, String((7 - i) * 10)),
    );
    const result = computeTopMerchants(orders, NOW);
    expect(result).toHaveLength(5);
    expect(result[0]?.name).toBe('A');
    expect(result[4]?.name).toBe('E');
  });

  it('respects a custom limit', () => {
    const orders = ['A', 'B', 'C'].map((name) => order(name, '10.00'));
    expect(computeTopMerchants(orders, NOW, 2)).toHaveLength(2);
  });

  it('groups null/blank card_brand as "Unknown"', () => {
    const orders = [
      order(null, '25.00'),
      order('', '10.00'),
      order('  ', '5.00'),
    ];
    const result = computeTopMerchants(orders, NOW);
    expect(result).toHaveLength(1);
    expect(result[0]?.name).toBe('Unknown');
    expect(result[0]?.totalUsdc).toBeCloseTo(40.0);
    expect(result[0]?.orderCount).toBe(3);
  });

  it('only counts delivered orders, ignoring other statuses', () => {
    const orders = [
      order('Amazon', '100.00', 'pending'),
      order('Amazon', '50.00', 'failed'),
      order('Amazon', '20.00', 'delivered'),
    ];
    const result = computeTopMerchants(orders, NOW);
    expect(result[0]?.totalUsdc).toBeCloseTo(20.0);
    expect(result[0]?.orderCount).toBe(1);
  });

  it('handles malformed amount_usdc gracefully', () => {
    const orders = [
      order('Amazon', 'NaN'),
      order('Amazon', '10.00'),
    ];
    const result = computeTopMerchants(orders, NOW);
    expect(result[0]?.totalUsdc).toBeCloseTo(10.0);
    expect(result[0]?.orderCount).toBe(2);
  });
});

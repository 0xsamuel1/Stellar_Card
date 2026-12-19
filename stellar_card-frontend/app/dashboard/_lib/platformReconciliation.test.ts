import { describe, it, expect } from 'vitest';
import type { PlatformMarginOrder } from './api';
import {
  ACCOUNTING_CSV_HEADERS,
  buildAccountingCsv,
  buildReconciliationReport,
  countDecimalPlaces,
  escapeCsvCell,
  filterOrdersByPeriod,
  formatUsdFixed,
  formatXlmFixed,
  getAccountingCsvFilename,
  getAvailablePeriods,
  hasMaxDecimals,
  roundUsd,
  roundXlm,
  validateReconciliationAccuracy,
} from './platformReconciliation';

function makeOrder(overrides: Partial<PlatformMarginOrder> = {}): PlatformMarginOrder {
  return {
    id: 'ord-10000001-aaaa-bbbb-cccc-000000000001',
    amount_usdc: '100.00',
    ctx_invoice_xlm: '450.0000000',
    settlement_xlm_usd_rate: '0.2000',
    ctx_cost_usd: '90.0000',
    margin_usd: '10.0000',
    margin_pct: '10.00',
    effective_discount_pct: '10.00',
    has_cost_data: true,
    payment_asset: 'USDC_soroban',
    api_key_label: 'agent-alpha',
    dashboard_name: 'Main Ops',
    created_at: '2026-11-15 14:30:00',
    ...overrides,
  };
}

describe('currency rounding and decimal precision', () => {
  it('rounds USD to 2 decimal places without IEEE-754 half-up drift', () => {
    expect(roundUsd(1.005)).toBe(1.01);
    expect(roundUsd(-1.005)).toBe(-1.01);
    expect(roundUsd('19.999')).toBe(20);
    expect(roundUsd(null)).toBe(0);
    expect(roundUsd('invalid')).toBe(0);
    expect(formatUsdFixed(1.005)).toBe('1.01');
    expect(formatUsdFixed(42)).toBe('42.00');
  });

  it('rounds XLM to 7 decimal places (stroop precision)', () => {
    expect(roundXlm(0.00000015)).toBe(0.0000002);
    expect(roundXlm('12.34567894')).toBe(12.3456789);
    expect(roundXlm(0.01)).toBe(0.01);
    expect(formatXlmFixed(0.01)).toBe('0.0100000');
    expect(formatXlmFixed('0.12345678')).toBe('0.1234568');
  });

  it('counts decimal places and validates max precision', () => {
    expect(countDecimalPlaces(10)).toBe(0);
    expect(countDecimalPlaces(10.25)).toBe(2);
    expect(countDecimalPlaces(1e-7)).toBe(7);
    expect(hasMaxDecimals(10.25, 2)).toBe(true);
    expect(hasMaxDecimals(10.251, 2)).toBe(false);
    expect(hasMaxDecimals(0.0000001, 7)).toBe(true);
    expect(hasMaxDecimals(0.00000001, 7)).toBe(false);
  });
});

describe('period discovery and filtering', () => {
  it('returns sorted UTC periods including the current month and handles SQLite/ISO timestamps', () => {
    const orders = [
      makeOrder({ id: 'o1', created_at: '2026-10-31 23:59:59' }),
      makeOrder({ id: 'o2', created_at: '2026-11-01T00:00:00.000Z' }),
      makeOrder({ id: 'o3', created_at: '2026-11-20 12:00:00' }),
    ];

    const now = Date.UTC(2026, 11, 18); // December 2026
    const periods = getAvailablePeriods(orders, now);

    expect(periods.map((p) => p.key)).toEqual(['2026-12', '2026-11', '2026-10']);
    expect(periods[1]?.label).toBe('November 2026');

    expect(filterOrdersByPeriod(orders, 2026, 10).map((o) => o.id)).toEqual(['o1']);
    expect(filterOrdersByPeriod(orders, 2026, 11).map((o) => o.id)).toEqual(['o2', 'o3']);
  });
});

describe('buildReconciliationReport', () => {
  it('computes monthly Gross Payment Volume, Cost of Goods (VCC), fee income, interchange split, network fees, and net margin', () => {
    const orders = [
      // Settled order 1: $100 gross, $90 VCC -> $10 fee income, $2 interchange (20%), 0.01 XLM * $0.20 = $0.00 -> $8.00 net
      makeOrder({
        id: 'ord-1',
        amount_usdc: '100.00',
        ctx_cost_usd: '90.00',
        settlement_xlm_usd_rate: '0.20',
        created_at: '2026-11-05 10:00:00',
      }),
      // Settled order 2: $250 gross, $225 VCC -> $25 fee income, $5 interchange (20%), 0.05 XLM * $0.40 = $0.02 -> $19.98 net
      makeOrder({
        id: 'ord-2',
        amount_usdc: '250.00',
        ctx_cost_usd: '225.00',
        settlement_xlm_usd_rate: '0.40',
        created_at: '2026-11-12T18:00:00Z',
      }),
      // Historical order without cost data: contributes to Gross Payment Volume ($50) only
      makeOrder({
        id: 'ord-3',
        amount_usdc: '50.00',
        ctx_invoice_xlm: null,
        settlement_xlm_usd_rate: null,
        ctx_cost_usd: null,
        margin_usd: null,
        has_cost_data: false,
        created_at: '2026-11-20 08:00:00',
      }),
      // Different month (excluded)
      makeOrder({
        id: 'ord-other-month',
        amount_usdc: '999.00',
        ctx_cost_usd: '800.00',
        created_at: '2026-10-15 08:00:00',
      }),
    ];

    const report = buildReconciliationReport(orders, 2026, 11, {
      interchangeShareRate: 0.2,
      networkFeeXlmPerOrder: 0.05,
    });

    expect(report.orderCount).toBe(3);
    expect(report.ordersWithCostData).toBe(2);
    expect(report.ordersWithoutCostData).toBe(1);
    expect(report.grossPaymentVolumeUsd).toBe(400);
    expect(report.coveredGrossVolumeUsd).toBe(350);
    expect(report.costOfGoodsVccUsd).toBe(315);
    expect(report.feeIncomeUsd).toBe(35);
    expect(report.interchangeSplitUsd).toBe(7);
    expect(report.networkFeeXlm).toBe(0.1);
    // 0.05 * 0.20 = 0.01; 0.05 * 0.40 = 0.02 -> total $0.03
    expect(report.networkFeeUsd).toBe(0.03);
    expect(report.netMarginUsd).toBe(27.97);
    expect(report.netMarginPct).toBe(7.99);
    expect(report.accuracy.accurate).toBe(true);
    expect(report.accuracy.maxObservedUsdDecimals).toBeLessThanOrEqual(2);
    expect(report.accuracy.maxObservedXlmDecimals).toBeLessThanOrEqual(7);
    expect(report.accuracy.roundingDeltaUsd).toBe(0);
  });

  it('flags precision violations in validateReconciliationAccuracy', () => {
    const base = buildReconciliationReport([makeOrder()], 2026, 11);
    const corrupted = {
      ...base,
      feeIncomeUsd: 10.123,
      networkFeeXlm: 0.12345678,
    };
    const check = validateReconciliationAccuracy(corrupted);
    expect(check.accurate).toBe(false);
    expect(check.issues.some((i) => i.includes('USD decimal places'))).toBe(true);
    expect(check.issues.some((i) => i.includes('XLM decimal places'))).toBe(true);
  });

  it('handles empty months cleanly', () => {
    const report = buildReconciliationReport([], 2026, 11);
    expect(report.orderCount).toBe(0);
    expect(report.grossPaymentVolumeUsd).toBe(0);
    expect(report.netMarginUsd).toBe(0);
    expect(report.netMarginPct).toBeNull();
    expect(report.accuracy.accurate).toBe(true);
  });
});

describe('QuickBooks/Xero accounting CSV export', () => {
  it('formats header, order rows, and TOTAL summary row with exact USD (2dp) and XLM (7dp) precision', () => {
    const report = buildReconciliationReport(
      [
        makeOrder({
          id: 'ord-csv-1',
          amount_usdc: '100.00',
          ctx_cost_usd: '90.00',
          settlement_xlm_usd_rate: '0.20',
          api_key_label: 'Acme, "Corp"',
          created_at: '2026-11-05 10:00:00',
        }),
      ],
      2026,
      11,
    );

    const csv = buildAccountingCsv(report);
    const lines = csv.split('\n');
    expect(lines.length).toBe(3); // header + 1 order + TOTAL
    expect(lines[0]).toBe(ACCOUNTING_CSV_HEADERS.join(','));
    expect(lines[1]).toContain('2026-11-05,2026-11,ord-csv-1,Platform Fee Income');
    expect(lines[1]).toContain('"Order ord-csv- (Acme, ""Corp"")"');
    expect(lines[1]).toContain(',100.00,90.00,10.00,2.00,0.0100000,0.00,8.00,8.00');
    expect(lines[2]).toContain('2026-11-TOTAL,2026-11,RECON-2026-11,Monthly Reconciliation Total');
    expect(lines[2]).toContain(',100.00,90.00,10.00,2.00,0.0100000,0.00,8.00,8.00');
    expect(getAccountingCsvFilename(2026, 11)).toBe(
      'stellar-card-platform-reconciliation-2026-11.csv',
    );
  });

  it('neutralizes formula injection on text cells while keeping negative numeric values unquoted', () => {
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell('+cmd|calc')).toBe("'+cmd|calc");
    expect(escapeCsvCell('-12.34', true)).toBe('-12.34');
  });
});

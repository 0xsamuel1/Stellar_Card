// Platform fee & margin accounting reconciliation utilities.
// Pure helpers so calculations, rounding checks, and QuickBooks/Xero CSV
// generation can be unit-tested independently of React or DOM APIs.

import type { PlatformMarginOrder } from './api';
import { parseTimestamp } from './format';

export const USD_DECIMALS = 2;
export const XLM_DECIMALS = 7;

/**
 * Default Stellar network fee per settled transaction in XLM (100,000 stroops).
 * Matches the baseline transaction fee used in the backend payout sender.
 */
export const DEFAULT_NETWORK_FEE_XLM = 0.01;

/**
 * Default share of platform fee income allocated to card-program interchange
 * partners. Set to 20% (0.20) unless overridden by operator config.
 */
export const DEFAULT_INTERCHANGE_SHARE_RATE = 0.2;

export interface ReconciliationPeriod {
  year: number;
  month: number; // 1–12
  key: string; // YYYY-MM
  label: string; // e.g. "December 2026"
}

export interface ReconciliationFeeConfig {
  /** Fraction of fee income split to interchange/program partners (0..1). */
  interchangeShareRate: number;
  /** Network fee in XLM incurred per settled order. */
  networkFeeXlmPerOrder: number;
}

export const DEFAULT_RECONCILIATION_FEE_CONFIG: ReconciliationFeeConfig = {
  interchangeShareRate: DEFAULT_INTERCHANGE_SHARE_RATE,
  networkFeeXlmPerOrder: DEFAULT_NETWORK_FEE_XLM,
};

export interface ReconciliationLineItem {
  orderId: string;
  dateIso: string; // YYYY-MM-DD
  createdAt: string;
  description: string;
  paymentAsset: string;
  hasCostData: boolean;
  grossPaymentVolumeUsd: number;
  costOfGoodsVccUsd: number;
  feeIncomeUsd: number;
  interchangeSplitUsd: number;
  networkFeeXlm: number;
  networkFeeUsd: number;
  netMarginUsd: number;
}

export interface ReconciliationAccuracyReport {
  accurate: boolean;
  usdDecimals: number;
  xlmDecimals: number;
  maxObservedUsdDecimals: number;
  maxObservedXlmDecimals: number;
  roundingDeltaUsd: number;
  issues: string[];
}

export interface MonthlyReconciliationReport {
  period: ReconciliationPeriod;
  feeConfig: ReconciliationFeeConfig;
  orderCount: number;
  ordersWithCostData: number;
  ordersWithoutCostData: number;
  grossPaymentVolumeUsd: number;
  coveredGrossVolumeUsd: number;
  costOfGoodsVccUsd: number;
  feeIncomeUsd: number;
  interchangeSplitUsd: number;
  networkFeeXlm: number;
  networkFeeUsd: number;
  netMarginUsd: number;
  netMarginPct: number | null;
  lineItems: ReconciliationLineItem[];
  accuracy: ReconciliationAccuracyReport;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function formatPeriodKey(year: number, month: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
}

export function formatPeriodLabel(year: number, month: number): string {
  const name = MONTH_NAMES[month - 1] ?? `Month ${month}`;
  return `${name} ${year}`;
}

/**
 * Decimal half-away-from-zero rounding using exponential shifting to avoid
 * binary floating-point representation drift (e.g. 1.005 * 100 === 100.49999...).
 */
export function roundDecimal(value: number | string | null | undefined, decimals: number): number {
  const num = typeof value === 'string' ? parseFloat(value) : (value ?? NaN);
  if (!Number.isFinite(num)) return 0;
  if (num === 0) return 0;

  const sign = num < 0 ? -1 : 1;
  const abs = Math.abs(num);
  const shifted = Number(`${abs}e${decimals}`);
  if (!Number.isFinite(shifted)) {
    const factor = 10 ** decimals;
    return sign * (Math.round((abs + Number.EPSILON) * factor) / factor);
  }
  const rounded = Math.round(shifted);
  const unshifted = Number(`${rounded}e-${decimals}`);
  return unshifted === 0 ? 0 : sign * unshifted;
}

export function roundUsd(value: number | string | null | undefined): number {
  return roundDecimal(value, USD_DECIMALS);
}

export function roundXlm(value: number | string | null | undefined): number {
  return roundDecimal(value, XLM_DECIMALS);
}

export function formatUsdFixed(value: number | string | null | undefined): string {
  return roundUsd(value).toFixed(USD_DECIMALS);
}

export function formatXlmFixed(value: number | string | null | undefined): string {
  return roundXlm(value).toFixed(XLM_DECIMALS);
}

/** Count significant fractional digits in a finite number's decimal representation. */
export function countDecimalPlaces(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const normalized = value.toString().toLowerCase();
  if (normalized.includes('e-')) {
    const [mantissa, exp] = normalized.split('e-');
    const expNum = parseInt(exp ?? '0', 10);
    const frac = (mantissa?.split('.')[1] ?? '').length;
    return expNum + frac;
  }
  const dotIdx = normalized.indexOf('.');
  return dotIdx === -1 ? 0 : normalized.length - dotIdx - 1;
}

export function hasMaxDecimals(value: number, maxDecimals: number): boolean {
  return Number.isFinite(value) && countDecimalPlaces(value) <= maxDecimals;
}

export function getAvailablePeriods(
  orders: ReadonlyArray<Pick<PlatformMarginOrder, 'created_at'>>,
  now: number = Date.now(),
): ReconciliationPeriod[] {
  const byKey = new Map<string, ReconciliationPeriod>();

  const nowDate = new Date(now);
  const currentYear = nowDate.getUTCFullYear();
  const currentMonth = nowDate.getUTCMonth() + 1;
  const currentKey = formatPeriodKey(currentYear, currentMonth);
  byKey.set(currentKey, {
    year: currentYear,
    month: currentMonth,
    key: currentKey,
    label: formatPeriodLabel(currentYear, currentMonth),
  });

  for (const order of orders) {
    const ts = parseTimestamp(order.created_at);
    if (!Number.isFinite(ts)) continue;
    const d = new Date(ts);
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth() + 1;
    const key = formatPeriodKey(year, month);
    if (!byKey.has(key)) {
      byKey.set(key, {
        year,
        month,
        key,
        label: formatPeriodLabel(year, month),
      });
    }
  }

  return [...byKey.values()].sort((a, b) => b.key.localeCompare(a.key));
}

export function filterOrdersByPeriod(
  orders: ReadonlyArray<PlatformMarginOrder>,
  year: number,
  month: number,
): PlatformMarginOrder[] {
  return orders.filter((order) => {
    const ts = parseTimestamp(order.created_at);
    if (!Number.isFinite(ts)) return false;
    const d = new Date(ts);
    return d.getUTCFullYear() === year && d.getUTCMonth() + 1 === month;
  });
}

export function validateReconciliationAccuracy(
  report: Omit<MonthlyReconciliationReport, 'accuracy'>,
): ReconciliationAccuracyReport {
  const issues: string[] = [];
  let maxObservedUsdDecimals = 0;
  let maxObservedXlmDecimals = 0;

  const usdValues: Array<[string, number]> = [
    ['grossPaymentVolumeUsd', report.grossPaymentVolumeUsd],
    ['coveredGrossVolumeUsd', report.coveredGrossVolumeUsd],
    ['costOfGoodsVccUsd', report.costOfGoodsVccUsd],
    ['feeIncomeUsd', report.feeIncomeUsd],
    ['interchangeSplitUsd', report.interchangeSplitUsd],
    ['networkFeeUsd', report.networkFeeUsd],
    ['netMarginUsd', report.netMarginUsd],
  ];

  const xlmValues: Array<[string, number]> = [['networkFeeXlm', report.networkFeeXlm]];

  for (const item of report.lineItems) {
    usdValues.push(
      [`line[${item.orderId}].gross`, item.grossPaymentVolumeUsd],
      [`line[${item.orderId}].cogs`, item.costOfGoodsVccUsd],
      [`line[${item.orderId}].feeIncome`, item.feeIncomeUsd],
      [`line[${item.orderId}].interchange`, item.interchangeSplitUsd],
      [`line[${item.orderId}].networkFeeUsd`, item.networkFeeUsd],
      [`line[${item.orderId}].netMargin`, item.netMarginUsd],
    );
    xlmValues.push([`line[${item.orderId}].networkFeeXlm`, item.networkFeeXlm]);
  }

  for (const [label, val] of usdValues) {
    const places = countDecimalPlaces(val);
    if (places > maxObservedUsdDecimals) maxObservedUsdDecimals = places;
    if (!hasMaxDecimals(val, USD_DECIMALS)) {
      issues.push(`${label} exceeds ${USD_DECIMALS} USD decimal places (${val})`);
    }
  }

  for (const [label, val] of xlmValues) {
    const places = countDecimalPlaces(val);
    if (places > maxObservedXlmDecimals) maxObservedXlmDecimals = places;
    if (!hasMaxDecimals(val, XLM_DECIMALS)) {
      issues.push(`${label} exceeds ${XLM_DECIMALS} XLM decimal places (${val})`);
    }
  }

  const expectedFeeIncome = roundUsd(report.coveredGrossVolumeUsd - report.costOfGoodsVccUsd);
  const feeIncomeDelta = roundUsd(report.feeIncomeUsd - expectedFeeIncome);
  const expectedNetMargin = roundUsd(
    report.feeIncomeUsd - report.interchangeSplitUsd - report.networkFeeUsd,
  );
  const netMarginDelta = roundUsd(report.netMarginUsd - expectedNetMargin);
  const roundingDeltaUsd = roundUsd(Math.abs(feeIncomeDelta) + Math.abs(netMarginDelta));

  // Cent-level tolerance (<= $0.01 per item aggregate drift) is flagged when exceeded.
  const maxAllowedDelta = roundUsd(Math.max(0.01, report.ordersWithCostData * 0.01));
  if (roundingDeltaUsd > maxAllowedDelta) {
    issues.push(
      `Reconciliation delta ${formatUsdFixed(roundingDeltaUsd)} exceeds tolerance ${formatUsdFixed(maxAllowedDelta)}`,
    );
  }

  return {
    accurate: issues.length === 0,
    usdDecimals: USD_DECIMALS,
    xlmDecimals: XLM_DECIMALS,
    maxObservedUsdDecimals,
    maxObservedXlmDecimals,
    roundingDeltaUsd,
    issues,
  };
}

export function buildReconciliationReport(
  orders: ReadonlyArray<PlatformMarginOrder>,
  year: number,
  month: number,
  feeConfig: ReconciliationFeeConfig = DEFAULT_RECONCILIATION_FEE_CONFIG,
): MonthlyReconciliationReport {
  const periodOrders = filterOrdersByPeriod(orders, year, month);
  const period: ReconciliationPeriod = {
    year,
    month,
    key: formatPeriodKey(year, month),
    label: formatPeriodLabel(year, month),
  };

  const interchangeRate = Math.min(Math.max(feeConfig.interchangeShareRate, 0), 1);
  const networkFeeXlmPerOrder = Math.max(feeConfig.networkFeeXlmPerOrder, 0);

  let ordersWithCostData = 0;
  let ordersWithoutCostData = 0;
  let grossPaymentVolumeUsd = 0;
  let coveredGrossVolumeUsd = 0;
  let costOfGoodsVccUsd = 0;
  let feeIncomeUsd = 0;
  let interchangeSplitUsd = 0;
  let networkFeeXlm = 0;
  let networkFeeUsd = 0;
  let netMarginUsd = 0;

  const lineItems: ReconciliationLineItem[] = periodOrders.map((order) => {
    const ts = parseTimestamp(order.created_at);
    const dateIso = Number.isFinite(ts)
      ? new Date(ts).toISOString().slice(0, 10)
      : order.created_at.slice(0, 10);

    const gross = roundUsd(order.amount_usdc);
    grossPaymentVolumeUsd = roundUsd(grossPaymentVolumeUsd + gross);

    const asset = order.payment_asset?.replace('_soroban', '') || 'USDC';
    const agentPart = order.api_key_label || order.dashboard_name || 'Platform';
    const description = `Order ${order.id.slice(0, 8)} (${agentPart})`;

    if (!order.has_cost_data || order.ctx_cost_usd === null) {
      ordersWithoutCostData += 1;
      return {
        orderId: order.id,
        dateIso,
        createdAt: order.created_at,
        description,
        paymentAsset: asset,
        hasCostData: false,
        grossPaymentVolumeUsd: gross,
        costOfGoodsVccUsd: 0,
        feeIncomeUsd: 0,
        interchangeSplitUsd: 0,
        networkFeeXlm: 0,
        networkFeeUsd: 0,
        netMarginUsd: 0,
      };
    }

    ordersWithCostData += 1;
    const cogs = roundUsd(order.ctx_cost_usd);
    const feeIncome = roundUsd(gross - cogs);
    const interchange = roundUsd(feeIncome * interchangeRate);
    const xlmRate = parseFloat(order.settlement_xlm_usd_rate || '0');
    const netXlm = roundXlm(networkFeeXlmPerOrder);
    const netUsd = Number.isFinite(xlmRate) && xlmRate > 0 ? roundUsd(netXlm * xlmRate) : 0;
    const netMargin = roundUsd(feeIncome - interchange - netUsd);

    coveredGrossVolumeUsd = roundUsd(coveredGrossVolumeUsd + gross);
    costOfGoodsVccUsd = roundUsd(costOfGoodsVccUsd + cogs);
    feeIncomeUsd = roundUsd(feeIncomeUsd + feeIncome);
    interchangeSplitUsd = roundUsd(interchangeSplitUsd + interchange);
    networkFeeXlm = roundXlm(networkFeeXlm + netXlm);
    networkFeeUsd = roundUsd(networkFeeUsd + netUsd);
    netMarginUsd = roundUsd(netMarginUsd + netMargin);

    return {
      orderId: order.id,
      dateIso,
      createdAt: order.created_at,
      description,
      paymentAsset: asset,
      hasCostData: true,
      grossPaymentVolumeUsd: gross,
      costOfGoodsVccUsd: cogs,
      feeIncomeUsd: feeIncome,
      interchangeSplitUsd: interchange,
      networkFeeXlm: netXlm,
      networkFeeUsd: netUsd,
      netMarginUsd: netMargin,
    };
  });

  const netMarginPct =
    coveredGrossVolumeUsd > 0 ? roundUsd((netMarginUsd / coveredGrossVolumeUsd) * 100) : null;

  const baseReport: Omit<MonthlyReconciliationReport, 'accuracy'> = {
    period,
    feeConfig: {
      interchangeShareRate: interchangeRate,
      networkFeeXlmPerOrder,
    },
    orderCount: periodOrders.length,
    ordersWithCostData,
    ordersWithoutCostData,
    grossPaymentVolumeUsd,
    coveredGrossVolumeUsd,
    costOfGoodsVccUsd,
    feeIncomeUsd,
    interchangeSplitUsd,
    networkFeeXlm,
    networkFeeUsd,
    netMarginUsd,
    netMarginPct,
    lineItems,
  };

  return {
    ...baseReport,
    accuracy: validateReconciliationAccuracy(baseReport),
  };
}

/**
 * Neutralize spreadsheet formula injection on non-numeric text fields and
 * apply RFC 4180 CSV quoting.
 */
export function escapeCsvCell(raw: string | number, numeric = false): string {
  const str = String(raw);
  const safe = !numeric && /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export const ACCOUNTING_CSV_HEADERS = [
  'Date',
  'Period',
  'Reference',
  'Account',
  'Description',
  'Payment Asset',
  'Gross Payment Volume (USD)',
  'Cost of Goods VCC (USD)',
  'Fee Income (USD)',
  'Interchange Split (USD)',
  'Network Fee (XLM)',
  'Network Fee (USD)',
  'Net Margin (USD)',
  'Taxable Amount (USD)',
] as const;

/**
 * Build a QuickBooks Online / Xero compatible accounting reconciliation CSV
 * with per-order ledger lines followed by a monthly TOTAL reconciliation row.
 */
export function buildAccountingCsv(report: MonthlyReconciliationReport): string {
  const rows: string[] = [ACCOUNTING_CSV_HEADERS.map((h) => escapeCsvCell(h)).join(',')];

  for (const item of report.lineItems) {
    const account = item.hasCostData ? 'Platform Fee Income' : 'Unsettled Volume (Pending Cost)';
    const cols = [
      escapeCsvCell(item.dateIso),
      escapeCsvCell(report.period.key),
      escapeCsvCell(item.orderId),
      escapeCsvCell(account),
      escapeCsvCell(item.description),
      escapeCsvCell(item.paymentAsset),
      escapeCsvCell(formatUsdFixed(item.grossPaymentVolumeUsd), true),
      escapeCsvCell(formatUsdFixed(item.costOfGoodsVccUsd), true),
      escapeCsvCell(formatUsdFixed(item.feeIncomeUsd), true),
      escapeCsvCell(formatUsdFixed(item.interchangeSplitUsd), true),
      escapeCsvCell(formatXlmFixed(item.networkFeeXlm), true),
      escapeCsvCell(formatUsdFixed(item.networkFeeUsd), true),
      escapeCsvCell(formatUsdFixed(item.netMarginUsd), true),
      escapeCsvCell(formatUsdFixed(item.netMarginUsd), true),
    ];
    rows.push(cols.join(','));
  }

  const totalCols = [
    escapeCsvCell(`${report.period.key}-TOTAL`),
    escapeCsvCell(report.period.key),
    escapeCsvCell(`RECON-${report.period.key}`),
    escapeCsvCell('Monthly Reconciliation Total'),
    escapeCsvCell(
      `${report.period.label} (${report.ordersWithCostData}/${report.orderCount} orders settled)`,
    ),
    escapeCsvCell('ALL'),
    escapeCsvCell(formatUsdFixed(report.grossPaymentVolumeUsd), true),
    escapeCsvCell(formatUsdFixed(report.costOfGoodsVccUsd), true),
    escapeCsvCell(formatUsdFixed(report.feeIncomeUsd), true),
    escapeCsvCell(formatUsdFixed(report.interchangeSplitUsd), true),
    escapeCsvCell(formatXlmFixed(report.networkFeeXlm), true),
    escapeCsvCell(formatUsdFixed(report.networkFeeUsd), true),
    escapeCsvCell(formatUsdFixed(report.netMarginUsd), true),
    escapeCsvCell(formatUsdFixed(report.netMarginUsd), true),
  ];
  rows.push(totalCols.join(','));

  return rows.join('\n');
}

export function getAccountingCsvFilename(year: number, month: number): string {
  return `stellar-card-platform-reconciliation-${formatPeriodKey(year, month)}.csv`;
}

import { describe, it, expect } from 'vitest';
import {
  calcFeeBreakdown,
  validateFeeConfig,
  DEFAULT_FEE_CONFIG,
  PREVIEW_ORDER_AMOUNTS,
} from './platformFees';

describe('calcFeeBreakdown', () => {
  it('computes markup, fixed fee, total and effective pct correctly', () => {
    const row = calcFeeBreakdown(100, { markupPct: 1.5, fixedFeeUsdc: 0.5 });
    expect(row.markupAmount).toBeCloseTo(1.5);
    expect(row.fixedFee).toBe(0.5);
    expect(row.totalFee).toBeCloseTo(2.0);
    expect(row.totalCharged).toBeCloseTo(102.0);
    expect(row.effectivePct).toBeCloseTo(2.0);
  });

  it('handles zero markup', () => {
    const row = calcFeeBreakdown(50, { markupPct: 0, fixedFeeUsdc: 1 });
    expect(row.markupAmount).toBe(0);
    expect(row.totalFee).toBe(1);
    expect(row.totalCharged).toBe(51);
  });

  it('handles zero fixed fee', () => {
    const row = calcFeeBreakdown(200, { markupPct: 2, fixedFeeUsdc: 0 });
    expect(row.markupAmount).toBeCloseTo(4);
    expect(row.totalFee).toBeCloseTo(4);
  });

  it('returns effectivePct = 0 for zero order amount', () => {
    const row = calcFeeBreakdown(0, { markupPct: 1.5, fixedFeeUsdc: 0.5 });
    expect(row.effectivePct).toBe(0);
  });

  it('covers all PREVIEW_ORDER_AMOUNTS with default config without throwing', () => {
    for (const amount of PREVIEW_ORDER_AMOUNTS) {
      expect(() => calcFeeBreakdown(amount, DEFAULT_FEE_CONFIG)).not.toThrow();
    }
  });
});

describe('validateFeeConfig', () => {
  it('returns no errors for valid config', () => {
    expect(validateFeeConfig({ markupPct: 1.5, fixedFeeUsdc: 0.5 })).toEqual({});
  });

  it('errors when markupPct < 0', () => {
    const errs = validateFeeConfig({ markupPct: -1, fixedFeeUsdc: 0 });
    expect(errs.markupPct).toBeTruthy();
  });

  it('errors when markupPct > 15', () => {
    const errs = validateFeeConfig({ markupPct: 16, fixedFeeUsdc: 0 });
    expect(errs.markupPct).toBeTruthy();
  });

  it('errors when fixedFeeUsdc < 0', () => {
    const errs = validateFeeConfig({ markupPct: 1, fixedFeeUsdc: -0.01 });
    expect(errs.fixedFeeUsdc).toBeTruthy();
  });

  it('allows markupPct = 0 and fixedFeeUsdc = 0', () => {
    expect(validateFeeConfig({ markupPct: 0, fixedFeeUsdc: 0 })).toEqual({});
  });

  it('allows markupPct = 15', () => {
    expect(validateFeeConfig({ markupPct: 15, fixedFeeUsdc: 0 })).toEqual({});
  });

  it('errors on NaN values', () => {
    const errs = validateFeeConfig({ markupPct: NaN, fixedFeeUsdc: NaN });
    expect(errs.markupPct).toBeTruthy();
    expect(errs.fixedFeeUsdc).toBeTruthy();
  });
});

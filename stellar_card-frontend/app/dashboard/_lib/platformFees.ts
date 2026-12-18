/** Platform fee and margin configuration types and math. */

export interface PlatformFeeConfig {
  /** Percentage markup applied to every order (0–15, e.g. 1.5 means 1.5%). */
  markupPct: number;
  /** Fixed per-order issuance fee in USDC (non-negative). */
  fixedFeeUsdc: number;
}

export const DEFAULT_FEE_CONFIG: PlatformFeeConfig = {
  markupPct: 1.5,
  fixedFeeUsdc: 0.5,
};

export const FEE_CONFIG_LIMITS = {
  markupPct: { min: 0, max: 15 },
  fixedFeeUsdc: { min: 0 },
} as const;

export interface FeePreviewRow {
  orderAmount: number;
  markupAmount: number;
  fixedFee: number;
  totalFee: number;
  totalCharged: number;
  effectivePct: number;
}

export const PREVIEW_ORDER_AMOUNTS = [10, 50, 100, 500] as const;

/** Calculates the full fee breakdown for a given order amount and config. */
export function calcFeeBreakdown(
  orderAmount: number,
  config: PlatformFeeConfig,
): FeePreviewRow {
  const markupAmount = (orderAmount * config.markupPct) / 100;
  const totalFee = markupAmount + config.fixedFeeUsdc;
  const totalCharged = orderAmount + totalFee;
  const effectivePct = orderAmount > 0 ? (totalFee / orderAmount) * 100 : 0;
  return {
    orderAmount,
    markupAmount,
    fixedFee: config.fixedFeeUsdc,
    totalFee,
    totalCharged,
    effectivePct,
  };
}

/** Validates a fee config and returns an error map (empty = valid). */
export function validateFeeConfig(config: PlatformFeeConfig): Record<string, string> {
  const errors: Record<string, string> = {};
  if (
    isNaN(config.markupPct) ||
    config.markupPct < FEE_CONFIG_LIMITS.markupPct.min ||
    config.markupPct > FEE_CONFIG_LIMITS.markupPct.max
  ) {
    errors.markupPct = `Markup must be between ${FEE_CONFIG_LIMITS.markupPct.min}% and ${FEE_CONFIG_LIMITS.markupPct.max}%`;
  }
  if (isNaN(config.fixedFeeUsdc) || config.fixedFeeUsdc < FEE_CONFIG_LIMITS.fixedFeeUsdc.min) {
    errors.fixedFeeUsdc = 'Fixed fee must be 0 or greater';
  }
  return errors;
}

export const FEE_CONFIG_STORAGE_KEY = 'stellar_card.platform_fee_config';

export function loadFeeConfig(): PlatformFeeConfig {
  try {
    const raw =
      typeof window !== 'undefined' ? window.localStorage.getItem(FEE_CONFIG_STORAGE_KEY) : null;
    if (raw) return { ...DEFAULT_FEE_CONFIG, ...JSON.parse(raw) };
  } catch {
    /* noop */
  }
  return { ...DEFAULT_FEE_CONFIG };
}

export function saveFeeConfig(config: PlatformFeeConfig): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(FEE_CONFIG_STORAGE_KEY, JSON.stringify(config));
  }
}

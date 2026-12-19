'use client';

// Spending limit progress bar with color-coded utilization and currency display.

import { formatUsd } from '../_lib/format';

export type LimitStatus = 'ok' | 'warning' | 'critical' | 'exceeded';

export interface SpendingLimitBarProps {
  /** Amount spent so far (in dollars). */
  spent: number;
  /** Total spending limit (in dollars). */
  limit: number;
  /** Optional authorized amount not yet settled. */
  authorized?: number;
}

export function getLimitStatus(spent: number, limit: number): LimitStatus {
  if (limit <= 0) return 'exceeded';
  const pct = ((spent + (0)) / limit) * 100;
  if (pct > 100) return 'exceeded';
  if (pct > 90) return 'critical';
  if (pct >= 70) return 'warning';
  return 'ok';
}

export function getBarColor(status: LimitStatus): string {
  switch (status) {
    case 'ok': return 'var(--green)';
    case 'warning': return 'var(--amber, #f59e0b)';
    case 'critical': return 'var(--red)';
    case 'exceeded': return 'var(--red)';
    default: return 'var(--green)';
  }
}

export function SpendingLimitBar({ spent, limit, authorized = 0 }: SpendingLimitBarProps) {
  const totalUsed = spent + authorized;
  const status = getLimitStatus(totalUsed, limit);
  const pct = limit > 0 ? Math.min((totalUsed / limit) * 100, 100) : 100;
  const remaining = limit - totalUsed;
  const color = getBarColor(status);

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Spending limit utilization"
      style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}
    >
      {/* Bar */}
      <div
        style={{
          height: 8,
          background: 'var(--surface-2)',
          borderRadius: 4,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: '100%',
            background: color,
            borderRadius: 4,
            transition: 'width 240ms',
          }}
        />
      </div>

      {/* Labels */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '0.72rem',
          color: 'var(--fg-dim)',
        }}
      >
        <span>
          {formatUsd(Math.max(remaining, 0))} remaining of {formatUsd(limit)} limit
        </span>
        {status === 'exceeded' && (
          <span style={{ color: 'var(--red)', fontWeight: 600 }}>Exceeded</span>
        )}
      </div>
    </div>
  );
}

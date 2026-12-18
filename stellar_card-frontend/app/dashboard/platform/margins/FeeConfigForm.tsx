'use client';

import { useEffect, useRef, useState } from 'react';
import { Card } from '../../_ui/Card';
import { Input } from '../../_ui/Input';
import { Button } from '../../_ui/Button';
import { useToast } from '../../_ui/Toast';
import {
  calcFeeBreakdown,
  loadFeeConfig,
  saveFeeConfig,
  validateFeeConfig,
  PREVIEW_ORDER_AMOUNTS,
  type PlatformFeeConfig,
} from '../../_lib/platformFees';

const TH: React.CSSProperties = {
  padding: '0.55rem 0.75rem',
  fontSize: '0.68rem',
  fontFamily: 'var(--font-mono)',
  fontWeight: 500,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  color: 'var(--fg-dim)',
  textAlign: 'right',
  whiteSpace: 'nowrap',
  borderBottom: '1px solid var(--border)',
};

const TH_LEFT: React.CSSProperties = { ...TH, textAlign: 'left' };

const TD: React.CSSProperties = {
  padding: '0.5rem 0.75rem',
  fontSize: '0.78rem',
  fontFamily: 'var(--font-mono)',
  color: 'var(--fg)',
  textAlign: 'right',
  borderBottom: '1px solid var(--border)',
  whiteSpace: 'nowrap',
};

const TD_LEFT: React.CSSProperties = { ...TD, textAlign: 'left' };

function fmt(n: number, decimals = 2): string {
  return `$${n.toFixed(decimals)}`;
}

export function FeeConfigForm() {
  const toast = useToast();
  const [saved, setSaved] = useState<PlatformFeeConfig>(() => loadFeeConfig());
  const [draft, setDraft] = useState<PlatformFeeConfig>(() => loadFeeConfig());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const isDirty =
    draft.markupPct !== saved.markupPct || draft.fixedFeeUsdc !== saved.fixedFeeUsdc;

  // Keep local state in sync when first mounted (SSR-safe)
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      const cfg = loadFeeConfig();
      setSaved(cfg);
      setDraft(cfg);
    }
  }, []);

  function handleMarkup(raw: string) {
    const val = parseFloat(raw);
    setDraft((d) => ({ ...d, markupPct: isNaN(val) ? 0 : val }));
    setErrors((e) => ({ ...e, markupPct: '' }));
  }

  function handleFixed(raw: string) {
    const val = parseFloat(raw);
    setDraft((d) => ({ ...d, fixedFeeUsdc: isNaN(val) ? 0 : val }));
    setErrors((e) => ({ ...e, fixedFeeUsdc: '' }));
  }

  function handleSave() {
    const errs = validateFeeConfig(draft);
    if (Object.values(errs).some(Boolean)) {
      setErrors(errs);
      return;
    }
    saveFeeConfig(draft);
    setSaved(draft);
    setErrors({});
    toast.push('Fee configuration saved', 'success');
  }

  const previewRows = PREVIEW_ORDER_AMOUNTS.map((amt) => calcFeeBreakdown(amt, draft));

  return (
    <Card>
      <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border)' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            marginBottom: '0.25rem',
          }}
        >
          <span
            style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--fg)', letterSpacing: '0.01em' }}
          >
            Fee &amp; Margin Configuration
          </span>
          {isDirty && (
            <span
              style={{
                fontSize: '0.65rem',
                fontFamily: 'var(--font-mono)',
                background: 'var(--yellow-dim, rgba(234,179,8,0.15))',
                color: 'var(--yellow, #eab308)',
                borderRadius: 4,
                padding: '0.1rem 0.4rem',
                letterSpacing: '0.04em',
              }}
            >
              unsaved changes
            </span>
          )}
        </div>
        <p style={{ fontSize: '0.72rem', color: 'var(--fg-dim)', margin: 0 }}>
          Set the platform markup percentage and fixed issuance fee applied to every order.
        </p>
      </div>

      {/* Inputs */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1rem',
          padding: '1rem 1.25rem',
        }}
      >
        {/* Markup % */}
        <div>
          <label
            htmlFor="markup-pct"
            style={{
              display: 'block',
              fontSize: '0.68rem',
              fontFamily: 'var(--font-mono)',
              color: 'var(--fg-dim)',
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              marginBottom: '0.35rem',
            }}
          >
            Markup Percentage
          </label>
          <Input
            id="markup-pct"
            type="number"
            min={0}
            max={15}
            step={0.1}
            value={draft.markupPct}
            onChange={(e) => handleMarkup(e.target.value)}
            suffix="%"
            aria-label="Markup percentage"
            aria-invalid={!!errors.markupPct}
            aria-describedby={errors.markupPct ? 'markup-pct-error' : undefined}
          />
          {errors.markupPct && (
            <p
              id="markup-pct-error"
              style={{ fontSize: '0.68rem', color: 'var(--red)', marginTop: '0.3rem' }}
            >
              {errors.markupPct}
            </p>
          )}
          <p style={{ fontSize: '0.68rem', color: 'var(--fg-dim)', marginTop: '0.3rem' }}>
            0 – 15%
          </p>
        </div>

        {/* Fixed fee */}
        <div>
          <label
            htmlFor="fixed-fee"
            style={{
              display: 'block',
              fontSize: '0.68rem',
              fontFamily: 'var(--font-mono)',
              color: 'var(--fg-dim)',
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              marginBottom: '0.35rem',
            }}
          >
            Fixed Issuance Fee
          </label>
          <Input
            id="fixed-fee"
            type="number"
            min={0}
            step={0.01}
            value={draft.fixedFeeUsdc}
            onChange={(e) => handleFixed(e.target.value)}
            prefix="$"
            suffix="USDC"
            aria-label="Fixed issuance fee in USDC"
            aria-invalid={!!errors.fixedFeeUsdc}
            aria-describedby={errors.fixedFeeUsdc ? 'fixed-fee-error' : undefined}
          />
          {errors.fixedFeeUsdc && (
            <p
              id="fixed-fee-error"
              style={{ fontSize: '0.68rem', color: 'var(--red)', marginTop: '0.3rem' }}
            >
              {errors.fixedFeeUsdc}
            </p>
          )}
          <p style={{ fontSize: '0.68rem', color: 'var(--fg-dim)', marginTop: '0.3rem' }}>
            Per-order fixed fee in USDC
          </p>
        </div>
      </div>

      {/* Live preview calculator */}
      <div style={{ borderTop: '1px solid var(--border)', padding: '0.75rem 1.25rem 0' }}>
        <p
          style={{
            fontSize: '0.68rem',
            fontFamily: 'var(--font-mono)',
            color: 'var(--fg-dim)',
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
            marginBottom: '0.5rem',
          }}
        >
          Live Preview
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 560 }}>
            <thead>
              <tr>
                <th style={TH_LEFT}>Order Amount</th>
                <th style={TH}>Markup</th>
                <th style={TH}>Fixed Fee</th>
                <th style={TH}>Total Fee</th>
                <th style={TH}>Customer Pays</th>
                <th style={TH}>Effective %</th>
              </tr>
            </thead>
            <tbody>
              {previewRows.map((row) => (
                <tr key={row.orderAmount}>
                  <td style={TD_LEFT}>{fmt(row.orderAmount)}</td>
                  <td style={TD}>{fmt(row.markupAmount)}</td>
                  <td style={TD}>{fmt(row.fixedFee)}</td>
                  <td style={{ ...TD, color: 'var(--accent)' }}>{fmt(row.totalFee)}</td>
                  <td style={TD}>{fmt(row.totalCharged)}</td>
                  <td style={{ ...TD, color: 'var(--fg-dim)' }}>{row.effectivePct.toFixed(2)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Save */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          padding: '0.75rem 1.25rem',
          borderTop: '1px solid var(--border)',
        }}
      >
        <Button onClick={handleSave} disabled={!isDirty}>
          Save Configuration
        </Button>
      </div>
    </Card>
  );
}

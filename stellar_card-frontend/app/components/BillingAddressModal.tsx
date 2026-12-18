'use client';

import { useCallback, useMemo, useState } from 'react';

export type BillingAddress = {
  street?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
  country?: string | null;
};

export type BillingAddressModalProps = {
  address: BillingAddress;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};

const ISO_FLAG_OFFSET = 0x1f1e6;
const ISO_A = 'A'.charCodeAt(0);
const ISO_Z = 'Z'.charCodeAt(0);

/** Build a regional-indicator flag emoji from a 2-letter ISO country code. */
export function isoCountryFlag(country?: string | null): string {
  const code = (country ?? '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return '';
  const first = code.charCodeAt(0);
  const second = code.charCodeAt(1);
  if (first < ISO_A || first > ISO_Z || second < ISO_A || second > ISO_Z) return '';
  return String.fromCodePoint(
    ISO_FLAG_OFFSET + (first - ISO_A),
    ISO_FLAG_OFFSET + (second - ISO_A)
  );
}

/** Format a postal/ZIP code for display (handles US ZIP+4 and alphanumeric). */
export function formatPostalCode(zip?: string | null, country?: string | null): string {
  const raw = (zip ?? '').trim();
  if (!raw) return '';
  const cc = (country ?? '').trim().toUpperCase();
  if (cc === 'US' || cc === 'USA' || cc === 'UNITED STATES') {
    const m = /^(\d{5})(\d{4})?$/.exec(raw.replace(/\s+/g, ''));
    if (m) return m[2] ? `${m[1]}-${m[2]}` : m[1];
    return raw.toUpperCase();
  }
  // UK / CA-style: insert a space before the trailing 3 alphanumerics.
  const ca = /^([A-Za-z]\d[A-Za-z])\s*(\d[A-Za-z]\d)$/.exec(raw);
  if (ca) return `${ca[1].toUpperCase()} ${ca[2].toUpperCase()}`;
  const uk = /^([A-Za-z]{1,2}\d[A-Za-z\d]?)\s*(\d[A-Za-z]{2})$/.exec(raw);
  if (uk) return `${uk[1].toUpperCase()} ${uk[2].toUpperCase()}`;
  return raw;
}

/** Full one-line address used by the copy-full-address action. */
export function formatFullAddress(address: BillingAddress): string {
  const parts = [
    address.street?.trim(),
    address.city?.trim(),
    address.state?.trim(),
    formatPostalCode(address.zip, address.country),
    address.country?.trim(),
  ].filter((p): p is string => Boolean(p));
  return parts.join(', ');
}

function useCopy() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copy = useCallback(async (key: string, text: string) => {
    if (!text || typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      return false;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 1800);
      return true;
    } catch {
      return false;
    }
  }, []);
  return { copiedKey, copy };
}

/**
 * Billing address display for AVS (Address Verification Service).
 * Collapsible panel with per-field copy, ISO country flag, and graceful
 * handling of missing / international address formats.
 */
export function BillingAddressModal({
  address,
  open: controlledOpen,
  onOpenChange,
  className,
}: BillingAddressModalProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : uncontrolledOpen;

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange]
  );

  const { copiedKey, copy } = useCopy();
  const street = address.street?.trim() || '';
  const zip = formatPostalCode(address.zip, address.country);
  const fullAddress = formatFullAddress(address);
  const flag = isoCountryFlag(address.country);
  const hasAny = Boolean(fullAddress);

  const rows = useMemo(
    () => [
      { key: 'street', label: 'Street', value: street, copyable: true },
      { key: 'city', label: 'City', value: address.city?.trim() || '' },
      { key: 'state', label: 'State', value: address.state?.trim() || '' },
      { key: 'zip', label: 'ZIP', value: zip, copyable: true },
      { key: 'country', label: 'Country', value: address.country?.trim() || '' },
    ],
    [street, zip, address.city, address.state, address.country]
  );

  return (
    <div className={`bam-root${className ? ` ${className}` : ''}`}>
      <button
        type="button"
        className="bam-toggle"
        aria-expanded={open}
        aria-controls="bam-panel"
        onClick={() => setOpen(!open)}
      >
        Billing Address
        <span className="bam-caret" aria-hidden>
          {open ? '▴' : '▾'}
        </span>
      </button>

      {open && (
        <div
          id="bam-panel"
          className="bam-panel"
          role="dialog"
          aria-label="Billing address details"
        >
          {!hasAny && <p className="bam-empty">No billing address on file.</p>}

          {hasAny && (
            <>
              <ul className="bam-rows">
                {rows.map((row) => (
                  <li key={row.key} className="bam-row">
                    <span className="bam-label">{row.label}</span>
                    <span className="bam-value" data-testid={`bam-${row.key}`}>
                      {row.key === 'country' && flag ? (
                        <>
                          <span className="bam-flag" aria-hidden>
                            {flag}
                          </span>{' '}
                          {row.value || '—'}
                        </>
                      ) : (
                        row.value || '—'
                      )}
                    </span>
                    {row.copyable && row.value ? (
                      <button
                        type="button"
                        className="bam-copy"
                        onClick={() => copy(row.key, row.value)}
                        aria-label={`Copy ${row.label.toLowerCase()}`}
                      >
                        {copiedKey === row.key ? 'Copied' : 'Copy'}
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>

              <button
                type="button"
                className="bam-copy bam-copy-full"
                onClick={() => copy('full', fullAddress)}
                aria-label="Copy full billing address"
              >
                {copiedKey === 'full' ? 'Copied full address' : 'Copy full address'}
              </button>
            </>
          )}
        </div>
      )}

      <style>{`
        .bam-root {
          font-family: var(--font-body, system-ui, sans-serif);
          color: inherit;
        }
        .bam-toggle {
          appearance: none;
          background: transparent;
          border: 1px solid rgba(255, 255, 255, 0.18);
          border-radius: 0.55rem;
          color: inherit;
          padding: 0.55rem 0.9rem;
          font-size: 0.9rem;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 0.55rem;
        }
        .bam-toggle:focus-visible,
        .bam-copy:focus-visible {
          outline: 2px solid #7cf5d0;
          outline-offset: 2px;
        }
        .bam-caret {
          opacity: 0.7;
          font-size: 0.75rem;
        }
        .bam-panel {
          margin-top: 0.65rem;
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 0.75rem;
          padding: 0.85rem 1rem;
          background: rgba(255, 255, 255, 0.04);
          max-width: 26rem;
        }
        .bam-empty {
          margin: 0;
          opacity: 0.7;
          font-size: 0.9rem;
        }
        .bam-rows {
          list-style: none;
          margin: 0;
          padding: 0;
          display: grid;
          gap: 0.55rem;
        }
        .bam-row {
          display: grid;
          grid-template-columns: 5.5rem 1fr auto;
          gap: 0.65rem;
          align-items: center;
          font-size: 0.9rem;
        }
        .bam-label {
          opacity: 0.65;
          font-size: 0.72rem;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        .bam-value {
          word-break: break-word;
        }
        .bam-flag {
          font-size: 1.05rem;
        }
        .bam-copy {
          appearance: none;
          border: 1px solid rgba(255, 255, 255, 0.18);
          background: rgba(255, 255, 255, 0.08);
          color: inherit;
          border-radius: 0.45rem;
          padding: 0.28rem 0.55rem;
          font-size: 0.72rem;
          cursor: pointer;
          white-space: nowrap;
        }
        .bam-copy-full {
          margin-top: 0.85rem;
          width: 100%;
          padding: 0.5rem 0.75rem;
          font-size: 0.82rem;
        }
      `}</style>
    </div>
  );
}

export default BillingAddressModal;

'use client';

// Clipboard button with a temporary "Copied to clipboard" tooltip.
// Used for long hex hashes and UUIDs in table views.

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

export function CopyButton({
  value,
  label = 'Copy',
  copiedLabel = 'Copied to clipboard',
  children,
}: {
  /** Full un-truncated string copied to the clipboard. */
  value: string;
  label?: string;
  copiedLabel?: string;
  children?: ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Clipboard unavailable — still show feedback so the control is predictable.
    }
    setCopied(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), 1500);
  }, [value]);

  return (
    <span style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          void copy();
        }}
        aria-label={label}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          padding: '0.15rem 0.35rem',
          border: 'none',
          background: 'transparent',
          color: 'var(--fg-dim)',
          cursor: 'pointer',
          borderRadius: 4,
          fontSize: 'inherit',
          fontFamily: 'inherit',
        }}
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="9" y="9" width="13" height="13" rx="2" />
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
        {children}
      </button>
      {copied && (
        <span
          role="status"
          aria-live="polite"
          style={{
            position: 'absolute',
            left: '50%',
            bottom: '100%',
            transform: 'translateX(-50%)',
            whiteSpace: 'nowrap',
            background: 'var(--surface)',
            border: '1px solid var(--green-border)',
            color: 'var(--green)',
            fontSize: '0.65rem',
            padding: '0.25rem 0.45rem',
            borderRadius: 4,
            zIndex: 50,
            pointerEvents: 'none',
          }}
        >
          {copiedLabel}
        </span>
      )}
    </span>
  );
}

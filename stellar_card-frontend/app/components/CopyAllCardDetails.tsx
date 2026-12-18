'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  copyCardDetails,
  formatCardDetails,
  type CardDetails,
} from './copyCardDetails';

export type CopyAllCardDetailsProps = {
  details: CardDetails;
  /** How long the confirmation toast stays visible (ms). */
  toastDurationMs?: number;
  className?: string;
};

/**
 * 'Copy Full Details' button that copies Card | Exp | CVV as one
 * checkout-friendly string and shows a confirmation toast.
 */
export function CopyAllCardDetails({
  details,
  toastDurationMs = 2500,
  className,
}: CopyAllCardDetailsProps) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const onCopy = useCallback(async () => {
    const ok = await copyCardDetails(details);
    setStatus(ok ? 'copied' : 'error');
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setStatus('idle'), toastDurationMs);
  }, [details, toastDurationMs]);

  return (
    <div className={`cacd-root${className ? ` ${className}` : ''}`}>
      <button
        type="button"
        className="cacd-btn"
        onClick={onCopy}
        aria-label="Copy full card details"
      >
        Copy Full Details
      </button>
      <div
        className={`cacd-toast cacd-${status}`}
        role="status"
        aria-live="polite"
        data-testid="copy-toast"
      >
        {status === 'copied' && 'Card details copied'}
        {status === 'error' && 'Could not copy card details'}
      </div>
      <span className="cacd-sr-only">{formatCardDetails(details)}</span>
      <style>{`
        .cacd-root {
          position: relative;
          display: inline-flex;
          flex-direction: column;
          gap: 0.4rem;
          font-family: var(--font-body, system-ui, sans-serif);
        }
        .cacd-btn {
          appearance: none;
          border: 1px solid rgba(255, 255, 255, 0.22);
          background: rgba(255, 255, 255, 0.1);
          color: inherit;
          border-radius: 0.65rem;
          padding: 0.55rem 1rem;
          font-size: 0.85rem;
          letter-spacing: 0.04em;
          cursor: pointer;
        }
        .cacd-btn:focus-visible {
          outline: 2px solid #7cf5d0;
          outline-offset: 2px;
        }
        .cacd-toast {
          min-height: 1.1rem;
          font-size: 0.75rem;
          letter-spacing: 0.03em;
          opacity: 0;
          transition: opacity 160ms ease;
        }
        .cacd-toast.cacd-copied {
          opacity: 1;
          color: #7cf5d0;
        }
        .cacd-toast.cacd-error {
          opacity: 1;
          color: #ff8f8f;
        }
        .cacd-sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border: 0;
        }
      `}</style>
    </div>
  );
}

export default CopyAllCardDetails;

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type VirtualCard3DProps = {
  cardholderName?: string;
  maskedPan?: string;
  expiry?: string;
  networkLabel?: string;
  issuerName?: string;
  className?: string;
};

function prefersReducedMotion() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Interactive 3D virtual card that flips between front (PAN, Expiry, Logo)
 * and back (CVV, Magstripe, Support) using CSS 3D transforms.
 */
export function VirtualCard3D({
  cardholderName = 'YOUR AGENT',
  maskedPan = '4242 •••• •••• 7890',
  expiry = '12/28',
  networkLabel = 'Stellar',
  issuerName = 'Stellar_Card',
  className,
}: VirtualCard3DProps) {
  const [flipped, setFlipped] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setReduceMotion(prefersReducedMotion());
  }, []);

  const toggleFlip = useCallback(() => {
    setFlipped((f) => !f);
  }, []);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleFlip();
      }
    },
    [toggleFlip]
  );

  const duration = reduceMotion ? '0s' : '0.6s';

  return (
    <div className={`vc3d-root${className ? ` ${className}` : ''}`}>
      <div
        ref={cardRef}
        className={`vc3d-scene${flipped ? ' is-flipped' : ''}`}
        role="button"
        tabIndex={0}
        aria-label={`${flipped ? 'Back' : 'Front'} of virtual card. Activate to flip.`}
        aria-pressed={flipped}
        onClick={toggleFlip}
        onKeyDown={onKeyDown}
        style={{ ['--vc3d-duration' as string]: duration }}
      >
        <div className="vc3d-card">
          {/* Front: masked PAN, expiry, cardholder, network logo */}
          <div className="vc3d-face vc3d-front" aria-hidden={flipped}>
            <div className="vc3d-topline">
              <span className="vc3d-network" aria-label={networkLabel}>
                {networkLabel}
              </span>
              <span className="vc3d-chip" aria-hidden />
            </div>
            <div className="vc3d-pan">{maskedPan}</div>
            <div className="vc3d-bottomline">
              <div>
                <span className="vc3d-label">Cardholder</span>
                <div className="vc3d-name">{cardholderName}</div>
              </div>
              <div>
                <span className="vc3d-label">Valid Thru</span>
                <div className="vc3d-expiry">{expiry}</div>
              </div>
            </div>
          </div>

          {/* Back: magstripe, signature strip, CVV box, issuer text */}
          <div className="vc3d-face vc3d-back" aria-hidden={!flipped}>
            <div className="vc3d-magstripe" aria-hidden />
            <div className="vc3d-signature">
              <span className="vc3d-signature-label">Authorized Signature</span>
            </div>
            <div className="vc3d-backrow">
              <div className="vc3d-cvv-box">
                <span className="vc3d-label">CVV</span>
                <div className="vc3d-cvv">•••</div>
              </div>
              <div className="vc3d-issuer">{issuerName}</div>
            </div>
          </div>
        </div>
      </div>

      <button type="button" className="vc3d-flip-btn" onClick={toggleFlip}>
        {flipped ? 'Show Front' : 'Flip Card'}
      </button>

      <style>{`
        .vc3d-root {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 1rem;
          perspective: 1200px;
          font-family: var(--font-body, system-ui, sans-serif);
        }
        .vc3d-scene {
          width: min(84vw, 22rem);
          aspect-ratio: 0.64;
          cursor: pointer;
          transform-style: preserve-3d;
          transition: transform var(--vc3d-duration, 0.6s) cubic-bezier(0.4, 0.2, 0.2, 1);
          transform: rotateY(0deg);
        }
        .vc3d-scene.is-flipped {
          transform: rotateY(180deg);
        }
        .vc3d-card {
          position: relative;
          width: 100%;
          height: 100%;
          transform-style: preserve-3d;
        }
        .vc3d-face {
          position: absolute;
          inset: 0;
          border-radius: 1.25rem;
          padding: 1.25rem;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
          background:
            linear-gradient(145deg, rgba(255, 255, 255, 0.1), transparent 40%),
            linear-gradient(160deg, #1a1a2e, #0d0d14 60%, #1a1220);
          border: 1px solid rgba(255, 255, 255, 0.14);
          box-shadow: 0 1.5rem 3rem rgba(0, 0, 0, 0.45);
          color: #f5f1e8;
        }
        .vc3d-back {
          transform: rotateY(180deg);
        }
        .vc3d-topline {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .vc3d-network {
          font-size: 0.85rem;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          font-weight: 600;
          opacity: 0.9;
        }
        .vc3d-chip {
          width: 2.4rem;
          height: 1.8rem;
          border-radius: 0.45rem;
          background: linear-gradient(135deg, #f5d78e, #c9a227);
          box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.15);
        }
        .vc3d-pan {
          font-family: var(--font-mono, ui-monospace, monospace);
          font-size: clamp(1rem, 3.5vw, 1.25rem);
          letter-spacing: 0.16em;
        }
        .vc3d-bottomline {
          display: flex;
          justify-content: space-between;
          gap: 1rem;
        }
        .vc3d-label {
          display: block;
          font-size: 0.58rem;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          opacity: 0.6;
          margin-bottom: 0.25rem;
        }
        .vc3d-name,
        .vc3d-expiry {
          font-size: 0.85rem;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        .vc3d-magstripe {
          height: 2.6rem;
          margin: -1.25rem -1.25rem 0;
          background: #0a0a0a;
          border-radius: 1.25rem 1.25rem 0 0;
        }
        .vc3d-signature {
          background: repeating-linear-gradient(
            90deg,
            rgba(255, 255, 255, 0.75) 0 8px,
            rgba(255, 255, 255, 0.55) 8px 16px
          );
          height: 2.4rem;
          border-radius: 0.35rem;
          display: flex;
          align-items: center;
          padding: 0 0.6rem;
          margin: 0.75rem 0;
        }
        .vc3d-signature-label {
          font-size: 0.55rem;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #222;
          opacity: 0.7;
        }
        .vc3d-backrow {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
        }
        .vc3d-cvv-box {
          background: #fff;
          color: #111;
          border-radius: 0.35rem;
          padding: 0.45rem 0.75rem;
          min-width: 4.5rem;
        }
        .vc3d-cvv-box .vc3d-label {
          color: #555;
          opacity: 1;
        }
        .vc3d-cvv {
          font-family: var(--font-mono, ui-monospace, monospace);
          font-size: 1rem;
          letter-spacing: 0.2em;
        }
        .vc3d-issuer {
          font-size: 0.65rem;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          opacity: 0.65;
          text-align: right;
        }
        .vc3d-flip-btn {
          appearance: none;
          border: 1px solid rgba(255, 255, 255, 0.2);
          background: rgba(255, 255, 255, 0.08);
          color: inherit;
          border-radius: 999px;
          padding: 0.55rem 1.25rem;
          font-size: 0.85rem;
          letter-spacing: 0.06em;
          cursor: pointer;
        }
        .vc3d-flip-btn:focus-visible {
          outline: 2px solid #7cf5d0;
          outline-offset: 2px;
        }
        .vc3d-scene:focus-visible {
          outline: 2px solid #7cf5d0;
          outline-offset: 4px;
        }
        @media (prefers-reduced-motion: reduce) {
          .vc3d-scene {
            transition: none;
          }
        }
      `}</style>
    </div>
  );
}

export default VirtualCard3D;

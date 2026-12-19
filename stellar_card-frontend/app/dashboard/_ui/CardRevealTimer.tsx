'use client';

// Auto-obscuring card reveal with 60-second countdown and manual controls.

import { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from './Button';

const DEFAULT_DURATION = 60;
const EXTEND_AMOUNT = 30;

export interface CardRevealTimerProps {
  /** Masked card number (e.g. "**** **** **** 1234"). */
  maskedPan: string;
  /** Full card number — shown only while revealed. */
  pan: string;
  /** Masked CVV (e.g. "***"). */
  maskedCvv: string;
  /** Full CVV — shown only while revealed. */
  cvv: string;
  /** Called when the timer expires and the card re-masks. */
  onExpire?: () => void;
}

export function CardRevealTimer({
  maskedPan,
  pan,
  maskedCvv,
  cvv,
  onExpire,
}: CardRevealTimerProps) {
  const [revealed, setRevealed] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(DEFAULT_DURATION);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const mask = useCallback(() => {
    setRevealed(false);
    setSecondsLeft(DEFAULT_DURATION);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    onExpire?.();
  }, [onExpire]);

  const startTimer = useCallback((duration: number) => {
    setSecondsLeft(duration);
    setRevealed(true);
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }
          mask();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [mask]);

  const handleReveal = useCallback(() => {
    startTimer(DEFAULT_DURATION);
  }, [startTimer]);

  const handleExtend = useCallback(() => {
    setSecondsLeft((prev) => prev + EXTEND_AMOUNT);
  }, []);

  const handleHide = useCallback(() => {
    mask();
  }, [mask]);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const pct = (secondsLeft / (DEFAULT_DURATION + EXTEND_AMOUNT)) * 100;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      {/* Card number display */}
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
        <span style={{ color: 'var(--fg-dim)', fontSize: '0.72rem' }}>Card Number</span>
        <div data-testid="pan-display">{revealed ? pan : maskedPan}</div>
      </div>

      {/* CVV display */}
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
        <span style={{ color: 'var(--fg-dim)', fontSize: '0.72rem' }}>CVV</span>
        <div data-testid="cvv-display">{revealed ? cvv : maskedCvv}</div>
      </div>

      {/* Countdown bar and controls */}
      {revealed ? (
        <>
          {/* Countdown progress bar */}
          <div
            role="progressbar"
            aria-valuenow={secondsLeft}
            aria-valuemin={0}
            aria-valuemax={DEFAULT_DURATION + EXTEND_AMOUNT}
            aria-label="Reveal countdown"
            style={{
              height: 4,
              background: 'var(--surface-2)',
              borderRadius: 2,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${pct}%`,
                height: '100%',
                background: secondsLeft <= 10 ? 'var(--red)' : 'var(--green)',
                transition: 'width 1s linear',
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--fg-dim)', fontFamily: 'var(--font-mono)' }}>
              {secondsLeft}s
            </span>
            <Button variant="ghost" size="sm" onClick={handleExtend}>
              Extend time (+30s)
            </Button>
            <Button variant="secondary" size="sm" onClick={handleHide}>
              Hide now
            </Button>
          </div>
        </>
      ) : (
        <Button variant="primary" size="sm" onClick={handleReveal}>
          Reveal Details
        </Button>
      )}
    </div>
  );
}

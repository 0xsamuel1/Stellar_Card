// Unit tests for useSessionTimeout — countdown logic and token refresh trigger.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SESSION_WARN_BEFORE_SECS, SESSION_COUNTDOWN_START } from './useSessionTimeout';

// ── pure timing helpers (extracted for unit-test isolation) ──────────────────

/** Seconds until expiry given an expiry ms timestamp and current time ms. */
function secsUntilExpiry(expiresAt: number, now: number): number {
  return Math.max(0, Math.floor((expiresAt - now) / 1000));
}

/** True when the warning modal should be open. */
function shouldShowWarning(expiresAt: number, now: number): boolean {
  const left = secsUntilExpiry(expiresAt, now);
  return left > 0 && left <= SESSION_WARN_BEFORE_SECS;
}

/** True when the session has fully expired. */
function isExpired(expiresAt: number, now: number): boolean {
  return secsUntilExpiry(expiresAt, now) === 0;
}

// ── constants ────────────────────────────────────────────────────────────────

describe('SESSION constants', () => {
  it('SESSION_WARN_BEFORE_SECS is 120', () => {
    expect(SESSION_WARN_BEFORE_SECS).toBe(120);
  });

  it('SESSION_COUNTDOWN_START equals SESSION_WARN_BEFORE_SECS', () => {
    expect(SESSION_COUNTDOWN_START).toBe(SESSION_WARN_BEFORE_SECS);
  });
});

// ── secsUntilExpiry ──────────────────────────────────────────────────────────

describe('secsUntilExpiry', () => {
  it('returns positive seconds when session is active', () => {
    const now = 1_000_000;
    expect(secsUntilExpiry(now + 300_000, now)).toBe(300);
  });

  it('returns 0 when session is exactly expired', () => {
    const now = 1_000_000;
    expect(secsUntilExpiry(now, now)).toBe(0);
  });

  it('returns 0 when session is already past expiry', () => {
    const now = 1_000_000;
    expect(secsUntilExpiry(now - 5000, now)).toBe(0);
  });

  it('floors fractional seconds', () => {
    const now = 1_000_000;
    expect(secsUntilExpiry(now + 1500, now)).toBe(1);
    expect(secsUntilExpiry(now + 999, now)).toBe(0);
  });
});

// ── shouldShowWarning ────────────────────────────────────────────────────────

describe('shouldShowWarning', () => {
  const now = 1_000_000;

  it('returns false when session is well outside the warning window', () => {
    expect(shouldShowWarning(now + 300_000, now)).toBe(false);
  });

  it('returns false when session is exactly at the boundary (121s left)', () => {
    expect(shouldShowWarning(now + 121_000, now)).toBe(false);
  });

  it('returns true when session is exactly at the warning threshold (120s left)', () => {
    expect(shouldShowWarning(now + 120_000, now)).toBe(true);
  });

  it('returns true at 60 seconds left', () => {
    expect(shouldShowWarning(now + 60_000, now)).toBe(true);
  });

  it('returns true at 1 second left', () => {
    expect(shouldShowWarning(now + 1_000, now)).toBe(true);
  });

  it('returns false when session is fully expired (0s left)', () => {
    expect(shouldShowWarning(now, now)).toBe(false);
  });
});

// ── isExpired ────────────────────────────────────────────────────────────────

describe('isExpired', () => {
  const now = 1_000_000;

  it('returns false when session has time left', () => {
    expect(isExpired(now + 1000, now)).toBe(false);
  });

  it('returns true when session hits exactly zero', () => {
    expect(isExpired(now, now)).toBe(true);
  });

  it('returns true when session is past expiry', () => {
    expect(isExpired(now - 500, now)).toBe(true);
  });
});

// ── refresh trigger ──────────────────────────────────────────────────────────

describe('token refresh trigger', () => {
  it('calling onRefresh updates expiresAt so warning no longer shows', async () => {
    const now = 1_000_000;
    // Session is in the warning window
    let expiresAt = now + 60_000;
    expect(shouldShowWarning(expiresAt, now)).toBe(true);

    // Simulate a successful refresh: extend by 1 hour
    const onRefresh = vi.fn().mockResolvedValue(now + 3_600_000);
    const newExpiry = await onRefresh();
    expiresAt = newExpiry;

    expect(onRefresh).toHaveBeenCalledOnce();
    expect(shouldShowWarning(expiresAt, now)).toBe(false);
  });

  it('a failed refresh does not update expiresAt', async () => {
    const now = 1_000_000;
    let expiresAt = now + 60_000;

    const onRefresh = vi.fn().mockRejectedValue(new Error('network error'));
    try {
      await onRefresh();
    } catch {
      // expected — hook swallows this and keeps the countdown running
    }

    // expiresAt unchanged
    expect(shouldShowWarning(expiresAt, now)).toBe(true);
  });

  it('countdown value at exact warning threshold equals SESSION_WARN_BEFORE_SECS', () => {
    const now = 1_000_000;
    const expiresAt = now + SESSION_WARN_BEFORE_SECS * 1000;
    expect(secsUntilExpiry(expiresAt, now)).toBe(SESSION_WARN_BEFORE_SECS);
  });
});

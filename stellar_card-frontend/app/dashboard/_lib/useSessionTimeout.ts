'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/** How many seconds before expiry to show the warning modal. */
export const SESSION_WARN_BEFORE_SECS = 120;

/** Countdown starts at this value (matches SESSION_WARN_BEFORE_SECS). */
export const SESSION_COUNTDOWN_START = SESSION_WARN_BEFORE_SECS;

export interface SessionTimeoutState {
  /** Whether the warning modal should be shown. */
  showWarning: boolean;
  /** Seconds remaining in the countdown (0–120). */
  secondsLeft: number;
  /** Call when the user clicks "Stay Logged In". */
  onStayLoggedIn: () => void;
}

interface Options {
  /**
   * Session expiry as a ms timestamp (Date.now() scale).  When this is
   * less than SESSION_WARN_BEFORE_SECS seconds in the future the modal
   * is opened immediately.
   */
  expiresAt: number;
  /**
   * Called when the user clicks "Stay Logged In".  Should call the
   * /api/auth/me refresh endpoint and return the new expiry as a ms
   * timestamp, or throw on failure.
   */
  onRefresh: () => Promise<number>;
  /**
   * Called when the countdown reaches zero.  Typically redirects to
   * /api/auth/login.
   */
  onExpired: () => void;
  /**
   * Activity events that reset the idle timer.  Defaults to
   * ['mousemove', 'keydown', 'click', 'touchstart'].
   */
  activityEvents?: ReadonlyArray<string>;
}

/**
 * Tracks JWT session expiry and idle user activity.  Opens a warning
 * modal 2 minutes before the session expires; "Stay Logged In" calls
 * the /api/auth/me refresh endpoint; countdown reaching zero calls
 * onExpired (which should redirect to the login page).
 */
export function useSessionTimeout({
  expiresAt,
  onRefresh,
  onExpired,
  activityEvents = ['mousemove', 'keydown', 'click', 'touchstart'],
}: Options): SessionTimeoutState {
  const [showWarning, setShowWarning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(SESSION_COUNTDOWN_START);

  // Keep mutable refs so timer callbacks always see the latest values
  // without needing to be re-registered.
  const expiresAtRef = useRef(expiresAt);
  expiresAtRef.current = expiresAt;

  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;

  const onExpiredRef = useRef(onExpired);
  onExpiredRef.current = onExpired;

  const showWarningRef = useRef(showWarning);
  showWarningRef.current = showWarning;

  // -------------------------------------------------------------------------
  // Activity tracking — record the last time the user interacted so
  // that the idle check knows whether to show the warning.
  // -------------------------------------------------------------------------
  const lastActivityRef = useRef(Date.now());

  useEffect(() => {
    function onActivity() {
      lastActivityRef.current = Date.now();
    }
    for (const ev of activityEvents) {
      window.addEventListener(ev, onActivity, { passive: true });
    }
    return () => {
      for (const ev of activityEvents) {
        window.removeEventListener(ev, onActivity);
      }
    };
  }, [activityEvents]);

  // -------------------------------------------------------------------------
  // Main expiry-check loop — runs every second, checks if we're within
  // SESSION_WARN_BEFORE_SECS of expiry.
  // -------------------------------------------------------------------------
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      const secsLeft = Math.max(0, Math.floor((expiresAtRef.current - now) / 1000));

      if (secsLeft <= SESSION_WARN_BEFORE_SECS) {
        if (secsLeft === 0) {
          setShowWarning(false);
          onExpiredRef.current();
          return;
        }
        setShowWarning(true);
        setSecondsLeft(secsLeft);
      } else {
        // Still well inside the session — dismiss any stale warning.
        if (showWarningRef.current) {
          setShowWarning(false);
          setSecondsLeft(SESSION_COUNTDOWN_START);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // -------------------------------------------------------------------------
  // "Stay Logged In" handler — calls the refresh endpoint, updates the
  // expiry ref, and hides the modal.
  // -------------------------------------------------------------------------
  const onStayLoggedIn = useCallback(async () => {
    try {
      const newExpiry = await onRefreshRef.current();
      expiresAtRef.current = newExpiry;
      setShowWarning(false);
      setSecondsLeft(SESSION_COUNTDOWN_START);
    } catch {
      // Refresh failed — the countdown keeps running; the user will be
      // redirected when it hits zero.
    }
  }, []);

  return { showWarning, secondsLeft, onStayLoggedIn };
}

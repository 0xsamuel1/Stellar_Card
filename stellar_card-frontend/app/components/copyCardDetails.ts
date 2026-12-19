/**
 * Copy-all-card-details helpers.
 * Formats card number, expiration, and CVV into a single checkout-friendly
 * string and copies it to the clipboard, with an optional 90s purge.
 */

export type CardDetails = {
  cardNumber: string;
  expiry: string;
  cvv: string;
};

const CLIPBOARD_PURGE_MS = 90_000;

/** Format details as `Card: XXXX XXXX XXXX XXXX | Exp: MM/YY | CVV: XXX`. */
export function formatCardDetails(details: CardDetails): string {
  const pan = normalizePan(details.cardNumber);
  const exp = normalizeExpiry(details.expiry);
  const cvv = normalizeCvv(details.cvv);
  return `Card: ${pan} | Exp: ${exp} | CVV: ${cvv}`;
}

/** Collapse whitespace and keep digits/groups for display. */
function normalizePan(pan: string): string {
  const digits = pan.replace(/\D+/g, '');
  if (!digits) return pan.trim();
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
}

function normalizeExpiry(expiry: string): string {
  const trimmed = expiry.trim();
  const m = /^(\d{1,2})\s*\/\s*(\d{2}|\d{4})$/.exec(trimmed);
  if (!m) return trimmed;
  const mm = m[1].padStart(2, '0');
  const yy = m[2].length === 4 ? m[2].slice(-2) : m[2];
  return `${mm}/${yy}`;
}

function normalizeCvv(cvv: string): string {
  return cvv.replace(/\s+/g, '');
}

/**
 * Copy the formatted card details to the clipboard.
 * Returns `false` when the clipboard API is unavailable or the write fails.
 * When supported, the clipboard is cleared after 90 seconds.
 */
export async function copyCardDetails(details: CardDetails): Promise<boolean> {
  const text = formatCardDetails(details);
  if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    scheduleClipboardPurge();
    return true;
  } catch {
    return false;
  }
}

let purgeTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleClipboardPurge() {
  if (purgeTimer) clearTimeout(purgeTimer);
  if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
  purgeTimer = setTimeout(() => {
    // Best-effort: browsers may reject clearing without a user gesture.
    void navigator.clipboard.writeText('').catch(() => undefined);
    purgeTimer = null;
  }, CLIPBOARD_PURGE_MS);
}

/** Exposed for tests — cancels a pending clipboard purge. */
export function cancelClipboardPurge() {
  if (purgeTimer) {
    clearTimeout(purgeTimer);
    purgeTimer = null;
  }
}

export const CLIPBOARD_PURGE_DELAY_MS = CLIPBOARD_PURGE_MS;

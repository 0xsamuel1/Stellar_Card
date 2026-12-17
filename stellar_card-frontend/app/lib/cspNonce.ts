import { randomBytes } from 'node:crypto';

/**
 * Generate a cryptographically random base64 nonce for use in CSP headers.
 * 16 bytes → 128 bits of entropy, encoded as a 24-character base64 string.
 */
export function generateCspNonce(): string {
  return randomBytes(16).toString('base64');
}

/**
 * Build a strict CSP string that allows inline scripts and styles only when
 * they carry the given nonce. Extends the base policy in next.config.ts with
 * per-request nonce directives.
 */
export function buildCspWithNonce(nonce: string): string {
  return [
    `script-src 'self' 'nonce-${nonce}' https://fonts.googleapis.com`,
    `style-src 'self' 'nonce-${nonce}' https://fonts.googleapis.com https://fonts.gstatic.com`,
    `font-src 'self' https://fonts.gstatic.com data:`,
    `img-src 'self' data: https:`,
    `connect-src 'self'`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; ');
}

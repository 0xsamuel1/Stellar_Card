import { describe, it, expect } from 'vitest';
import { generateCspNonce, buildCspWithNonce } from './cspNonce';

describe('CSP nonce utilities (#920)', () => {
  describe('generateCspNonce', () => {
    it('returns a non-empty base64 string', () => {
      const nonce = generateCspNonce();
      expect(typeof nonce).toBe('string');
      expect(nonce.length).toBeGreaterThan(0);
      expect(/^[A-Za-z0-9+/]+=*$/.test(nonce)).toBe(true);
    });

    it('returns a unique value each call', () => {
      const nonces = new Set(Array.from({ length: 50 }, generateCspNonce));
      expect(nonces.size).toBe(50);
    });

    it('produces 24-character strings (16 bytes → base64)', () => {
      expect(generateCspNonce().length).toBe(24);
    });
  });

  describe('buildCspWithNonce', () => {
    const nonce = 'abc123def456ghi7';

    it("includes the nonce in script-src", () => {
      expect(buildCspWithNonce(nonce)).toContain(`'nonce-${nonce}'`);
    });

    it("includes 'self' in script-src", () => {
      const csp = buildCspWithNonce(nonce);
      const scriptSrc = csp.split(';').find((d) => d.trim().startsWith('script-src'));
      expect(scriptSrc).toContain("'self'");
    });

    it("includes frame-ancestors 'none'", () => {
      expect(buildCspWithNonce(nonce)).toContain("frame-ancestors 'none'");
    });

    it("includes object-src 'none'", () => {
      expect(buildCspWithNonce(nonce)).toContain("object-src 'none'");
    });

    it('includes Google Fonts origins in style-src', () => {
      const csp = buildCspWithNonce(nonce);
      expect(csp).toContain('https://fonts.googleapis.com');
      expect(csp).toContain('https://fonts.gstatic.com');
    });

    it('returns a semicolon-separated policy string', () => {
      const directives = buildCspWithNonce(nonce).split(';').map((d) => d.trim());
      expect(directives.length).toBeGreaterThan(4);
      for (const d of directives) {
        expect(d.length).toBeGreaterThan(0);
      }
    });
  });
});

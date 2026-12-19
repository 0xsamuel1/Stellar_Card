/**
 * Integration test: CSP nonce header injection (#920).
 *
 * Verifies that the middleware injects a per-request nonce into the
 * Content-Security-Policy header and that the nonce value is unique
 * across requests.
 *
 * Run locally: npm run test:e2e -- e2e/csp-nonce.spec.ts
 */
import { test, expect } from '@playwright/test';

test.describe('CSP nonce header injection (#920)', () => {
  test('response includes a Content-Security-Policy header', async ({ request }) => {
    const response = await request.get('/');
    expect(response.headers()['content-security-policy']).toBeTruthy();
  });

  test('CSP header contains a nonce directive in script-src', async ({ request }) => {
    const response = await request.get('/');
    const csp = response.headers()['content-security-policy'] ?? '';
    expect(csp).toMatch(/'nonce-[A-Za-z0-9+/]+=*'/);
  });

  test('CSP header contains nonce directive in style-src', async ({ request }) => {
    const response = await request.get('/');
    const csp = response.headers()['content-security-policy'] ?? '';
    const styleSrc = csp.split(';').find((d) => d.trim().startsWith('style-src'));
    expect(styleSrc).toMatch(/'nonce-[A-Za-z0-9+/]+=*'/);
  });

  test('nonce is unique across requests', async ({ request }) => {
    const nonces = await Promise.all(
      Array.from({ length: 5 }, () =>
        request.get('/').then((r) => {
          const csp = r.headers()['content-security-policy'] ?? '';
          const match = csp.match(/'nonce-([A-Za-z0-9+/]+=*)'/);
          return match?.[1] ?? null;
        }),
      ),
    );
    const uniqueNonces = new Set(nonces.filter(Boolean));
    expect(uniqueNonces.size).toBe(5);
  });

  test('JSON-LD script tag in layout carries the nonce attribute', async ({ page }) => {
    await page.goto('/');
    const nonce = await page.evaluate(() => {
      const script = document.querySelector('script[type="application/ld+json"]');
      return script?.getAttribute('nonce') ?? null;
    });
    expect(nonce).toBeTruthy();
    expect(/^[A-Za-z0-9+/]+=*$/.test(nonce!)).toBe(true);
  });
});

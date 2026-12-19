import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { generateCspNonce, buildCspWithNonce } from '@/app/lib/cspNonce';

/**
 * Edge middleware: generate a per-request CSP nonce, attach it to the
 * Content-Security-Policy response header, and forward it to the layout
 * via a custom x-nonce request header so the Server Component can stamp
 * the nonce onto inline <script> tags without a client round-trip.
 */
export function middleware(request: NextRequest) {
  const nonce = generateCspNonce();
  const csp = buildCspWithNonce(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('Content-Security-Policy', csp);
  // Forward nonce in response header so tests can verify it without
  // parsing the full CSP string.
  response.headers.set('x-nonce', nonce);

  return response;
}

export const config = {
  matcher: [
    // Apply to all routes except Next.js internal paths and static files.
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};

'use client';

import { useState } from 'react';
import { Card } from '../_ui/Card';
import { Toggle } from '../_ui/Toggle';
import { Button } from '../_ui/Button';

// ---------------------------------------------------------------------------
// Mock merchant catalogue
// ---------------------------------------------------------------------------
export const MOCK_MERCHANTS = [
  { id: 'mock_aws', label: 'Mock AWS', category: 'Cloud Infrastructure', mcc: '7372' },
  { id: 'mock_openai', label: 'Mock OpenAI', category: 'AI / API Services', mcc: '7372' },
  { id: 'mock_cloudflare', label: 'Mock Cloudflare', category: 'CDN / Security', mcc: '7372' },
] as const;

export type MockMerchantId = (typeof MOCK_MERCHANTS)[number]['id'];

// ---------------------------------------------------------------------------
// Payload builder
// ---------------------------------------------------------------------------
export function buildMockAuthorizationPayload(merchantId: MockMerchantId, amountUsdc: string) {
  const merchant = MOCK_MERCHANTS.find((m) => m.id === merchantId)!;
  return {
    event: 'authorization.requested',
    sandbox: true,
    id: `sandbox_auth_${Date.now()}`,
    merchant: {
      id: merchantId,
      name: merchant.label,
      category: merchant.category,
      mcc: merchant.mcc,
    },
    amount: {
      value: amountUsdc,
      currency: 'USDC',
    },
    card: {
      last4: '0000',
      brand: 'Visa',
    },
    timestamp: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
interface Props {
  onSimulate?: (payload: ReturnType<typeof buildMockAuthorizationPayload>) => void;
}

export function MerchantSandbox({ onSimulate }: Props) {
  const [enabled, setEnabled] = useState(false);
  const [merchantId, setMerchantId] = useState<MockMerchantId>('mock_aws');
  const [amountUsdc, setAmountUsdc] = useState('10.00');
  const [lastPayload, setLastPayload] = useState<object | null>(null);
  const [simulating, setSimulating] = useState(false);

  function handleSimulate() {
    setSimulating(true);
    const payload = buildMockAuthorizationPayload(merchantId, amountUsdc);
    // Simulate async webhook dispatch (no real network call in sandbox)
    setTimeout(() => {
      setLastPayload(payload);
      onSimulate?.(payload);
      setSimulating(false);
    }, 400);
  }

  return (
    <Card title="Merchant Testing Sandbox">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <Toggle
          id="merchant-sandbox-toggle"
          checked={enabled}
          onChange={setEnabled}
          label="Enable Merchant Sandbox Mode"
          description="Simulate card purchases against mock merchants without spending real funds."
        />

        {enabled && (
          <>
            <div>
              <label
                htmlFor="mock-merchant-select"
                style={{
                  display: 'block',
                  fontSize: '0.66rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: 'var(--fg-dim)',
                  marginBottom: '0.35rem',
                }}
              >
                Simulated Merchant
              </label>
              <select
                id="mock-merchant-select"
                value={merchantId}
                onChange={(e) => setMerchantId(e.target.value as MockMerchantId)}
                style={{
                  width: '100%',
                  padding: '0.5rem 0.75rem',
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  color: 'var(--fg)',
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                }}
              >
                {MOCK_MERCHANTS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label} — {m.category}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="mock-amount-input"
                style={{
                  display: 'block',
                  fontSize: '0.66rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: 'var(--fg-dim)',
                  marginBottom: '0.35rem',
                }}
              >
                Amount (USDC)
              </label>
              <input
                id="mock-amount-input"
                type="number"
                min="0.01"
                step="0.01"
                value={amountUsdc}
                onChange={(e) => setAmountUsdc(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.5rem 0.75rem',
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  color: 'var(--fg)',
                  fontSize: '0.8rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <Button
              variant="primary"
              onClick={handleSimulate}
              disabled={simulating || !amountUsdc || parseFloat(amountUsdc) <= 0}
              style={{ alignSelf: 'flex-start' }}
            >
              {simulating ? 'Simulating…' : 'Simulate Checkout'}
            </Button>

            {lastPayload && (
              <div>
                <div
                  style={{
                    fontSize: '0.66rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: 'var(--fg-dim)',
                    marginBottom: '0.35rem',
                  }}
                >
                  Mock Authorization Webhook
                </div>
                <pre
                  style={{
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    padding: '0.75rem 1rem',
                    margin: 0,
                    fontSize: '0.72rem',
                    fontFamily: 'var(--font-mono)',
                    overflow: 'auto',
                    lineHeight: 1.5,
                    color: 'var(--fg)',
                    maxHeight: 320,
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                  }}
                  data-testid="sandbox-payload"
                >
                  {JSON.stringify(lastPayload, null, 2)}
                </pre>
              </div>
            )}
          </>
        )}
      </div>
    </Card>
  );
}

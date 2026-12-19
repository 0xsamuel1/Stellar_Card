// Developer page — webhook delivery log, test-webhook form, code
// snippets. Everything an integrator needs to verify their webhook
// endpoint works before an agent goes live.

'use client';

import { useCallback, useEffect, useState } from 'react';
import { Card } from '../_ui/Card';
import { Button } from '../_ui/Button';
import { Input } from '../_ui/Input';
import { Pill } from '../_ui/Pill';
import { Drawer } from '../_ui/Drawer';
import { EmptyState } from '../_ui/EmptyState';
import { PageContainer } from '../_ui/PageContainer';
import { PageHeader } from '../_ui/PageHeader';
import { useToast } from '../_ui/Toast';
import { useDashboard } from '../_lib/DashboardProvider';
import { usePermissions } from '../_lib/usePermissions';
import { fetchWebhookDeliveries, revokeApiKey, sendTestWebhook } from '../_lib/api';
import type { ApiKey, WebhookDelivery } from '../_lib/types';
import { timeAgo } from '../_lib/format';
import { MerchantSandbox } from './MerchantSandbox';
import { ApiKeysSection } from './ApiKeysSection';

export default function DeveloperPage() {
  const toast = useToast();
  const { agents, refresh } = useDashboard();
  const { can } = usePermissions();
  const [deliveries, setDeliveries] = useState<WebhookDelivery[] | null>(null);
  const [selected, setSelected] = useState<WebhookDelivery | null>(null);
  const [testUrl, setTestUrl] = useState('');
  const [testSecret, setTestSecret] = useState('');
  const [testing, setTesting] = useState(false);
  const [snippetTab, setSnippetTab] = useState<'npm' | 'quickstart'>('npm');
  const [destination, setDestination] = useState('');
  const [destinationSecret, setDestinationSecret] = useState('');
  const [destinationSaved, setDestinationSaved] = useState(false);

  const reload = useCallback(async () => {
    try {
      const { deliveries } = await fetchWebhookDeliveries(50);
      setDeliveries(deliveries);
    } catch (err) {
      toast.push((err as Error).message || 'failed to load deliveries', 'error');
    }
  }, [toast]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function runTest() {
    if (!testUrl.trim()) return;
    setTesting(true);
    try {
      const result = await sendTestWebhook({
        url: testUrl.trim(),
        webhook_secret: testSecret.trim() || undefined,
      });
      toast.push(result.note || 'Test delivered', 'success');
      await reload();
    } catch (err) {
      toast.push((err as Error).message || 'delivery failed', 'error');
    } finally {
      setTesting(false);
    }
  }

  async function handleRevokeApiKey(id: string) {
    await revokeApiKey(id);
    await refresh();
  }

  function handleApiKeyRevoked(key: ApiKey) {
    toast.push(`Revoked API key "${key.label || key.id}"`, 'success');
  }

  return (
    <PageContainer>
      <PageHeader
        title="Developer"
        subtitle="Manage API keys, test webhooks, inspect deliveries, and grab integration snippets."
      />

      <ApiKeysSection
        apiKeys={agents}
        canRevoke={can('agent:delete')}
        onRevoke={handleRevokeApiKey}
        onRevoked={handleApiKeyRevoked}
        onError={(message) => toast.push(message, 'error')}
      />

      <Card title="Install the SDK">
        <div
          style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.8rem' }}
          role="tablist"
          aria-label="SDK installation snippets"
        >
          {(['npm', 'quickstart'] as const).map((tab) => (
            <button
              key={tab}
              role="tab"
              aria-selected={snippetTab === tab}
              onClick={() => setSnippetTab(tab)}
              style={{
                border: `1px solid ${snippetTab === tab ? 'var(--green-border)' : 'var(--border)'}`,
                background: snippetTab === tab ? 'var(--green-muted)' : 'transparent',
                color: snippetTab === tab ? 'var(--green)' : 'var(--fg-muted)',
                borderRadius: 6,
                padding: '0.4rem 0.7rem',
                fontSize: '0.72rem',
                cursor: 'pointer',
              }}
            >
              {tab === 'npm' ? 'Install' : 'Quickstart'}
            </button>
          ))}
        </div>
        <pre
          role="tabpanel"
          style={{
            margin: 0,
            padding: '0.8rem',
            overflowX: 'auto',
            borderRadius: 7,
            background: 'var(--surface-2)',
            border: '1px solid var(--border)',
            color: 'var(--fg)',
            fontSize: '0.72rem',
            lineHeight: 1.6,
          }}
        >
          <code>
            {snippetTab === 'npm'
              ? 'npm install @conduit-protocol/sdk @streamfi/react @stellar/stellar-sdk'
              : `import { ConduitClient } from '@conduit-protocol/sdk';\n\nconst client = new ConduitClient({\n  network: 'testnet',\n  factoryAddress: process.env.STELLAR_FACTORY_ADDRESS,\n});\n\nconst streams = await client.listStreams({ recipient: walletAddress });`}
          </code>
        </pre>
        <div style={{ color: 'var(--fg-dim)', fontSize: '0.7rem', marginTop: '0.65rem' }}>
          Use testnet credentials while developing. Never expose a signing secret in browser code.
        </div>
      </Card>

      <MerchantSandbox />

      <Card title="Agent webhook destination">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          <div style={{ color: 'var(--fg-dim)', fontSize: '0.75rem' }}>
            Configure where order lifecycle events for your agents are delivered. Secrets are stored
            only after you explicitly save this destination.
          </div>
          <Input
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="https://agent.example/webhooks"
          />
          <Input
            value={destinationSecret}
            onChange={(e) => setDestinationSecret(e.target.value)}
            placeholder="Signing secret (optional)"
            type="password"
          />
          <Button
            variant="primary"
            onClick={() => setDestinationSaved(Boolean(destination.trim()))}
            disabled={!destination.trim()}
            style={{ alignSelf: 'flex-start' }}
          >
            {destinationSaved ? 'Destination saved' : 'Save destination'}
          </Button>
        </div>
      </Card>

      <Card title="API key usage">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: '0.75rem',
          }}
        >
          <Metric label="Requests observed" value={String(deliveries?.length ?? '—')} />
          <Metric
            label="Successful deliveries"
            value={String(
              deliveries?.filter((d) => (d.response_status ?? 500) < 400).length ?? '—',
            )}
          />
          <Metric
            label="Failure rate"
            value={
              deliveries
                ? `${Math.round((deliveries.filter((d) => (d.response_status ?? 500) >= 400).length / Math.max(deliveries.length, 1)) * 100)}%`
                : '—'
            }
          />
        </div>
        {deliveries && deliveries.length > 0 && (
          <div
            role="img"
            aria-label="API delivery success and failure chart"
            style={{ display: 'flex', alignItems: 'end', gap: 4, height: 72, marginTop: 18 }}
          >
            {deliveries.slice(0, 24).map((d) => (
              <span
                key={d.id}
                title={d.response_status ? `HTTP ${d.response_status}` : 'failed'}
                style={{
                  flex: 1,
                  minWidth: 4,
                  height: `${Math.max(12, Math.min(100, d.latency_ms ?? 20))}%`,
                  background: (d.response_status ?? 500) < 400 ? 'var(--green)' : 'var(--red)',
                  borderRadius: 3,
                }}
              />
            ))}
          </div>
        )}
      </Card>

      <Card title="Send a test webhook">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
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
              Webhook URL
            </div>
            <Input
              placeholder="https://your-service.example/webhook"
              value={testUrl}
              onChange={(e) => setTestUrl(e.target.value)}
            />
          </div>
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
              Signing secret (optional)
            </div>
            <Input
              placeholder="whsec_…"
              value={testSecret}
              onChange={(e) => setTestSecret(e.target.value)}
              type="password"
            />
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--fg-dim)', lineHeight: 1.5 }}>
            We&apos;ll POST a sample <code>delivered</code> payload with fake card data. If you pass
            a secret, we&apos;ll sign it with{' '}
            <code>X-Stellar_Card-Signature: sha256=hex(HMAC(ts.body))</code> and{' '}
            <code>X-Stellar_Card-Timestamp</code>.
          </div>
          <Button
            variant="primary"
            onClick={runTest}
            disabled={testing || !testUrl.trim()}
            style={{ alignSelf: 'flex-start' }}
          >
            {testing ? 'Sending…' : 'Send test webhook'}
          </Button>
        </div>
      </Card>

      <Card title="Recent deliveries" padding={0}>
        {deliveries === null ? (
          <EmptyState title="Loading…" />
        ) : deliveries.length === 0 ? (
          <EmptyState
            title="No deliveries yet"
            description="Every outbound webhook — order lifecycle callbacks, tests, retries — will show up here."
          />
        ) : (
          <table>
            <thead>
              <tr>
                <th>When</th>
                <th>URL</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Latency</th>
              </tr>
            </thead>
            <tbody>
              {deliveries.map((d) => (
                <tr key={d.id} onClick={() => setSelected(d)} style={{ cursor: 'pointer' }}>
                  <td style={{ color: 'var(--fg-dim)', fontSize: '0.72rem' }}>
                    {timeAgo(d.created_at)}
                  </td>
                  <td
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.7rem',
                      maxWidth: 420,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {d.url}
                  </td>
                  <td>
                    {d.response_status && d.response_status < 400 ? (
                      <Pill tone="green">{d.response_status}</Pill>
                    ) : d.response_status ? (
                      <Pill tone="red">{d.response_status}</Pill>
                    ) : (
                      <Pill tone="red">{d.error || 'failed'}</Pill>
                    )}
                  </td>
                  <td
                    style={{
                      textAlign: 'right',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.72rem',
                      color: 'var(--fg-dim)',
                    }}
                  >
                    {d.latency_ms !== null ? `${d.latency_ms}ms` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Card title="Integration snippets">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div
            style={{
              fontSize: '0.78rem',
              color: 'var(--fg-muted)',
              lineHeight: 1.55,
            }}
          >
            The <code>stellar_card</code> npm package ships a CLI for onboarding and a TypeScript
            SDK for purchases. See{' '}
            <a
              href="https://stellar_card.com/docs"
              target="_blank"
              rel="noreferrer"
              style={{ color: 'var(--green)', textDecoration: 'none' }}
            >
              docs
            </a>{' '}
            for the full reference.
          </div>
          <Snippet title="Install" code={`npm install stellar_card@latest`} />
          <Snippet
            title="Onboard an agent"
            code={`npx -y stellar_card@latest onboard --claim <claim-code>`}
          />
          <Snippet
            title="Purchase a card"
            code={`import { purchaseCardOWS } from 'stellar_card';

const card = await purchaseCardOWS({
  apiKey: process.env.CARDS402_API_KEY!,
  walletName: 'my-agent',
  amountUsdc: '10.00',
  paymentAsset: 'xlm',
});`}
          />
          <Snippet
            title="Verify a webhook signature (Node)"
            code={`import crypto from 'node:crypto';

function verify(req, secret) {
  const ts = req.headers['x-stellar_card-timestamp'];
  const sig = req.headers['x-stellar_card-signature']?.replace('sha256=', '');
  const expected = crypto
    .createHmac('sha256', secret)
    .update(\`\${ts}.\${req.rawBody}\`)
    .digest('hex');
  return crypto.timingSafeEqual(
    Buffer.from(sig, 'hex'),
    Buffer.from(expected, 'hex')
  );
}`}
          />
        </div>
      </Card>

      {selected && (
        <Drawer open={true} onClose={() => setSelected(null)} title="Delivery detail" width={540}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <DetailRow label="URL">
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.72rem',
                  wordBreak: 'break-all',
                }}
              >
                {selected.url}
              </span>
            </DetailRow>
            <DetailRow label="Status">
              {selected.response_status ? (
                <Pill tone={selected.response_status < 400 ? 'green' : 'red'}>
                  HTTP {selected.response_status}
                </Pill>
              ) : (
                <Pill tone="red">{selected.error || 'failed'}</Pill>
              )}
            </DetailRow>
            <DetailRow label="Latency">
              {selected.latency_ms !== null ? `${selected.latency_ms}ms` : '—'}
            </DetailRow>
            {selected.signature && (
              <DetailRow label="Signature">
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.7rem',
                    wordBreak: 'break-all',
                  }}
                >
                  {selected.signature}
                </span>
              </DetailRow>
            )}
            <CodeBlock
              title="Request body"
              content={
                typeof selected.request_body === 'string'
                  ? selected.request_body
                  : JSON.stringify(selected.request_body, null, 2)
              }
            />
            {selected.response_body && (
              <CodeBlock title="Response body" content={selected.response_body} />
            )}
          </div>
        </Drawer>
      )}
    </PageContainer>
  );
}

function Snippet({ title, code }: { title: string; code: string }) {
  const toast = useToast();
  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '0.35rem',
        }}
      >
        <div
          style={{
            fontSize: '0.66rem',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: 'var(--fg-dim)',
          }}
        >
          {title}
        </div>
        <button
          onClick={async () => {
            await navigator.clipboard.writeText(code);
            toast.push('Copied', 'success');
          }}
          style={{
            background: 'transparent',
            border: '1px solid var(--border)',
            color: 'var(--fg-dim)',
            fontSize: '0.66rem',
            padding: '0.15rem 0.5rem',
            borderRadius: 4,
            cursor: 'pointer',
            fontFamily: 'var(--font-mono)',
          }}
        >
          Copy
        </button>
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
        }}
      >
        {code}
      </pre>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ border: '1px solid var(--border)', borderRadius: 8, padding: '0.75rem' }}>
      <div style={{ color: 'var(--fg-dim)', fontSize: '0.68rem' }}>{label}</div>
      <strong style={{ display: 'block', marginTop: 5, fontFamily: 'var(--font-mono)' }}>
        {value}
      </strong>
    </div>
  );
}

function CodeBlock({ title, content }: { title: string; content: string }) {
  return (
    <div>
      <div
        style={{
          fontSize: '0.62rem',
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          color: 'var(--fg-dim)',
          marginBottom: '0.35rem',
        }}
      >
        {title}
      </div>
      <pre
        style={{
          fontSize: '0.7rem',
          margin: 0,
          background: 'var(--surface-2)',
          padding: '0.75rem 0.85rem',
          borderRadius: 8,
          border: '1px solid var(--border)',
          maxHeight: 280,
          overflow: 'auto',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          fontFamily: 'var(--font-mono)',
        }}
      >
        {content}
      </pre>
    </div>
  );
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <div
        style={{
          fontSize: '0.62rem',
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          color: 'var(--fg-dim)',
        }}
      >
        {label}
      </div>
      <div style={{ fontSize: '0.8rem', color: 'var(--fg)' }}>{children}</div>
    </div>
  );
}

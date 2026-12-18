// Merchants — card grid of the gift-card products stellar_card has
// onboarded. Phase 3 exposes exactly the merchants the backend enables;
// browsing the full upstream catalog is deferred until more merchants
// go live.

'use client';

import { useEffect, useMemo, useState } from 'react';
import { Card } from '../_ui/Card';
import { Pill } from '../_ui/Pill';
import { PageContainer } from '../_ui/PageContainer';
import { PageHeader } from '../_ui/PageHeader';
import { EmptyState } from '../_ui/EmptyState';
import { fetchMerchants } from '../_lib/api';
import type { EnabledMerchant } from '../_lib/types';
import { formatUsd } from '../_lib/format';
import { Input } from '../_ui/Input';
import { Button } from '../_ui/Button';
import { Drawer } from '../_ui/Drawer';

export default function MerchantsPage() {
  const [merchants, setMerchants] = useState<EnabledMerchant[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selected, setSelected] = useState<EnabledMerchant | null>(null);
  const [requestOpen, setRequestOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim().toLowerCase()), 250);
    return () => clearTimeout(timer);
  }, [query]);

  const filtered = useMemo(
    () => (merchants ?? []).filter((merchant) => !debouncedQuery ||
      [merchant.name, merchant.country, merchant.currency, merchant.description]
        .join(' ').toLowerCase().includes(debouncedQuery)),
    [merchants, debouncedQuery],
  );

  useEffect(() => {
    let alive = true;
    fetchMerchants()
      .then((d) => {
        if (alive) setMerchants(d.merchants);
      })
      .catch((err) => {
        if (alive) setError((err as Error).message || 'failed');
      });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <PageContainer>
      <PageHeader
        title="Merchants"
        subtitle="Gift card products Stellar_Card has onboarded. More are coming — contact support if you need a specific one enabled."
      />
      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginBottom: '1rem' }}>
        <div style={{ flex: 1, maxWidth: 420 }}>
          <Input aria-label="Search merchants" placeholder="Search merchants…" value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
        <Button onClick={() => setRequestOpen(true)}>Request new merchant</Button>
      </div>

      {error ? (
        <Card>
          <EmptyState title="Couldn't load merchants" description={error} />
        </Card>
      ) : merchants === null ? (
        <Card>
          <EmptyState title="Loading…" description="Fetching the enabled merchant catalog." />
        </Card>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '1rem',
          }}
        >
          {filtered.map((m) => (
            <MerchantCard key={m.id} merchant={m} onOpen={() => setSelected(m)} />
          ))}
          {filtered.length === 0 ? <ComingSoonCard /> : null}
        </div>
      )}
      <MerchantDetails merchant={selected} onClose={() => setSelected(null)} />
      <RequestMerchantDialog open={requestOpen} onClose={() => setRequestOpen(false)} />
    </PageContainer>
  );
}

function MerchantCard({ merchant, onOpen }: { merchant: EnabledMerchant; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen}
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: '1.25rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.8rem',
        boxShadow: 'var(--shadow-card)',
        textAlign: 'left',
        cursor: 'pointer',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
        <div
          style={{
            width: 42,
            height: 42,
            borderRadius: 8,
            background: 'var(--surface-2)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'var(--font-mono)',
            fontWeight: 700,
            fontSize: '0.85rem',
            color: 'var(--fg)',
            border: '1px solid var(--border)',
          }}
        >
          {merchant.name
            .split(/\W+/)
            .map((w) => w[0])
            .slice(0, 2)
            .join('')
            .toUpperCase()}
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div
            style={{
              fontSize: '0.85rem',
              fontWeight: 600,
              color: 'var(--fg)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {merchant.name}
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--fg-dim)' }}>
            {merchant.country} · {merchant.currency}
          </div>
        </div>
        <Pill tone="green">Enabled</Pill>
      </div>

      <div
        style={{
          fontSize: '0.76rem',
          color: 'var(--fg-dim)',
          lineHeight: 1.5,
          minHeight: 44,
        }}
      >
        {merchant.description}
      </div>

      <div
        style={{
          paddingTop: '0.5rem',
          borderTop: '1px solid var(--border)',
        }}
      >
        <Stat
          label="Range"
          value={`${formatUsd(merchant.min_amount, 0)}–${formatUsd(merchant.max_amount, 0)}`}
        />
      </div>
    </button>
  );
}

function MerchantDetails({ merchant, onClose }: { merchant: EnabledMerchant | null; onClose: () => void }) {
  return (
    <Drawer open={!!merchant} onClose={onClose} title={merchant?.name ?? 'Merchant details'} width={440}>
      {merchant && <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ color: 'var(--fg-dim)', fontSize: '0.78rem', lineHeight: 1.5 }}>{merchant.description}</div>
        <Stat label="Transaction limit" value={`${formatUsd(merchant.min_amount, 0)} – ${formatUsd(merchant.max_amount, 0)}`} />
        <Stat label="Currency" value={`${merchant.currency} · ${merchant.country}`} />
        <Stat label="Redeem type" value={merchant.redeem_type} />
        <div style={{ padding: '0.9rem', background: 'var(--surface-2)', borderRadius: 8, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: '0.66rem', color: 'var(--fg-dim)', textTransform: 'uppercase' }}>Card success rate</div>
          <div style={{ marginTop: '0.35rem', fontSize: '1.4rem', fontFamily: 'var(--font-mono)', color: 'var(--green)' }}>—</div>
          <div style={{ fontSize: '0.7rem', color: 'var(--fg-dim)' }}>Live rate will appear after transaction history is available.</div>
        </div>
      </div>}
    </Drawer>
  );
}

function RequestMerchantDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [category, setCategory] = useState('Retail');
  return (
    <Drawer open={open} onClose={onClose} title="Request a new merchant" width={420}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <p style={{ color: 'var(--fg-dim)', fontSize: '0.78rem', lineHeight: 1.5, margin: 0 }}>Tell us which merchant would help your agents purchase more reliably.</p>
        <Input aria-label="Merchant name" placeholder="Merchant name" />
        <label style={{ color: 'var(--fg-dim)', fontSize: '0.72rem' }}>Category
          <select value={category} onChange={(event) => setCategory(event.target.value)} style={{ display: 'block', width: '100%', marginTop: 6, padding: '0.6rem', background: 'var(--surface-2)', color: 'var(--fg)', border: '1px solid var(--border)', borderRadius: 6 }}>
            {['Retail', 'Travel', 'Food & dining', 'Entertainment', 'Services'].map((value) => <option key={value}>{value}</option>)}
          </select>
        </label>
        <Button variant="primary" onClick={onClose}>Submit request</Button>
      </div>
    </Drawer>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div
        style={{
          fontSize: '0.62rem',
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          color: 'var(--fg-dim)',
          marginBottom: 2,
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: '0.82rem',
          fontFamily: 'var(--font-mono)',
          fontWeight: 600,
          color: 'var(--fg)',
        }}
      >
        {value}
      </div>
    </div>
  );
}

function ComingSoonCard() {
  return (
    <div
      style={{
        background: 'transparent',
        border: '1px dashed var(--border-strong)',
        borderRadius: 12,
        padding: '1.25rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.55rem',
        justifyContent: 'center',
        alignItems: 'center',
        textAlign: 'center',
        color: 'var(--fg-dim)',
        minHeight: 220,
      }}
    >
      <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--fg-muted)' }}>
        More merchants coming
      </div>
      <div style={{ fontSize: '0.72rem', maxWidth: 220, lineHeight: 1.5 }}>
        We&apos;re evaluating which merchants to onboard next. If you need a specific one, send
        feedback — we prioritise based on demand.
      </div>
    </div>
  );
}

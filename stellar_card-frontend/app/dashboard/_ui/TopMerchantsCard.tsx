'use client';

import Link from 'next/link';
import { Card } from './Card';
import { EmptyState } from './EmptyState';
import { formatUsd } from '../_lib/format';
import type { TopMerchantRow } from '../_lib/format';

interface TopMerchantsCardProps {
  merchants: TopMerchantRow[];
}

export function TopMerchantsCard({ merchants }: TopMerchantsCardProps) {
  return (
    <Card
      title="Top merchants (this month)"
      actions={
        <Link
          href="/dashboard/orders?tab=delivered"
          style={{ fontSize: '0.72rem', color: 'var(--fg-dim)', textDecoration: 'none' }}
        >
          View orders →
        </Link>
      }
    >
      {merchants.length === 0 ? (
        <EmptyState
          title="No completed orders this month"
          description="Your highest-spend merchants will appear here once orders are delivered."
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          {merchants.map((m, i) => (
            <MerchantRow key={m.name} rank={i + 1} merchant={m} />
          ))}
        </div>
      )}
    </Card>
  );
}

function MerchantRow({ rank, merchant }: { rank: number; merchant: TopMerchantRow }) {
  const initial = merchant.name.charAt(0).toUpperCase();

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.6rem',
        fontSize: '0.8rem',
      }}
    >
      {/* favicon/logo placeholder — coloured initial badge */}
      <span
        aria-hidden
        style={{
          flexShrink: 0,
          width: 28,
          height: 28,
          borderRadius: 6,
          background: `hsl(${(rank * 73) % 360} 55% 52%)`,
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 700,
          fontSize: '0.7rem',
          userSelect: 'none',
        }}
      >
        {initial}
      </span>

      {/* name */}
      <Link
        href={`/dashboard/orders?merchant=${encodeURIComponent(merchant.name)}`}
        style={{
          flex: 1,
          color: 'var(--fg)',
          textDecoration: 'none',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {merchant.name}
      </Link>

      {/* order count */}
      <span style={{ color: 'var(--fg-dim)', fontSize: '0.72rem', flexShrink: 0 }}>
        {merchant.orderCount} order{merchant.orderCount !== 1 ? 's' : ''}
      </span>

      {/* total spend */}
      <span
        style={{
          fontFamily: 'var(--font-mono)',
          color: 'var(--fg-dim)',
          fontSize: '0.75rem',
          flexShrink: 0,
        }}
      >
        {formatUsd(merchant.totalUsdc)}
      </span>
    </div>
  );
}

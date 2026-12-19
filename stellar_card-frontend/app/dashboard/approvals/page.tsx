'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useDashboard } from '../_lib/DashboardProvider';
import { approveOrder, approveOrders, rejectOrder } from '../_lib/api';
import { isLowRiskApproval, pendingLowRiskApprovals, violatesTwoPersonRule } from '../_lib/approvalPolicy';
import { formatUsd, timeAgo } from '../_lib/format';
import { Card } from '../_ui/Card';
import { Pill } from '../_ui/Pill';
import { Button } from '../_ui/Button';
import { EmptyState } from '../_ui/EmptyState';
import { Modal } from '../_ui/Modal';
import { Input } from '../_ui/Input';
import { useToast } from '../_ui/Toast';

export default function ApprovalsPage() {
  const { approvals, user, refresh } = useDashboard();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [batchOpen, setBatchOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  useEffect(() => setBannerDismissed(sessionStorage.getItem('stellar_card.two_person_banner_dismissed') === '1'), []);
  const lowRisk = useMemo(() => pendingLowRiskApprovals(approvals), [approvals]);
  const lowRiskIds = useMemo(() => new Set(lowRisk.map((a) => a.id)), [lowRisk]);
  const conflicts = approvals.some((a) => violatesTwoPersonRule(a, user));

  function toggle(id: string) {
    setSelected((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  }

  async function decide(id: string, approve: boolean) {
    const item = approvals.find((a) => a.id === id);
    if (approve && item && violatesTwoPersonRule(item, user)) {
      toast.push('Two-person rule: another operator must decide this request', 'error');
      return;
    }
    setBusy(true);
    try {
      if (approve) {
        await approveOrder(id);
        toast.push('Order approved', 'success');
      } else {
        await rejectOrder(id, reason.trim());
        toast.push('Order rejected', 'success');
      }
      await refresh();
    } catch (error) {
      toast.push((error as Error).message || 'Decision failed', 'error');
    } finally {
      setBusy(false);
      setRejectTarget(null);
      setReason('');
    }
  }

  async function approveSelected() {
    const ids = selected.filter((id) => {
      const item = approvals.find((a) => a.id === id);
      return item && isLowRiskApproval(item) && !violatesTwoPersonRule(item, user);
    });
    if (!ids.length) {
      toast.push('Select at least one eligible low-risk request', 'error');
      return;
    }
    setBusy(true);
    try {
      const result = await approveOrders(ids);
      await refresh();
      setSelected([]);
      setBatchOpen(false);
      if (result.failedIds.length) {
        toast.push(`${ids.length - result.failedIds.length} approved; ${result.failedIds.length} failed`, 'error');
      } else {
        toast.push(`${ids.length} low-risk orders approved`, 'success');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ padding: '1.5rem 1.75rem', display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: 1100 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: '1.35rem', fontWeight: 600, color: 'var(--fg)', marginBottom: 4 }}>Approvals</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--fg-dim)' }}>{approvals.length} pending · orders awaiting a human decision</div>
        </div>
        {lowRisk.length > 0 && (
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <Button size="sm" onClick={() => setSelected(lowRisk.map((a) => a.id))}>Select low-risk</Button>
            <Button size="sm" variant="primary" onClick={() => setBatchOpen(true)} disabled={busy || selected.length === 0}>Approve selected ({selected.length})</Button>
          </div>
        )}
      </div>
      {conflicts && !bannerDismissed && (
        <div role="region" aria-label="Two-person approval policy" style={{ position: 'relative' }}>
          <div role="alert" style={{ padding: '0.8rem 1rem', border: '1px solid var(--yellow-border)', background: 'var(--yellow-muted)', borderRadius: 8, color: 'var(--fg)', fontSize: '0.78rem' }}>
            <strong>Two-person rule active.</strong> Orders over $500 USDC require a maker and a different checker. Requests submitted by your account cannot be approved by you. <Link href="/dashboard/settings" style={{ color: 'inherit', textDecoration: 'underline' }}>Review organisation policy settings</Link>.
            <button aria-label="Dismiss two-person rule alert" onClick={() => { sessionStorage.setItem('stellar_card.two_person_banner_dismissed', '1'); setBannerDismissed(true); }} style={{ position: 'absolute', top: 8, right: 10, border: 0, background: 'transparent', color: 'inherit', cursor: 'pointer', fontSize: '1rem' }}>×</button>
          </div>
        </div>
      )}
      <Card padding={0}>
        {approvals.length === 0 ? <EmptyState title="No pending approvals" description="Orders that exceed an agent's approval threshold will land here for review." /> : (
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead><tr><th><input type="checkbox" aria-label="Select all low-risk approvals" checked={lowRisk.length > 0 && lowRisk.every((a) => selected.includes(a.id))} onChange={(event) => setSelected(event.target.checked ? lowRisk.map((a) => a.id) : [])} /></th><th>Agent</th><th>Order</th><th>Amount</th><th>Risk</th><th>Requested</th><th>Expires</th><th>Decision</th></tr></thead>
              <tbody>{approvals.map((a) => {
                const conflict = violatesTwoPersonRule(a, user);
                const low = lowRiskIds.has(a.id);
                return <tr key={a.id}>
                  <td><input type="checkbox" aria-label={`Select approval ${a.order_id}`} checked={selected.includes(a.id)} onChange={() => toggle(a.id)} disabled={!low || conflict || busy} /></td>
                  <td><span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--fg)' }}>{a.api_key_label || a.api_key_id.slice(0, 8)}</span> <Pill tone="yellow" pulse>Pending</Pill></td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>{a.order_id.slice(0, 12)}</td>
                  <td><strong style={{ fontFamily: 'var(--font-mono)' }}>{formatUsd(a.amount_usdc)}</strong></td>
                  <td><Pill tone={low ? 'green' : 'neutral'}>{a.risk_level || (low ? 'low' : 'review')}</Pill></td>
                  <td style={{ color: 'var(--fg-dim)', fontSize: '0.72rem' }}>{timeAgo(a.requested_at)}</td>
                  <td style={{ color: 'var(--fg-dim)', fontSize: '0.72rem' }}>{timeAgo(a.expires_at)}</td>
                  <td><div style={{ display: 'inline-flex', gap: '0.4rem' }}><Button size="sm" variant="danger" onClick={() => setRejectTarget(a.id)} disabled={busy}>Reject</Button><Button size="sm" variant="primary" onClick={() => decide(a.id, true)} disabled={busy || conflict}>Approve</Button></div></td>
                </tr>;
              })}</tbody>
            </table>
          </div>
        )}
      </Card>
      <Modal open={batchOpen} onClose={() => setBatchOpen(false)} title="Approve selected orders" role="alertdialog" description="Confirm the low-risk approval batch before submitting it.">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <p style={{ margin: 0, color: 'var(--fg-dim)', fontSize: '0.8rem' }}>{selected.length} low-risk order{selected.length === 1 ? '' : 's'} selected for approval.</p>
          <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '1.1rem' }}>{formatUsd(approvals.filter((a) => selected.includes(a.id)).reduce((sum, a) => sum + Number(a.amount_usdc), 0))} total</strong>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}><Button onClick={() => setBatchOpen(false)}>Cancel</Button><Button variant="primary" disabled={busy} onClick={approveSelected}>Approve batch</Button></div>
        </div>
      </Modal>
      <Modal open={!!rejectTarget} onClose={() => setRejectTarget(null)} title="Reject order" role="alertdialog" description="A reason is required so the requester and audit log understand this decision.">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <label htmlFor="rejection-reason">Rejection reason</label>
          <Input id="rejection-reason" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Explain what needs to change…" aria-required="true" />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}><Button onClick={() => setRejectTarget(null)}>Cancel</Button><Button variant="danger" disabled={!reason.trim() || busy} onClick={() => rejectTarget && decide(rejectTarget, false)}>Reject order</Button></div>
        </div>
      </Modal>
    </div>
  );
}

// Platform users — every authenticated operator across every dashboard.

'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDashboard } from '../../_lib/DashboardProvider';
import { PageContainer } from '../../_ui/PageContainer';
import { PageHeader } from '../../_ui/PageHeader';
import { Card } from '../../_ui/Card';
import { Pill } from '../../_ui/Pill';
import { EmptyState } from '../../_ui/EmptyState';
import { Modal } from '../../_ui/Modal';
import {
  fetchPlatformUsers,
  fetchPlatformDashboards,
  updatePlatformUserRole,
  revokePlatformUserSessions,
  type PlatformUser,
  type PlatformDashboard,
} from '../../_lib/api';
import { timeAgo } from '../../_lib/format';

const ROLES = ['owner', 'admin', 'operator', 'viewer'] as const;
type Role = (typeof ROLES)[number];

function roleTone(role: string): 'green' | 'yellow' | 'neutral' {
  if (role === 'owner') return 'green';
  if (role === 'admin') return 'yellow';
  return 'neutral';
}

interface ConfirmState {
  kind: 'role' | 'revoke';
  userId: string;
  email: string;
  newRole?: Role;
}

export default function PlatformUsersPage() {
  const router = useRouter();
  const { user } = useDashboard();
  const [users, setUsers] = useState<PlatformUser[] | null>(null);
  const [dashboards, setDashboards] = useState<PlatformDashboard[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const confirmBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (user && !user.is_platform_owner) router.replace('/dashboard/overview');
  }, [user, router]);

  useEffect(() => {
    if (!user?.is_platform_owner) return;
    let cancelled = false;
    const load = async () => {
      try {
        const [u, d] = await Promise.all([fetchPlatformUsers(), fetchPlatformDashboards()]);
        if (!cancelled) {
          setUsers(u);
          setDashboards(d);
        }
      } catch (err) {
        if (!cancelled) setError((err as Error).message);
      }
    };
    void load();
    const t = setInterval(load, 30_000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [user?.is_platform_owner]);

  if (!user?.is_platform_owner) return null;

  const isSelf = (u: PlatformUser) => u.email === user.email;

  const handleRoleChange = (u: PlatformUser, newRole: Role) => {
    if (isSelf(u)) return;
    setActionError(null);
    setConfirm({ kind: 'role', userId: u.id, email: u.email, newRole });
  };

  const handleRevoke = (u: PlatformUser) => {
    if (isSelf(u)) return;
    setActionError(null);
    setConfirm({ kind: 'revoke', userId: u.id, email: u.email });
  };

  const handleConfirm = async () => {
    if (!confirm) return;
    setBusy(true);
    setActionError(null);
    try {
      if (confirm.kind === 'role' && confirm.newRole) {
        await updatePlatformUserRole(confirm.userId, confirm.newRole);
        setUsers((prev) =>
          prev
            ? prev.map((u) => (u.id === confirm.userId ? { ...u, role: confirm.newRole! } : u))
            : prev,
        );
      } else if (confirm.kind === 'revoke') {
        await revokePlatformUserSessions(confirm.userId);
        setUsers((prev) =>
          prev
            ? prev.map((u) => (u.id === confirm.userId ? { ...u, active_sessions: 0 } : u))
            : prev,
        );
      }
      setConfirm(null);
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageContainer>
      <PageHeader title="All users" subtitle="Every authenticated operator and their dashboard" />

      {error && (
        <Card title="Error">
          <div style={{ color: 'var(--red)', fontSize: '0.8rem' }}>{error}</div>
        </Card>
      )}

      <Card title={`Users (${users?.length ?? 0})`} padding={0}>
        {users === null ? (
          <EmptyState title="Loading…" />
        ) : users.length === 0 ? (
          <EmptyState title="No users" />
        ) : (
          <table>
            <thead>
              <tr>
                <th>Email</th>
                <th>Role</th>
                <th>Dashboard</th>
                <th style={{ textAlign: 'right' }}>Agents</th>
                <th style={{ textAlign: 'right' }}>Orders</th>
                <th>Sessions</th>
                <th>Joined</th>
                <th>Last login</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td style={{ fontWeight: 500 }}>
                    {u.email}
                    {isSelf(u) && (
                      <span style={{ marginLeft: '0.4rem', fontSize: '0.62rem', color: 'var(--fg-dim)' }}>
                        (you)
                      </span>
                    )}
                  </td>
                  <td>
                    <Pill tone={roleTone(u.role)}>{u.role}</Pill>
                  </td>
                  <td style={{ fontSize: '0.72rem', color: 'var(--fg-muted)' }}>
                    {u.dashboard_name || '—'}
                    {u.dashboard_frozen ? (
                      <span style={{ marginLeft: '0.4rem' }}>
                        <Pill tone="red">frozen</Pill>
                      </span>
                    ) : null}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                    {u.agent_count}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                    {u.order_count}
                  </td>
                  <td style={{ fontSize: '0.68rem' }}>
                    {u.active_sessions > 0 ? (
                      <Pill tone="green">{u.active_sessions} active</Pill>
                    ) : (
                      <span style={{ color: 'var(--fg-dim)' }}>—</span>
                    )}
                  </td>
                  <td style={{ fontSize: '0.68rem', color: 'var(--fg-dim)' }}>
                    {timeAgo(u.created_at)}
                  </td>
                  <td style={{ fontSize: '0.68rem', color: 'var(--fg-dim)' }}>
                    {u.last_login_at ? timeAgo(u.last_login_at) : 'never'}
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {isSelf(u) ? (
                      <span
                        style={{ fontSize: '0.68rem', color: 'var(--fg-dim)' }}
                        title="You cannot modify your own account"
                      >
                        —
                      </span>
                    ) : (
                      <span style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <select
                          aria-label={`Change role for ${u.email}`}
                          value={u.role}
                          onChange={(e) => handleRoleChange(u, e.target.value as Role)}
                          style={{ fontSize: '0.72rem' }}
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                        <button
                          aria-label={`Revoke sessions for ${u.email}`}
                          disabled={u.active_sessions === 0}
                          onClick={() => handleRevoke(u)}
                          style={{ fontSize: '0.68rem' }}
                        >
                          Revoke
                        </button>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Card title={`Dashboards (${dashboards?.length ?? 0})`} padding={0}>
        {dashboards === null ? (
          <EmptyState title="Loading…" />
        ) : dashboards.length === 0 ? (
          <EmptyState title="No dashboards" />
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Owner</th>
                <th style={{ textAlign: 'right' }}>Agents</th>
                <th style={{ textAlign: 'right' }}>Orders (24h)</th>
                <th style={{ textAlign: 'right' }}>Orders total</th>
                <th style={{ textAlign: 'right' }}>Delivered volume</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {dashboards.map((d) => (
                <tr key={d.id}>
                  <td>
                    <div style={{ fontWeight: 500 }}>{d.name}</div>
                    <div
                      style={{
                        fontSize: '0.62rem',
                        color: 'var(--fg-dim)',
                        fontFamily: 'var(--font-mono)',
                      }}
                    >
                      {d.id.slice(0, 8)}
                    </div>
                  </td>
                  <td style={{ fontSize: '0.72rem' }}>
                    {d.owner_email || '—'}
                    {d.frozen ? (
                      <span style={{ marginLeft: '0.4rem' }}>
                        <Pill tone="red">frozen</Pill>
                      </span>
                    ) : null}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                    {d.agent_count}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                    {d.orders_24h}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                    {d.order_count}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                    ${Number(d.delivered_volume_usd || 0).toFixed(2)}
                  </td>
                  <td style={{ fontSize: '0.68rem', color: 'var(--fg-dim)' }}>
                    {timeAgo(d.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Modal
        open={confirm !== null}
        onClose={() => { if (!busy) setConfirm(null); }}
        role="alertdialog"
        size="sm"
        title={confirm?.kind === 'role' ? 'Change user role' : 'Revoke sessions'}
        initialFocusRef={confirmBtnRef}
        footer={
          <span style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
            <button onClick={() => setConfirm(null)} disabled={busy} style={{ fontSize: '0.8rem' }}>
              Cancel
            </button>
            <button
              ref={confirmBtnRef}
              onClick={() => void handleConfirm()}
              disabled={busy}
              style={{ fontSize: '0.8rem', fontWeight: 600 }}
            >
              {busy ? 'Working…' : 'Confirm'}
            </button>
          </span>
        }
      >
        {confirm?.kind === 'role' && (
          <p style={{ margin: 0, fontSize: '0.8rem' }}>
            Change <strong>{confirm.email}</strong> to role <strong>{confirm.newRole}</strong>?
          </p>
        )}
        {confirm?.kind === 'revoke' && (
          <p style={{ margin: 0, fontSize: '0.8rem' }}>
            Revoke all active sessions for <strong>{confirm.email}</strong>? They will be signed
            out immediately.
          </p>
        )}
        {actionError && (
          <p style={{ margin: '0.5rem 0 0', fontSize: '0.75rem', color: 'var(--red)' }}>
            {actionError}
          </p>
        )}
      </Modal>
    </PageContainer>
  );
}

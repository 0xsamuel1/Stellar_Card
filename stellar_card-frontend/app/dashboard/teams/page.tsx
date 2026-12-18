'use client';

import { useState } from 'react';
import { useDashboard } from '../_lib/DashboardProvider';
import { Button } from '../_ui/Button';
import { Card } from '../_ui/Card';
import { Input } from '../_ui/Input';
import { LabeledRow } from '../_ui/LabeledRow';
import { Modal } from '../_ui/Modal';
import { PageContainer } from '../_ui/PageContainer';
import { PageHeader } from '../_ui/PageHeader';
import { Pill } from '../_ui/Pill';
import { Toggle } from '../_ui/Toggle';
import { useToast } from '../_ui/Toast';
import { normalizeRole, type Role } from '../_lib/permissions';

type Member = {
  id: string;
  email: string;
  role: Role;
  lastActive: string;
  joined: string;
  owner?: boolean;
};
const INITIAL_MEMBERS: Member[] = [
  {
    id: 'owner',
    email: 'owner@stellarcard.example',
    role: 'owner',
    lastActive: 'Just now',
    joined: '2 months ago',
    owner: true,
  },
  {
    id: 'finance',
    email: 'finance@example.com',
    role: 'admin',
    lastActive: '2h ago',
    joined: '3d ago',
  },
  {
    id: 'ops',
    email: 'ops@example.com',
    role: 'operator',
    lastActive: 'Yesterday',
    joined: '2w ago',
  },
  {
    id: 'analyst',
    email: 'analyst@example.com',
    role: 'viewer',
    lastActive: '3d ago',
    joined: '1 month ago',
  },
type Member = { id: string; email: string; role: Role; lastActive: string; joined: string; owner?: boolean };
const INITIAL_MEMBERS: Member[] = [
  { id: 'owner', email: 'owner@stellarcard.example', role: 'owner', lastActive: 'Just now', joined: '2 months ago', owner: true },
  { id: 'finance', email: 'finance@example.com', role: 'admin', lastActive: '2h ago', joined: '3d ago' },
  { id: 'ops', email: 'ops@example.com', role: 'operator', lastActive: 'Yesterday', joined: '2w ago' },
  { id: 'analyst', email: 'analyst@example.com', role: 'viewer', lastActive: '3d ago', joined: '1 month ago' },
];
const ACTIVITY = [
  ['Today, 09:42', 'owner@stellarcard.example', 'Signed in from a new browser'],
  ['Yesterday, 16:18', 'finance@example.com', 'Updated approval threshold to $500'],
  ['2 days ago', 'owner@stellarcard.example', 'Changed organisation branding'],
  ['3 days ago', 'finance@example.com', 'Added a team member'],
];

export default function TeamsPage() {
  const { user, info } = useDashboard();
  const toast = useToast();
  const [members, setMembers] = useState<Member[]>(() =>
    INITIAL_MEMBERS.map((member) => ({
      ...member,
      email: member.id === 'owner' ? user?.email || member.email : member.email,
    })),
  );
  const [removeTarget, setRemoveTarget] = useState<Member | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Role>('operator');
  const [members, setMembers] = useState<Member[]>(() => INITIAL_MEMBERS.map((member) => ({ ...member, email: member.id === 'owner' ? user?.email || member.email : member.email })));
  const [removeTarget, setRemoveTarget] = useState<Member | null>(null);
  const [reassignTo, setReassignTo] = useState('');
  const [dailyLimit, setDailyLimit] = useState('10000');
  const [approvalLimit, setApprovalLimit] = useState('500');
  const [requireApproval, setRequireApproval] = useState(true);
  const [orgName, setOrgName] = useState(info?.name || 'Stellar Card');
  const [tagline, setTagline] = useState('Payments that move at the speed of your business.');
  const [brandColor, setBrandColor] = useState('#45d483');
  const role = normalizeRole(user?.role);
  const reassignmentRequired = removeTarget?.role === 'admin' || removeTarget?.role === 'operator';
  const eligibleReassignments = members.filter(
    (member) => member.id !== removeTarget?.id && member.role !== 'viewer',
  );
  const eligibleReassignments = members.filter((member) => member.id !== removeTarget?.id && member.role !== 'viewer');

  function removeMember() {
    if (!removeTarget) return;
    setMembers((current) => current.filter((member) => member.id !== removeTarget.id));
    setRemoveTarget(null);
    setReassignTo('');
    toast.push(`${removeTarget.email} was removed from the organisation`, 'success');
  }

  function inviteMember() {
    const email = inviteEmail.trim();
    if (!email || !email.includes('@')) return;
    setMembers((current) => [
      ...current,
      {
        id: `invite-${Date.now()}`,
        email,
        role: inviteRole,
        lastActive: 'Invited',
        joined: 'Pending',
      },
    ]);
    setInviteEmail('');
    setInviteOpen(false);
    toast.push(`Invitation sent to ${email}`, 'success');
  }

  return (
    <PageContainer>
      <PageHeader
        title="Organisation"
        subtitle="Manage people, spend controls, activity, and the public profile."
        actions={<Pill tone="green">{role}</Pill>}
      />
      <Card
        title="Team members"
        padding={0}
        actions={
          <Button size="sm" variant="primary" onClick={() => setInviteOpen(true)}>
            + Invite member
          </Button>
        }
      >
        <table>
          <thead>
            <tr>
              <th>Member</th>
              <th>Role</th>
              <th>Last active</th>
              <th>Joined</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <tr key={member.id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <Avatar email={member.email} />
                    <div style={{ fontSize: '0.8rem' }}>
                      {member.email}
                      {member.owner && (
                        <div style={{ color: 'var(--fg-dim)', fontSize: '0.66rem' }}>you</div>
                      )}
                    </div>
                  </div>
                </td>
                <td>
                  <Pill tone={member.role === 'owner' ? 'green' : 'neutral'}>{member.role}</Pill>
                </td>
                <td style={{ color: 'var(--fg-dim)', fontSize: '0.72rem' }}>{member.lastActive}</td>
                <td style={{ color: 'var(--fg-dim)', fontSize: '0.72rem' }}>{member.joined}</td>
                <td style={{ textAlign: 'right' }}>
                  {member.owner ? (
                    <Pill tone="neutral">Can&apos;t remove owner</Pill>
                  ) : (
                    <Button size="sm" variant="danger" onClick={() => setRemoveTarget(member)}>
                      Remove
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '1.25rem',
        }}
      >
        <Card title="Spending & approval policy">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <LabeledRow
              label="Organisation daily limit"
              description="Maximum combined spend across all agents."
            >
              <Input
                prefix="$"
                suffix="USDC"
                inputMode="decimal"
                value={dailyLimit}
                onChange={(event) => setDailyLimit(event.target.value)}
                aria-label="Organisation daily spending limit"
              />
            </LabeledRow>
            <LabeledRow
              label="Approval threshold"
              description="Orders above this amount require a second reviewer."
            >
              <Input
                prefix="$"
                suffix="USDC"
                inputMode="decimal"
                value={approvalLimit}
                onChange={(event) => setApprovalLimit(event.target.value)}
                aria-label="Approval threshold"
              />
            </LabeledRow>
            <Toggle
              checked={requireApproval}
              onChange={setRequireApproval}
              label="Require approval for high-value orders"
              description="A second team member must approve before fulfillment."
            />
            <Button
              variant="primary"
              onClick={() => toast.push('Spending and approval policy saved', 'success')}
            >
              Save policy
            </Button>
          </div>
        </Card>
        <Card title="Organisation profile & branding">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <LabeledRow label="Organisation name">
              <Input
                value={orgName}
                onChange={(event) => setOrgName(event.target.value)}
                aria-label="Organisation name"
              />
            </LabeledRow>
            <LabeledRow label="Tagline">
              <Input
                value={tagline}
                onChange={(event) => setTagline(event.target.value)}
                aria-label="Organisation tagline"
              />
            </LabeledRow>
            <LabeledRow
              label="Accent colour"
              description="Used for receipts and dashboard highlights."
            >
              <Input
                type="color"
                value={brandColor}
                onChange={(event) => setBrandColor(event.target.value)}
                aria-label="Brand accent colour"
                style={{ height: 30, padding: 0 }}
              />
            </LabeledRow>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.7rem',
                padding: '0.65rem 0.75rem',
                border: '1px solid var(--border)',
                borderRadius: 8,
              }}
            >
              <span
                style={{ width: 28, height: 28, borderRadius: 7, background: brandColor }}
                aria-hidden="true"
              />
              <div>
                <strong style={{ fontSize: '0.8rem' }}>{orgName || 'Organisation name'}</strong>
                <div style={{ color: 'var(--fg-dim)', fontSize: '0.7rem' }}>
                  {tagline || 'Add a tagline'}
                </div>
              </div>
            </div>
            <Button
              variant="primary"
              onClick={() => toast.push('Organisation profile updated', 'success')}
            >
              Save profile
            </Button>
          </div>
        </Card>
      </div>
      <Card title="Team activity" actions={<Pill tone="neutral">Last 30 days</Pill>}>
        <ol
          style={{
            listStyle: 'none',
            padding: 0,
            margin: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: '0.9rem',
          }}
        >
          {ACTIVITY.map(([when, actor, action]) => (
            <li
              key={`${when}-${action}`}
              style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: 'var(--green)',
                  marginTop: 5,
                  flexShrink: 0,
                }}
                aria-hidden="true"
              />
              <div style={{ fontSize: '0.78rem' }}>
                <span>{action}</span>
                <div style={{ color: 'var(--fg-dim)', fontSize: '0.68rem', marginTop: 2 }}>
                  {actor} · {when}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </Card>
      <Modal
        open={!!removeTarget}
        onClose={() => setRemoveTarget(null)}
        title="Remove team member"
        role="alertdialog"
        description="Removing a member immediately revokes their dashboard access."
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div
            style={{
              background: 'var(--red-muted)',
              border: '1px solid var(--red-border)',
              borderRadius: 8,
              padding: '0.8rem',
              color: 'var(--fg)',
              fontSize: '0.78rem',
              lineHeight: 1.5,
            }}
          >
            <strong>Reassignment warning:</strong>{' '}
            {reassignmentRequired
              ? 'This member may own active approvals or agent policies. Reassign those responsibilities before continuing.'
              : 'Review access before continuing.'}
          </div>
          {reassignmentRequired && (
            <LabeledRow label="Reassign responsibilities to">
              <select
                value={reassignTo}
                onChange={(event) => setReassignTo(event.target.value)}
                aria-label="Reassign responsibilities to"
                style={{
                  background: 'var(--surface-2)',
                  color: 'var(--fg)',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  padding: '0.5rem',
                  width: '100%',
                }}
              >
                <option value="">Select a teammate</option>
                {eligibleReassignments.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.email}
                  </option>
                ))}
              </select>
            </LabeledRow>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <Button onClick={() => setRemoveTarget(null)}>Keep member</Button>
            <Button
              variant="danger"
              disabled={reassignmentRequired && !reassignTo}
              onClick={removeMember}
            >
              Remove member
            </Button>
          </div>
        </div>
      </Modal>
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite a team member"
        description="Choose the least-privileged role that lets your teammate do their work."
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <LabeledRow label="Email address">
            <Input
              type="email"
              value={inviteEmail}
              onChange={(event) => setInviteEmail(event.target.value)}
              placeholder="colleague@example.com"
              aria-label="Invitee email address"
              autoFocus
            />
          </LabeledRow>
          <LabeledRow label="Role">
            <select
              value={inviteRole}
              onChange={(event) => setInviteRole(event.target.value as Role)}
              aria-label="Invitee role"
              style={{
                width: '100%',
                background: 'var(--surface-2)',
                color: 'var(--fg)',
                border: '1px solid var(--border)',
                borderRadius: 6,
                padding: '0.5rem',
              }}
            >
              <option value="admin">Admin — manage settings and agents</option>
              <option value="operator">Operator — operate agents and approvals</option>
              <option value="viewer">Viewer — read-only access</option>
            </select>
          </LabeledRow>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <Button onClick={() => setInviteOpen(false)}>Cancel</Button>
            <Button variant="primary" disabled={!inviteEmail.includes('@')} onClick={inviteMember}>
              Send invitation
            </Button>
          </div>
        </div>
      </Modal>
    setRemoveTarget(null); setReassignTo('');
    toast.push(`${removeTarget.email} was removed from the organisation`, 'success');
  }

  return (
    <PageContainer>
      <PageHeader title="Organisation" subtitle="Manage people, spend controls, activity, and the public profile." actions={<Pill tone="green">{role}</Pill>} />
      <Card title="Team members" padding={0} actions={<Button size="sm" variant="primary" onClick={() => toast.push('Invitation flow is coming next', 'success')}>+ Invite member</Button>}>
        <table><thead><tr><th>Member</th><th>Role</th><th>Last active</th><th>Joined</th><th style={{ textAlign: 'right' }}>Actions</th></tr></thead><tbody>{members.map((member) => <tr key={member.id}><td><div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}><Avatar email={member.email} /><div style={{ fontSize: '0.8rem' }}>{member.email}{member.owner && <div style={{ color: 'var(--fg-dim)', fontSize: '0.66rem' }}>you</div>}</div></div></td><td><Pill tone={member.role === 'owner' ? 'green' : 'neutral'}>{member.role}</Pill></td><td style={{ color: 'var(--fg-dim)', fontSize: '0.72rem' }}>{member.lastActive}</td><td style={{ color: 'var(--fg-dim)', fontSize: '0.72rem' }}>{member.joined}</td><td style={{ textAlign: 'right' }}>{member.owner ? <Pill tone="neutral">Can&apos;t remove owner</Pill> : <Button size="sm" variant="danger" onClick={() => setRemoveTarget(member)}>Remove</Button>}</td></tr>)}</tbody></table>
      </Card>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
        <Card title="Spending & approval policy"><div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}><LabeledRow label="Organisation daily limit" description="Maximum combined spend across all agents."><Input prefix="$" suffix="USDC" inputMode="decimal" value={dailyLimit} onChange={(event) => setDailyLimit(event.target.value)} aria-label="Organisation daily spending limit" /></LabeledRow><LabeledRow label="Approval threshold" description="Orders above this amount require a second reviewer."><Input prefix="$" suffix="USDC" inputMode="decimal" value={approvalLimit} onChange={(event) => setApprovalLimit(event.target.value)} aria-label="Approval threshold" /></LabeledRow><Toggle checked={requireApproval} onChange={setRequireApproval} label="Require approval for high-value orders" description="A second team member must approve before fulfillment." /><Button variant="primary" onClick={() => toast.push('Spending and approval policy saved', 'success')}>Save policy</Button></div></Card>
        <Card title="Organisation profile & branding"><div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}><LabeledRow label="Organisation name"><Input value={orgName} onChange={(event) => setOrgName(event.target.value)} aria-label="Organisation name" /></LabeledRow><LabeledRow label="Tagline"><Input value={tagline} onChange={(event) => setTagline(event.target.value)} aria-label="Organisation tagline" /></LabeledRow><LabeledRow label="Accent colour" description="Used for receipts and dashboard highlights."><Input type="color" value={brandColor} onChange={(event) => setBrandColor(event.target.value)} aria-label="Brand accent colour" style={{ height: 30, padding: 0 }} /></LabeledRow><div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', padding: '0.65rem 0.75rem', border: '1px solid var(--border)', borderRadius: 8 }}><span style={{ width: 28, height: 28, borderRadius: 7, background: brandColor }} aria-hidden="true" /><div><strong style={{ fontSize: '0.8rem' }}>{orgName || 'Organisation name'}</strong><div style={{ color: 'var(--fg-dim)', fontSize: '0.7rem' }}>{tagline || 'Add a tagline'}</div></div></div><Button variant="primary" onClick={() => toast.push('Organisation profile updated', 'success')}>Save profile</Button></div></Card>
      </div>
      <Card title="Team activity" actions={<Pill tone="neutral">Last 30 days</Pill>}><ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>{ACTIVITY.map(([when, actor, action]) => <li key={`${when}-${action}`} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--green)', marginTop: 5, flexShrink: 0 }} aria-hidden="true" /><div style={{ fontSize: '0.78rem' }}><span>{action}</span><div style={{ color: 'var(--fg-dim)', fontSize: '0.68rem', marginTop: 2 }}>{actor} · {when}</div></div></li>)}</ol></Card>
      <Modal open={!!removeTarget} onClose={() => setRemoveTarget(null)} title="Remove team member" role="alertdialog" description="Removing a member immediately revokes their dashboard access."><div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}><div style={{ background: 'var(--red-muted)', border: '1px solid var(--red-border)', borderRadius: 8, padding: '0.8rem', color: 'var(--fg)', fontSize: '0.78rem', lineHeight: 1.5 }}><strong>Reassignment warning:</strong> {reassignmentRequired ? 'This member may own active approvals or agent policies. Reassign those responsibilities before continuing.' : 'Review access before continuing.'}</div>{reassignmentRequired && <LabeledRow label="Reassign responsibilities to"><select value={reassignTo} onChange={(event) => setReassignTo(event.target.value)} aria-label="Reassign responsibilities to" style={{ background: 'var(--surface-2)', color: 'var(--fg)', border: '1px solid var(--border)', borderRadius: 6, padding: '0.5rem', width: '100%' }}><option value="">Select a teammate</option>{eligibleReassignments.map((member) => <option key={member.id} value={member.id}>{member.email}</option>)}</select></LabeledRow>}<div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}><Button onClick={() => setRemoveTarget(null)}>Keep member</Button><Button variant="danger" disabled={reassignmentRequired && !reassignTo} onClick={removeMember}>Remove member</Button></div></div></Modal>
    </PageContainer>
  );
}

function Avatar({ email }: { email: string }) {
  return (
    <div
      aria-hidden="true"
      style={{
        width: 28,
        height: 28,
        borderRadius: '50%',
        background: 'var(--green-muted)',
        border: '1px solid var(--green-border)',
        color: 'var(--green)',
        fontFamily: 'var(--font-mono)',
        fontSize: '0.7rem',
        fontWeight: 700,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {email[0]?.toUpperCase() || '?'}
    </div>
  );
}
function Avatar({ email }: { email: string }) { return <div aria-hidden="true" style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--green-muted)', border: '1px solid var(--green-border)', color: 'var(--green)', fontFamily: 'var(--font-mono)', fontSize: '0.7rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{email[0]?.toUpperCase() || '?'}</div>; }

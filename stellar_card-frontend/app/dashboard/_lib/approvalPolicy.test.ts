import { describe, expect, it } from 'vitest';
import {
  isLowRiskApproval,
  pendingLowRiskApprovals,
  violatesTwoPersonRule,
} from './approvalPolicy';
import type { ApprovalRequest } from './types';

const approval = (overrides: Partial<ApprovalRequest> = {}): ApprovalRequest => ({
  id: 'approval-1',
  api_key_id: 'key-1',
  order_id: 'order-1',
  amount_usdc: '25',
  agent_note: null,
  status: 'pending',
  requested_at: new Date().toISOString(),
  expires_at: new Date(Date.now() + 60_000).toISOString(),
  decided_at: null,
  decision_note: null,
  api_key_label: 'Checkout',
  ...overrides,
});

describe('approval policy helpers', () => {
  it('uses explicit risk metadata when it is available', () => {
    expect(isLowRiskApproval(approval({ amount_usdc: '500', risk_level: 'low' }))).toBe(true);
    expect(isLowRiskApproval(approval({ amount_usdc: '25', risk_level: 'high' }))).toBe(false);
  });

  it('falls back to the existing amount policy when risk metadata is absent', () => {
    expect(isLowRiskApproval(approval({ amount_usdc: '500' }))).toBe(true);
    expect(isLowRiskApproval(approval({ amount_usdc: '500.01' }))).toBe(false);
  });

  it('returns only pending low-risk approvals for batch actions', () => {
    expect(
      pendingLowRiskApprovals([
        approval({ id: 'low' }),
        approval({ id: 'decided', status: 'approved' }),
        approval({ id: 'high', amount_usdc: '101' }),
      ]).map((item) => item.id),
    ).toEqual(['low']);
  });

  it('blocks a requester from deciding their own approval', () => {
    expect(
      violatesTwoPersonRule(
        approval({ requested_by_email: 'Operator@Example.com' }),
        { id: 'u1', email: 'operator@example.com', role: 'admin' },
      ),
    ).toBe(true);
    expect(
      violatesTwoPersonRule(
        approval({ requested_by_email: 'other@example.com' }),
        { id: 'u1', email: 'operator@example.com', role: 'admin' },
      ),
    ).toBe(false);
  });
});

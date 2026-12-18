import type { ApprovalRequest, User } from './types';

export const LOW_RISK_MAX_USDC = 500;

export function isLowRiskApproval(approval: ApprovalRequest): boolean {
  if (approval.risk_level) return approval.risk_level.toLowerCase() === 'low';
  const amount = Number.parseFloat(approval.amount_usdc);
  return Number.isFinite(amount) && amount <= LOW_RISK_MAX_USDC;
}

export function violatesTwoPersonRule(approval: ApprovalRequest, user: User | null): boolean {
  if (!user) return false;
  if (approval.requested_by_user_id && approval.requested_by_user_id === user.id) return true;
  return Boolean(
    approval.requested_by_email &&
      user.email &&
      approval.requested_by_email.toLowerCase() === user.email.toLowerCase(),
  );
}

export function pendingLowRiskApprovals(approvals: ApprovalRequest[]): ApprovalRequest[] {
  return approvals.filter((approval) => isLowRiskApproval(approval) && approval.status === 'pending');
}

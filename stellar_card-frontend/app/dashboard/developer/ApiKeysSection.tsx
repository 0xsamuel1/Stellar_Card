'use client';

import { useMemo, useReducer } from 'react';
import { Card } from '../_ui/Card';
import { Button } from '../_ui/Button';
import { Pill } from '../_ui/Pill';
import { Modal } from '../_ui/Modal';
import { EmptyState } from '../_ui/EmptyState';
import { AgentStatePill } from '../_ui/AgentStatePill';
import { revokeApiKey } from '../_lib/api';
import { formatUsd, timeAgo, truncateAddress } from '../_lib/format';
import type { AgentStateName, ApiKey } from '../_lib/types';

export interface ActiveKeyAgent {
  id: string;
  label: string;
  state: AgentStateName;
  lastUsedAt: string | null;
}

/**
 * Returns automated agents that are currently actively relying on `key`.
 * Disabled or suspended keys cannot serve active automated traffic.
 */
export function getActiveAgentsForApiKey(key: ApiKey): ActiveKeyAgent[] {
  if (key.enabled === 0 || key.suspended !== 0) {
    return [];
  }

  const state: AgentStateName = key.agent?.state ?? 'unknown';
  const isActivelyUsingKey =
    state === 'active' || (key.agent === undefined && key.last_used_at !== null);

  if (!isActivelyUsingKey) {
    return [];
  }

  return [
    {
      id: key.id,
      label: key.label || 'Unnamed agent',
      state: key.agent ? state : 'active',
      lastUsedAt: key.last_used_at,
    },
  ];
}

export interface RevocationFlowState {
  pendingKey: ApiKey | null;
  revokedIds: ReadonlySet<string>;
  revoking: boolean;
  error: string | null;
}

export type RevocationFlowAction =
  | { type: 'OPEN_DIALOG'; key: ApiKey }
  | { type: 'CLOSE_DIALOG' }
  | { type: 'REVOKE_START' }
  | { type: 'REVOKE_SUCCESS'; id: string }
  | { type: 'REVOKE_ERROR'; message: string };

export function createInitialRevocationState(
  initialRevokedIds: Iterable<string> = [],
): RevocationFlowState {
  return {
    pendingKey: null,
    revokedIds: new Set(initialRevokedIds),
    revoking: false,
    error: null,
  };
}

export function apiKeyRevocationReducer(
  state: RevocationFlowState,
  action: RevocationFlowAction,
): RevocationFlowState {
  switch (action.type) {
    case 'OPEN_DIALOG':
      return {
        ...state,
        pendingKey: action.key,
        error: null,
      };
    case 'CLOSE_DIALOG':
      if (state.revoking) return state;
      return {
        ...state,
        pendingKey: null,
        error: null,
      };
    case 'REVOKE_START':
      return {
        ...state,
        revoking: true,
        error: null,
      };
    case 'REVOKE_SUCCESS': {
      const next = new Set(state.revokedIds);
      next.add(action.id);
      return {
        pendingKey: null,
        revokedIds: next,
        revoking: false,
        error: null,
      };
    }
    case 'REVOKE_ERROR':
      return {
        ...state,
        revoking: false,
        error: action.message,
      };
  }
}

export async function executeApiKeyRevocation(
  target: ApiKey,
  onRevoke: (id: string) => Promise<void>,
  dispatch: (action: RevocationFlowAction) => void,
  callbacks?: {
    onRevoked?: (key: ApiKey) => void;
    onError?: (message: string) => void;
  },
): Promise<boolean> {
  dispatch({ type: 'REVOKE_START' });
  try {
    await onRevoke(target.id);
    dispatch({ type: 'REVOKE_SUCCESS', id: target.id });
    callbacks?.onRevoked?.(target);
    return true;
  } catch (err) {
    const message = (err as Error).message || 'Failed to revoke API key';
    dispatch({ type: 'REVOKE_ERROR', message });
    callbacks?.onError?.(message);
    return false;
  }
}

export interface ApiKeyRevokeModalProps {
  open: boolean;
  apiKey: ApiKey | null;
  activeAgents: ActiveKeyAgent[];
  revoking: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
}

export function ApiKeyRevokeModal({
  open,
  apiKey,
  activeAgents,
  revoking,
  error,
  onClose,
  onConfirm,
}: ApiKeyRevokeModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      role="alertdialog"
      size="md"
      title="Revoke API Key"
      description={
        apiKey
          ? `Key "${apiKey.label || apiKey.id}" (${apiKey.id}) will immediately stop authenticating requests.`
          : undefined
      }
      closeOnBackdropClick={!revoking}
      closeOnEscape={!revoking}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={revoking}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={revoking}>
            {revoking ? 'Revoking…' : 'Revoke Key Immediately'}
          </Button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        {activeAgents.length > 0 ? (
          <div
            role="alert"
            style={{
              padding: '0.85rem 1rem',
              borderRadius: 8,
              border: '1px solid var(--red-border)',
              background: 'var(--red-muted)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.55rem',
            }}
          >
            <div
              style={{
                fontSize: '0.78rem',
                fontWeight: 600,
                color: 'var(--red)',
              }}
            >
              Active automated {activeAgents.length === 1 ? 'agent is' : 'agents are'} currently
              using this key
            </div>
            <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--fg)' }}>
              Revoking this key will immediately interrupt payment and card operations for:
            </p>
            <ul
              data-testid="active-agents-warning-list"
              style={{
                margin: 0,
                paddingLeft: '1.15rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.35rem',
              }}
            >
              {activeAgents.map((agent) => (
                <li key={agent.id} style={{ fontSize: '0.76rem', color: 'var(--fg)' }}>
                  <strong>{agent.label}</strong>{' '}
                  <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--fg-dim)' }}>
                    ({agent.id})
                  </span>
                  {agent.lastUsedAt ? (
                    <span style={{ color: 'var(--fg-dim)' }}>
                      {' '}
                      — last active {timeAgo(agent.lastUsedAt)}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--fg-dim)' }}>
            No active automated agents are currently using this API key. Revocation takes effect
            immediately and cannot be undone.
          </p>
        )}

        {error && (
          <div
            role="alert"
            style={{
              fontSize: '0.74rem',
              color: 'var(--red)',
              padding: '0.55rem 0.75rem',
              borderRadius: 6,
              border: '1px solid var(--red-border)',
              background: 'var(--red-muted)',
            }}
          >
            {error}
          </div>
        )}
      </div>
    </Modal>
  );
}

export interface ApiKeysSectionProps {
  apiKeys: ApiKey[];
  canRevoke?: boolean;
  initialRevokedIds?: Iterable<string>;
  onRevoke?: (id: string) => Promise<void>;
  onRevoked?: (key: ApiKey) => void;
  onError?: (message: string) => void;
  getActiveAgents?: (key: ApiKey) => ActiveKeyAgent[];
}

export function ApiKeysSection({
  apiKeys,
  canRevoke = true,
  initialRevokedIds,
  onRevoke = revokeApiKey,
  onRevoked,
  onError,
  getActiveAgents = getActiveAgentsForApiKey,
}: ApiKeysSectionProps) {
  const [state, dispatch] = useReducer(
    apiKeyRevocationReducer,
    initialRevokedIds,
    createInitialRevocationState,
  );

  const activeAgents = useMemo(
    () => (state.pendingKey ? getActiveAgents(state.pendingKey) : []),
    [state.pendingKey, getActiveAgents],
  );

  async function handleConfirmRevoke() {
    if (!state.pendingKey || state.revoking) return;
    await executeApiKeyRevocation(state.pendingKey, onRevoke, dispatch, {
      onRevoked,
      onError,
    });
  }

  return (
    <>
      <Card title="API Keys" padding={0}>
        {apiKeys.length === 0 ? (
          <EmptyState
            title="No API keys yet"
            description="Create an agent to issue an API key and manage automated card spend."
          />
        ) : (
          <table>
            <thead>
              <tr>
                <th>Key</th>
                <th>Mode</th>
                <th>Status</th>
                <th>Spent</th>
                <th>Last used</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {apiKeys.map((key) => {
                const isRevoked = state.revokedIds.has(key.id);
                const agentState = (key.agent?.state ?? 'minted') as AgentStateName;
                const rowTextStyle: React.CSSProperties = isRevoked
                  ? {
                      textDecoration: 'line-through',
                      color: 'var(--fg-dim)',
                      opacity: 0.6,
                    }
                  : {};

                return (
                  <tr
                    key={key.id}
                    data-testid={`api-key-row-${key.id}`}
                    data-revoked={isRevoked ? 'true' : 'false'}
                  >
                    <td style={rowTextStyle}>
                      <div style={{ fontWeight: 600, color: 'var(--fg)' }}>
                        {key.label || 'Unnamed key'}
                      </div>
                      <div
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.68rem',
                          color: 'var(--fg-dim)',
                        }}
                      >
                        {truncateAddress(key.id, 8, 4)}
                      </div>
                    </td>
                    <td style={rowTextStyle}>
                      <Pill tone={key.mode === 'live' ? 'green' : 'amber'}>{key.mode}</Pill>
                    </td>
                    <td style={rowTextStyle}>
                      {isRevoked ? (
                        <Pill tone="red">Revoked</Pill>
                      ) : key.suspended ? (
                        <Pill tone="red">Suspended</Pill>
                      ) : key.enabled === 0 ? (
                        <Pill tone="neutral">Disabled</Pill>
                      ) : (
                        <AgentStatePill state={agentState} />
                      )}
                    </td>
                    <td
                      style={{
                        ...rowTextStyle,
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.75rem',
                      }}
                    >
                      {formatUsd(key.total_spent_usdc)}
                      {key.spend_limit_usdc ? ` / ${formatUsd(key.spend_limit_usdc)}` : ''}
                    </td>
                    <td style={{ ...rowTextStyle, color: 'var(--fg-dim)', fontSize: '0.72rem' }}>
                      {key.last_used_at ? timeAgo(key.last_used_at) : 'Never'}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Button
                        variant="danger"
                        size="sm"
                        disabled={!canRevoke || isRevoked}
                        onClick={() => dispatch({ type: 'OPEN_DIALOG', key })}
                      >
                        {isRevoked ? 'Revoked' : 'Revoke'}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>

      <ApiKeyRevokeModal
        open={state.pendingKey !== null}
        apiKey={state.pendingKey}
        activeAgents={activeAgents}
        revoking={state.revoking}
        error={state.error}
        onClose={() => dispatch({ type: 'CLOSE_DIALOG' })}
        onConfirm={handleConfirmRevoke}
      />
    </>
  );
}

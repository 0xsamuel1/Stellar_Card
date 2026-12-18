import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ApiKeyRevokeModal,
  ApiKeysSection,
  apiKeyRevocationReducer,
  createInitialRevocationState,
  executeApiKeyRevocation,
  getActiveAgentsForApiKey,
} from './ApiKeysSection';
import { revokeApiKey } from '../_lib/api';
import type { ApiKey } from '../_lib/types';

function makeApiKey(overrides: Partial<ApiKey> = {}): ApiKey {
  return {
    id: 'ak_live_1234567890abcdef',
    label: 'Checkout Agent Key',
    spend_limit_usdc: '250.00',
    total_spent_usdc: '42.50',
    default_webhook_url: null,
    wallet_public_key: 'GABC1234567890XYZ',
    enabled: 1,
    suspended: 0,
    last_used_at: new Date(Date.now() - 5 * 60_000).toISOString(),
    created_at: new Date(Date.now() - 86_400_000).toISOString(),
    policy_daily_limit_usdc: null,
    policy_single_tx_limit_usdc: null,
    policy_require_approval_above_usdc: null,
    policy_allowed_hours: null,
    policy_allowed_days: null,
    mode: 'live',
    rate_limit_rpm: null,
    expires_at: null,
    agent: {
      state: 'active',
      label: 'Active',
      detail: 'Running autonomous purchases',
      since: new Date().toISOString(),
      wallet_public_key: 'GABC1234567890XYZ',
    },
    ...overrides,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getActiveAgentsForApiKey', () => {
  it('returns active agent summary when key is enabled, unsuspended, and active', () => {
    const key = makeApiKey();
    const agents = getActiveAgentsForApiKey(key);
    expect(agents).toHaveLength(1);
    expect(agents[0].id).toBe(key.id);
    expect(agents[0].label).toBe('Checkout Agent Key');
    expect(agents[0].state).toBe('active');
  });

  it('returns empty list for inactive, disabled, or suspended keys', () => {
    expect(
      getActiveAgentsForApiKey(
        makeApiKey({
          last_used_at: null,
          agent: {
            state: 'minted',
            label: 'Minted',
            detail: null,
            since: null,
            wallet_public_key: null,
          },
        }),
      ),
    ).toEqual([]);
    expect(getActiveAgentsForApiKey(makeApiKey({ enabled: 0 }))).toEqual([]);
    expect(getActiveAgentsForApiKey(makeApiKey({ suspended: 1 }))).toEqual([]);
  });
});

describe('ApiKeysSection and ApiKeyRevokeModal markup', () => {
  it('renders a red Revoke button on API key rows', () => {
    const key = makeApiKey();
    const html = renderToStaticMarkup(<ApiKeysSection apiKeys={[key]} />);

    expect(html).toContain('data-testid="api-key-row-ak_live_1234567890abcdef"');
    expect(html).toContain('data-revoked="false"');
    expect(html).toContain('var(--red)');
    expect(html).toContain('>Revoke</button>');
  });

  it('renders confirmation dialog with active agents warning and Revoke Key Immediately CTA when open', () => {
    const key = makeApiKey();
    const agents = getActiveAgentsForApiKey(key);
    const closedHtml = renderToStaticMarkup(
      <ApiKeyRevokeModal
        open={false}
        apiKey={null}
        activeAgents={[]}
        revoking={false}
        error={null}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );
    expect(closedHtml).toBe('');

    const openHtml = renderToStaticMarkup(
      <ApiKeyRevokeModal
        open={true}
        apiKey={key}
        activeAgents={agents}
        revoking={false}
        error={null}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );
    expect(openHtml).toContain('role="alertdialog"');
    expect(openHtml).toContain('data-testid="active-agents-warning-list"');
    expect(openHtml).toContain('Checkout Agent Key');
    expect(openHtml).toContain('Revoke Key Immediately');
    expect(openHtml).toContain('Cancel');
  });

  it('renders struck-through row and Revoked status immediately once revoked', () => {
    const key = makeApiKey();
    const html = renderToStaticMarkup(
      <ApiKeysSection apiKeys={[key]} initialRevokedIds={[key.id]} />,
    );

    expect(html).toContain('data-revoked="true"');
    expect(html).toContain('line-through');
    expect(html).toContain('>Revoked</span>');
    expect(html).toContain('>Revoked</button>');
  });
});

describe('API key revocation dialog state and API trigger', () => {
  it('opens and closes the dialog without triggering revocation', () => {
    const key = makeApiKey();
    const onRevoke = vi.fn().mockResolvedValue(undefined);

    let state = createInitialRevocationState();
    state = apiKeyRevocationReducer(state, { type: 'OPEN_DIALOG', key });
    expect(state.pendingKey?.id).toBe(key.id);
    expect(onRevoke).not.toHaveBeenCalled();

    state = apiKeyRevocationReducer(state, { type: 'CLOSE_DIALOG' });
    expect(state.pendingKey).toBeNull();
    expect(state.revokedIds.has(key.id)).toBe(false);
    expect(onRevoke).not.toHaveBeenCalled();
  });

  it('triggers revocation API only on confirm, closes dialog, and marks key revoked', async () => {
    const key = makeApiKey();
    const onRevoke = vi.fn().mockResolvedValue(undefined);
    const onRevoked = vi.fn();

    let state = createInitialRevocationState();
    const dispatch = (action: Parameters<typeof apiKeyRevocationReducer>[1]) => {
      state = apiKeyRevocationReducer(state, action);
    };

    dispatch({ type: 'OPEN_DIALOG', key });
    const ok = await executeApiKeyRevocation(key, onRevoke, dispatch, { onRevoked });

    expect(ok).toBe(true);
    expect(onRevoke).toHaveBeenCalledTimes(1);
    expect(onRevoke).toHaveBeenCalledWith(key.id);
    expect(onRevoked).toHaveBeenCalledWith(key);
    expect(state.pendingKey).toBeNull();
    expect(state.revoking).toBe(false);
    expect(state.revokedIds.has(key.id)).toBe(true);
  });

  it('retains dialog with error when revocation API fails', async () => {
    const key = makeApiKey();
    const onRevoke = vi.fn().mockRejectedValue(new Error('delete agent failed: 500'));
    const onError = vi.fn();

    let state = createInitialRevocationState();
    const dispatch = (action: Parameters<typeof apiKeyRevocationReducer>[1]) => {
      state = apiKeyRevocationReducer(state, action);
    };

    dispatch({ type: 'OPEN_DIALOG', key });
    const ok = await executeApiKeyRevocation(key, onRevoke, dispatch, { onError });

    expect(ok).toBe(false);
    expect(onError).toHaveBeenCalledWith('delete agent failed: 500');
    expect(state.pendingKey?.id).toBe(key.id);
    expect(state.revoking).toBe(false);
    expect(state.error).toBe('delete agent failed: 500');
    expect(state.revokedIds.has(key.id)).toBe(false);
  });

  it('revokeApiKey sends DELETE to /dashboard/api-keys/:id', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal('fetch', fetchMock);

    await revokeApiKey('ak_live_1234567890abcdef');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/dashboard\/api-keys\/ak_live_1234567890abcdef$/),
      { method: 'DELETE' },
    );
  });
});

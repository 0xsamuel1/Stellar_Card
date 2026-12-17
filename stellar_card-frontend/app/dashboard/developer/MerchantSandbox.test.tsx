import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MerchantSandbox, buildMockAuthorizationPayload, MOCK_MERCHANTS } from './MerchantSandbox';

// ---------------------------------------------------------------------------
// Unit tests for the payload builder (pure, no rendering)
// ---------------------------------------------------------------------------
describe('buildMockAuthorizationPayload', () => {
  it('returns a sandbox authorization payload for mock_aws', () => {
    const payload = buildMockAuthorizationPayload('mock_aws', '25.00');
    expect(payload.event).toBe('authorization.requested');
    expect(payload.sandbox).toBe(true);
    expect(payload.merchant.id).toBe('mock_aws');
    expect(payload.amount.value).toBe('25.00');
    expect(payload.amount.currency).toBe('USDC');
  });

  it('includes the correct merchant name for each mock merchant', () => {
    for (const merchant of MOCK_MERCHANTS) {
      const payload = buildMockAuthorizationPayload(merchant.id, '1.00');
      expect(payload.merchant.name).toBe(merchant.label);
      expect(payload.merchant.mcc).toBe(merchant.mcc);
    }
  });

  it('stamps a unique id on every call', () => {
    const a = buildMockAuthorizationPayload('mock_openai', '5.00');
    const b = buildMockAuthorizationPayload('mock_openai', '5.00');
    expect(a.id).not.toBe(b.id);
  });

  it('includes a valid ISO timestamp', () => {
    const payload = buildMockAuthorizationPayload('mock_cloudflare', '3.00');
    expect(() => new Date(payload.timestamp)).not.toThrow();
    expect(isNaN(new Date(payload.timestamp).getTime())).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Component tests
// ---------------------------------------------------------------------------
describe('MerchantSandbox component', () => {
  it('renders the toggle in the off state by default', () => {
    render(<MerchantSandbox />);
    const toggle = screen.getByRole('switch', { name: /merchant sandbox mode/i });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
  });

  it('shows merchant dropdown and Simulate button when toggle is on', () => {
    render(<MerchantSandbox />);
    const toggle = screen.getByRole('switch', { name: /merchant sandbox mode/i });
    fireEvent.click(toggle);
    expect(screen.getByRole('combobox')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /simulate checkout/i })).toBeInTheDocument();
  });

  it('hides sandbox controls when toggle is off', () => {
    render(<MerchantSandbox />);
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.queryByRole('button', { name: /simulate checkout/i })).toBeNull();
  });

  it('calls onSimulate with the authorization payload after clicking Simulate Checkout', async () => {
    const onSimulate = vi.fn();
    render(<MerchantSandbox onSimulate={onSimulate} />);

    fireEvent.click(screen.getByRole('switch', { name: /merchant sandbox mode/i }));
    fireEvent.click(screen.getByRole('button', { name: /simulate checkout/i }));

    await waitFor(() => expect(onSimulate).toHaveBeenCalledOnce(), { timeout: 1000 });
    const [payload] = onSimulate.mock.calls[0] as [ReturnType<typeof buildMockAuthorizationPayload>];
    expect(payload.event).toBe('authorization.requested');
    expect(payload.sandbox).toBe(true);
  });

  it('displays the mock webhook payload in the inspector after simulation', async () => {
    render(<MerchantSandbox />);
    fireEvent.click(screen.getByRole('switch', { name: /merchant sandbox mode/i }));
    fireEvent.click(screen.getByRole('button', { name: /simulate checkout/i }));

    await waitFor(() => expect(screen.getByTestId('sandbox-payload')).toBeInTheDocument(), {
      timeout: 1000,
    });
    const pre = screen.getByTestId('sandbox-payload');
    expect(pre.textContent).toContain('authorization.requested');
    expect(pre.textContent).toContain('"sandbox": true');
  });

  it('allows selecting different mock merchants from the dropdown', () => {
    render(<MerchantSandbox />);
    fireEvent.click(screen.getByRole('switch', { name: /merchant sandbox mode/i }));
    const select = screen.getByRole('combobox') as HTMLSelectElement;
    fireEvent.change(select, { target: { value: 'mock_cloudflare' } });
    expect(select.value).toBe('mock_cloudflare');
  });
});

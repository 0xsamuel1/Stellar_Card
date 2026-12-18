import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { CardRevealTimer } from './CardRevealTimer';

const props = {
  maskedPan: '**** **** **** 1234',
  pan: '4111 1111 1111 1234',
  maskedCvv: '***',
  cvv: '456',
  onExpire: vi.fn(),
};

describe('CardRevealTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('shows masked PAN and CVV by default', () => {
    render(<CardRevealTimer {...props} />);
    expect(screen.getByTestId('pan-display').textContent).toBe('**** **** **** 1234');
    expect(screen.getByTestId('cvv-display').textContent).toBe('***');
  });

  it('reveals PAN and CVV on Reveal Details click', () => {
    render(<CardRevealTimer {...props} />);
    fireEvent.click(screen.getByText('Reveal Details'));
    expect(screen.getByTestId('pan-display').textContent).toBe('4111 1111 1111 1234');
    expect(screen.getByTestId('cvv-display').textContent).toBe('456');
  });

  it('shows countdown timer when revealed', () => {
    render(<CardRevealTimer {...props} />);
    fireEvent.click(screen.getByText('Reveal Details'));
    expect(screen.getByRole('progressbar')).toBeDefined();
    expect(screen.getByText(/60s/)).toBeDefined();
  });

  it('auto-masks after timer expires', () => {
    const onExpire = vi.fn();
    render(<CardRevealTimer {...props} onExpire={onExpire} />);
    fireEvent.click(screen.getByText('Reveal Details'));
    act(() => {
      vi.advanceTimersByTime(61000);
    });
    expect(onExpire).toHaveBeenCalled();
    expect(screen.getByTestId('pan-display').textContent).toBe('**** **** **** 1234');
    expect(screen.getByTestId('cvv-display').textContent).toBe('***');
  });

  it('extends time by 30 seconds', () => {
    render(<CardRevealTimer {...props} />);
    fireEvent.click(screen.getByText('Reveal Details'));
    act(() => {
      vi.advanceTimersByTime(30000);
    });
    fireEvent.click(screen.getByText('Extend time (+30s)'));
    expect(screen.getByText(/60s/)).toBeDefined();
  });

  it('masks immediately on Hide now', () => {
    const onExpire = vi.fn();
    render(<CardRevealTimer {...props} onExpire={onExpire} />);
    fireEvent.click(screen.getByText('Reveal Details'));
    fireEvent.click(screen.getByText('Hide now'));
    expect(screen.getByTestId('pan-display').textContent).toBe('**** **** **** 1234');
    expect(onExpire).toHaveBeenCalled();
  });
});

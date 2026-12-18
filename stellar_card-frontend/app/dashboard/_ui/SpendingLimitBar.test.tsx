import { describe, it, expect } from 'vitest';
import { getLimitStatus, getBarColor, SpendingLimitBar } from './SpendingLimitBar';
import { render, screen } from '@testing-library/react';

describe('getLimitStatus', () => {
  it('returns ok for 0% utilization', () => {
    expect(getLimitStatus(0, 1000)).toBe('ok');
  });

  it('returns ok for 50% utilization', () => {
    expect(getLimitStatus(500, 1000)).toBe('ok');
  });

  it('returns ok for just under 70%', () => {
    expect(getLimitStatus(699, 1000)).toBe('ok');
  });

  it('returns warning at exactly 70%', () => {
    expect(getLimitStatus(700, 1000)).toBe('warning');
  });

  it('returns warning at 90%', () => {
    expect(getLimitStatus(900, 1000)).toBe('warning');
  });

  it('returns critical above 90%', () => {
    expect(getLimitStatus(901, 1000)).toBe('critical');
  });

  it('returns critical at 100%', () => {
    expect(getLimitStatus(1000, 1000)).toBe('critical');
  });

  it('returns exceeded above 100%', () => {
    expect(getLimitStatus(1050, 1000)).toBe('exceeded');
  });

  it('returns exceeded when limit is 0', () => {
    expect(getLimitStatus(0, 0)).toBe('exceeded');
  });
});

describe('getBarColor', () => {
  it('returns green for ok', () => {
    expect(getBarColor('ok')).toBe('var(--green)');
  });

  it('returns amber for warning', () => {
    expect(getBarColor('warning')).toBe('var(--amber, #f59e0b)');
  });

  it('returns red for critical and exceeded', () => {
    expect(getBarColor('critical')).toBe('var(--red)');
    expect(getBarColor('exceeded')).toBe('var(--red)');
  });
});

describe('SpendingLimitBar', () => {
  it('renders remaining and limit text', () => {
    render(<SpendingLimitBar spent={250} limit={1000} />);
    expect(screen.getByText(/\$750\.00 remaining of \$1,000\.00 limit/)).toBeDefined();
  });

  it('shows Exceeded warning when over limit', () => {
    render(<SpendingLimitBar spent={1100} limit={1000} />);
    expect(screen.getByText('Exceeded')).toBeDefined();
  });

  it('includes authorized amount in utilization', () => {
    render(<SpendingLimitBar spent={500} limit={1000} authorized={300} />);
    expect(screen.getByText(/\$200\.00 remaining/)).toBeDefined();
  });

  it('renders progressbar with correct aria attributes', () => {
    render(<SpendingLimitBar spent={500} limit={1000} />);
    const bar = screen.getByRole('progressbar');
    expect(bar.getAttribute('aria-valuenow')).toBe('50');
    expect(bar.getAttribute('aria-valuemin')).toBe('0');
    expect(bar.getAttribute('aria-valuemax')).toBe('100');
  });

  it('caps displayed percentage at 100 when exceeded', () => {
    render(<SpendingLimitBar spent={1500} limit={1000} />);
    const bar = screen.getByRole('progressbar');
    expect(bar.getAttribute('aria-valuenow')).toBe('100');
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CLIPBOARD_PURGE_DELAY_MS,
  cancelClipboardPurge,
  copyCardDetails,
  formatCardDetails,
} from '../copyCardDetails';

describe('formatCardDetails', () => {
  it('formats pan, expiry, and cvv for online checkout', () => {
    expect(
      formatCardDetails({
        cardNumber: '4242424242424242',
        expiry: '12/28',
        cvv: '123',
      })
    ).toBe('Card: 4242 4242 4242 4242 | Exp: 12/28 | CVV: 123');
  });

  it('normalizes spaced pan and zero-pads single-digit expiry month', () => {
    expect(
      formatCardDetails({
        cardNumber: '4242 0402 4020 7890',
        expiry: '3/29',
        cvv: ' 99 ',
      })
    ).toBe('Card: 4242 0402 4020 7890 | Exp: 03/29 | CVV: 99');
  });

  it('truncates four-digit years to YY', () => {
    expect(
      formatCardDetails({
        cardNumber: '4111111111111111',
        expiry: '01/2030',
        cvv: '007',
      })
    ).toBe('Card: 4111 1111 1111 1111 | Exp: 01/30 | CVV: 007');
  });
});

describe('copyCardDetails', () => {
  const writeText = vi.fn();

  beforeEach(() => {
    writeText.mockReset();
    writeText.mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
  });

  afterEach(() => {
    cancelClipboardPurge();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('copies the formatted payload and returns true', async () => {
    const ok = await copyCardDetails({
      cardNumber: '4242424242424242',
      expiry: '12/28',
      cvv: '123',
    });
    expect(ok).toBe(true);
    expect(writeText).toHaveBeenCalledWith(
      'Card: 4242 4242 4242 4242 | Exp: 12/28 | CVV: 123'
    );
  });

  it('returns false when clipboard write rejects', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    const ok = await copyCardDetails({
      cardNumber: '4242',
      expiry: '12/28',
      cvv: '1',
    });
    expect(ok).toBe(false);
  });

  it('returns false when clipboard API is unavailable', async () => {
    vi.stubGlobal('navigator', {});
    const ok = await copyCardDetails({
      cardNumber: '4242',
      expiry: '12/28',
      cvv: '1',
    });
    expect(ok).toBe(false);
  });

  it('purges clipboard after 90 seconds when supported', async () => {
    vi.useFakeTimers();
    await copyCardDetails({
      cardNumber: '4242424242424242',
      expiry: '12/28',
      cvv: '123',
    });
    expect(writeText).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(CLIPBOARD_PURGE_DELAY_MS);
    expect(writeText).toHaveBeenLastCalledWith('');
  });
});

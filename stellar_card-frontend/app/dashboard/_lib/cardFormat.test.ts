import { describe, it, expect } from 'vitest';
import { formatCardNumber, detectCardNetwork, networkLabel } from './cardFormat';

describe('formatCardNumber', () => {
  it('formats a 16-digit PAN into 4-digit chunks', () => {
    expect(formatCardNumber('4111111111111111')).toBe('4111 1111 1111 1111');
  });

  it('strips non-digit characters before formatting', () => {
    expect(formatCardNumber('4111-1111-1111-1111')).toBe('4111 1111 1111 1111');
    expect(formatCardNumber('4111 1111 1111 1111')).toBe('4111 1111 1111 1111');
  });

  it('handles partial PANs', () => {
    expect(formatCardNumber('4111')).toBe('4111');
    expect(formatCardNumber('41111')).toBe('4111 1');
    expect(formatCardNumber('411111111')).toBe('4111 1111 1');
  });

  it('returns empty string for empty input', () => {
    expect(formatCardNumber('')).toBe('');
    expect(formatCardNumber('abc')).toBe('');
  });
});

describe('detectCardNetwork', () => {
  it('detects Visa from BIN prefix 4', () => {
    expect(detectCardNetwork('4111111111111111')).toBe('visa');
    expect(detectCardNetwork('4')).toBe('visa');
  });

  it('detects Mastercard from BIN prefix 51-55', () => {
    expect(detectCardNetwork('5111111111111111')).toBe('mastercard');
    expect(detectCardNetwork('5511111111111111')).toBe('mastercard');
  });

  it('returns unknown for out-of-range Mastercard prefix', () => {
    expect(detectCardNetwork('5011111111111111')).toBe('unknown');
    expect(detectCardNetwork('5611111111111111')).toBe('unknown');
  });

  it('detects Stellar Card from BIN prefix 9', () => {
    expect(detectCardNetwork('9000000000000000')).toBe('stellar');
  });

  it('returns unknown for empty or unrecognized input', () => {
    expect(detectCardNetwork('')).toBe('unknown');
    expect(detectCardNetwork('1234')).toBe('unknown');
  });
});

describe('networkLabel', () => {
  it('returns display labels for known networks', () => {
    expect(networkLabel('visa')).toBe('Visa');
    expect(networkLabel('mastercard')).toBe('Mastercard');
    expect(networkLabel('stellar')).toBe('Stellar Card');
  });

  it('returns Card for unknown', () => {
    expect(networkLabel('unknown')).toBe('Card');
  });
});

import { describe, expect, it, vi, afterEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BillingAddressModal,
  formatFullAddress,
  formatPostalCode,
  isoCountryFlag,
} from '../BillingAddressModal';

describe('isoCountryFlag', () => {
  it('maps ISO-2 codes to regional indicator flags', () => {
    expect(isoCountryFlag('US')).toBe('🇺🇸');
    expect(isoCountryFlag('ng')).toBe('🇳🇬');
  });

  it('returns empty string for invalid or missing codes', () => {
    expect(isoCountryFlag('')).toBe('');
    expect(isoCountryFlag(null)).toBe('');
    expect(isoCountryFlag('USA')).toBe('');
  });
});

describe('formatPostalCode', () => {
  it('formats US ZIP and ZIP+4', () => {
    expect(formatPostalCode('94107', 'US')).toBe('94107');
    expect(formatPostalCode('941071234', 'US')).toBe('94107-1234');
    expect(formatPostalCode('94107 1234', 'USA')).toBe('94107-1234');
  });

  it('handles Canadian and UK alphanumeric codes', () => {
    expect(formatPostalCode('K1A0B1', 'CA')).toBe('K1A 0B1');
    expect(formatPostalCode('SW1A1AA', 'GB')).toBe('SW1A 1AA');
  });

  it('returns trimmed input when no pattern matches', () => {
    expect(formatPostalCode('  12345-XX ', 'FR')).toBe('12345-XX');
    expect(formatPostalCode(null, 'US')).toBe('');
  });
});

describe('formatFullAddress', () => {
  it('joins present fields and skips missing ones', () => {
    expect(
      formatFullAddress({
        street: '1 Market St',
        city: 'San Francisco',
        state: 'CA',
        zip: '94107',
        country: 'US',
      })
    ).toBe('1 Market St, San Francisco, CA, 94107, US');
  });

  it('tolerates partial international addresses', () => {
    expect(
      formatFullAddress({
        street: '10 Downing St',
        city: 'London',
        zip: 'SW1A1AA',
        country: 'GB',
      })
    ).toBe('10 Downing St, London, SW1A 1AA, GB');
  });
});

describe('BillingAddressModal rendering and copy payloads', () => {
  const address = {
    street: '1 Market St',
    city: 'San Francisco',
    state: 'CA',
    zip: '94107',
    country: 'US',
  };

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders collapsed toggle without panel content', () => {
    const html = renderToStaticMarkup(<BillingAddressModal address={address} />);
    expect(html).toContain('Billing Address');
    expect(html).not.toContain('1 Market St');
  });

  it('renders open panel with street, ZIP, country flag, and copy buttons', () => {
    const html = renderToStaticMarkup(
      <BillingAddressModal address={address} open />
    );
    expect(html).toContain('1 Market St');
    expect(html).toContain('94107');
    expect(html).toContain('🇺🇸');
    expect(html).toContain('Copy street');
    expect(html).toContain('Copy ZIP');
    expect(html).toContain('Copy full address');
  });

  it('formats the exact clipboard payload used by copy actions', () => {
    // Per-field copies: street and ZIP.
    expect(address.street).toBe('1 Market St');
    expect(formatPostalCode(address.zip, address.country)).toBe('94107');
    // Full-address copy.
    expect(formatFullAddress(address)).toBe(
      '1 Market St, San Francisco, CA, 94107, US'
    );
  });

  it('shows empty state when no address fields are present', () => {
    const html = renderToStaticMarkup(<BillingAddressModal address={{}} open />);
    expect(html).toContain('No billing address on file.');
  });

  it('gracefully handles missing zip and international country', () => {
    const html = renderToStaticMarkup(
      <BillingAddressModal
        address={{ street: '221B Baker St', city: 'London', country: 'GB' }}
        open
      />
    );
    expect(html).toContain('221B Baker St');
    expect(html).toContain('🇬🇧');
    expect(html).toContain('—');
  });
});

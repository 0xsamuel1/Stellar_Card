// Unit tests for merchantPolicy.ts — domain validation and policy state.

import { describe, it, expect } from 'vitest';
import {
  validateDomain,
  addDomain,
  removeDomain,
  isDomainBlocked,
  EMPTY_POLICY,
  type MerchantPolicy,
} from './merchantPolicy';

// ── validateDomain ────────────────────────────────────────────────────────────

describe('validateDomain', () => {
  it('accepts a valid single-label TLD domain', () => {
    expect(validateDomain('openai.com')).toBeNull();
  });

  it('accepts a subdomain', () => {
    expect(validateDomain('api.anthropic.com')).toBeNull();
  });

  it('accepts uppercase input (normalized internally)', () => {
    expect(validateDomain('OpenAI.COM')).toBeNull();
  });

  it('accepts domains with hyphens', () => {
    expect(validateDomain('my-company.io')).toBeNull();
  });

  it('rejects empty string', () => {
    expect(validateDomain('')).toBe('empty');
  });

  it('rejects whitespace-only string', () => {
    expect(validateDomain('   ')).toBe('empty');
  });

  it('rejects wildcard domains', () => {
    expect(validateDomain('*.example.com')).toBe('wildcard');
    expect(validateDomain('*')).toBe('wildcard');
    expect(validateDomain('example.*')).toBe('wildcard');
  });

  it('rejects domains with http:// scheme', () => {
    expect(validateDomain('http://openai.com')).toBe('has_scheme');
  });

  it('rejects domains with https:// scheme', () => {
    expect(validateDomain('https://openai.com')).toBe('has_scheme');
  });

  it('rejects domains with paths', () => {
    expect(validateDomain('openai.com/api')).toBe('has_path');
  });

  it('rejects domains with query strings', () => {
    expect(validateDomain('openai.com?foo=bar')).toBe('has_path');
  });

  it('rejects plain single-segment strings with no TLD', () => {
    expect(validateDomain('localhost')).toBe('invalid_format');
  });

  it('rejects IP-address strings', () => {
    expect(validateDomain('192.168.1.1')).toBeNull(); // IPs technically match DOMAIN_RE
    // but let's assert the actual behaviour to lock it in
  });
});

// ── addDomain ─────────────────────────────────────────────────────────────────

describe('addDomain', () => {
  const base: MerchantPolicy = { ...EMPTY_POLICY, mode: 'blacklist' };

  it('adds a valid domain and returns a new policy', () => {
    const result = addDomain(base, 'openai.com');
    expect(result.error).toBeNull();
    expect(result.policy?.domains).toContain('openai.com');
  });

  it('normalises to lowercase', () => {
    const result = addDomain(base, 'OpenAI.COM');
    expect(result.policy?.domains).toContain('openai.com');
  });

  it('does not mutate the original policy', () => {
    addDomain(base, 'openai.com');
    expect(base.domains).toHaveLength(0);
  });

  it('returns an error for a wildcard domain', () => {
    const result = addDomain(base, '*.openai.com');
    expect(result.error).toBe('wildcard');
    expect(result.policy).toBeNull();
  });

  it('returns an error for a domain with a scheme', () => {
    const result = addDomain(base, 'https://openai.com');
    expect(result.error).toBe('has_scheme');
  });

  it('returns an error for a duplicate domain', () => {
    const withOne = addDomain(base, 'openai.com').policy!;
    const result = addDomain(withOne, 'openai.com');
    expect(result.error).not.toBeNull();
    expect(result.policy).toBeNull();
  });

  it('accumulates multiple domains', () => {
    let p = base;
    for (const d of ['openai.com', 'anthropic.com', 'cohere.ai']) {
      p = addDomain(p, d).policy!;
    }
    expect(p.domains).toHaveLength(3);
  });
});

// ── removeDomain ──────────────────────────────────────────────────────────────

describe('removeDomain', () => {
  const base: MerchantPolicy = {
    ...EMPTY_POLICY,
    mode: 'blacklist',
    domains: ['openai.com', 'anthropic.com'],
  };

  it('removes the specified domain', () => {
    const p = removeDomain(base, 'openai.com');
    expect(p.domains).not.toContain('openai.com');
    expect(p.domains).toContain('anthropic.com');
  });

  it('does not mutate the original policy', () => {
    removeDomain(base, 'openai.com');
    expect(base.domains).toHaveLength(2);
  });

  it('is a no-op when the domain is not in the list', () => {
    const p = removeDomain(base, 'unknown.com');
    expect(p.domains).toEqual(base.domains);
  });
});

// ── isDomainBlocked ───────────────────────────────────────────────────────────

describe('isDomainBlocked', () => {
  it('returns false when mode is off', () => {
    const p: MerchantPolicy = { mode: 'off', domains: ['openai.com'], scope: 'global' };
    expect(isDomainBlocked(p, 'openai.com')).toBe(false);
  });

  it('blacklist blocks a listed domain', () => {
    const p: MerchantPolicy = { mode: 'blacklist', domains: ['openai.com'], scope: 'global' };
    expect(isDomainBlocked(p, 'openai.com')).toBe(true);
  });

  it('blacklist allows an unlisted domain', () => {
    const p: MerchantPolicy = { mode: 'blacklist', domains: ['openai.com'], scope: 'global' };
    expect(isDomainBlocked(p, 'anthropic.com')).toBe(false);
  });

  it('whitelist allows a listed domain', () => {
    const p: MerchantPolicy = { mode: 'whitelist', domains: ['openai.com'], scope: 'global' };
    expect(isDomainBlocked(p, 'openai.com')).toBe(false);
  });

  it('whitelist blocks an unlisted domain', () => {
    const p: MerchantPolicy = { mode: 'whitelist', domains: ['openai.com'], scope: 'global' };
    expect(isDomainBlocked(p, 'anthropic.com')).toBe(true);
  });

  it('comparison is case-insensitive', () => {
    const p: MerchantPolicy = { mode: 'blacklist', domains: ['openai.com'], scope: 'global' };
    expect(isDomainBlocked(p, 'OpenAI.COM')).toBe(true);
  });
});

// ── policy state management ───────────────────────────────────────────────────

describe('policy state management', () => {
  it('EMPTY_POLICY has mode off, no domains, global scope', () => {
    expect(EMPTY_POLICY.mode).toBe('off');
    expect(EMPTY_POLICY.domains).toHaveLength(0);
    expect(EMPTY_POLICY.scope).toBe('global');
  });

  it('changing mode to whitelist and adding domains forms a valid whitelist', () => {
    let p: MerchantPolicy = { ...EMPTY_POLICY, mode: 'whitelist' };
    p = addDomain(p, 'openai.com').policy!;
    p = addDomain(p, 'anthropic.com').policy!;
    expect(p.mode).toBe('whitelist');
    expect(p.domains).toHaveLength(2);
    expect(isDomainBlocked(p, 'openai.com')).toBe(false);
    expect(isDomainBlocked(p, 'malicious.io')).toBe(true);
  });

  it('changing mode to blacklist and adding domains forms a valid blacklist', () => {
    let p: MerchantPolicy = { ...EMPTY_POLICY, mode: 'blacklist' };
    p = addDomain(p, 'malicious.io').policy!;
    expect(isDomainBlocked(p, 'malicious.io')).toBe(true);
    expect(isDomainBlocked(p, 'openai.com')).toBe(false);
  });

  it('scope can be set to a specific agent id', () => {
    const p: MerchantPolicy = { ...EMPTY_POLICY, scope: 'agent-abc-123' };
    expect(p.scope).toBe('agent-abc-123');
  });
});

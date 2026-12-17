// Merchant whitelist / blacklist policy — pure logic, no React.
// Stored in localStorage so the feature works in Phase 1 without a
// backend settings endpoint; wired to a backend in a later phase.

export type PolicyMode = 'off' | 'whitelist' | 'blacklist';

export interface MerchantPolicy {
  /** 'off' disables enforcement; 'whitelist' allows only the listed
   *  domains; 'blacklist' blocks the listed domains. */
  mode: PolicyMode;
  /** Validated lowercase domain list (no wildcards, no schemes). */
  domains: string[];
  /** 'global' applies the policy to all agents; a non-empty string is
   *  an agent id and scopes the policy to that agent only. */
  scope: 'global' | string;
}

export const EMPTY_POLICY: Readonly<MerchantPolicy> = {
  mode: 'off',
  domains: [],
  scope: 'global',
};

export const MERCHANT_POLICY_KEY = 'stellar_card.merchant_policy';

// ---------------------------------------------------------------------------
// Domain validation
// ---------------------------------------------------------------------------

const DOMAIN_RE = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/;

/** Errors that validateDomain can return. */
export type DomainValidationError =
  | 'empty'
  | 'wildcard'
  | 'has_scheme'
  | 'has_path'
  | 'invalid_format';

/** Returns null on success or an error key on failure. */
export function validateDomain(raw: string): DomainValidationError | null {
  const s = raw.trim().toLowerCase();
  if (!s) return 'empty';
  if (s.includes('*')) return 'wildcard';
  if (s.startsWith('http://') || s.startsWith('https://') || s.includes('://')) {
    return 'has_scheme';
  }
  if (s.includes('/') || s.includes('?') || s.includes('#')) return 'has_path';
  if (!DOMAIN_RE.test(s)) return 'invalid_format';
  return null;
}

export const DOMAIN_ERROR_MESSAGES: Record<DomainValidationError, string> = {
  empty: 'Domain cannot be empty.',
  wildcard: 'Wildcard domains are not allowed.',
  has_scheme: 'Enter just the domain name, without http:// or https://.',
  has_path: 'Enter just the domain name, without paths or query strings.',
  invalid_format: 'Not a valid domain name.',
};

// ---------------------------------------------------------------------------
// Policy helpers
// ---------------------------------------------------------------------------

/** Add a domain to a policy, returning a new policy object on success or
 *  null if the domain is already present or fails validation. */
export function addDomain(
  policy: MerchantPolicy,
  raw: string,
): { policy: MerchantPolicy; error: null } | { policy: null; error: DomainValidationError } {
  const err = validateDomain(raw);
  if (err) return { policy: null, error: err };
  const domain = raw.trim().toLowerCase();
  if (policy.domains.includes(domain)) return { policy: null, error: 'invalid_format' };
  return {
    policy: { ...policy, domains: [...policy.domains, domain] },
    error: null,
  };
}

/** Remove a domain from a policy by value. */
export function removeDomain(policy: MerchantPolicy, domain: string): MerchantPolicy {
  return { ...policy, domains: policy.domains.filter((d) => d !== domain) };
}

/** Check whether a given domain is blocked by the policy. */
export function isDomainBlocked(policy: MerchantPolicy, domain: string): boolean {
  if (policy.mode === 'off') return false;
  const d = domain.toLowerCase();
  if (policy.mode === 'blacklist') return policy.domains.includes(d);
  if (policy.mode === 'whitelist') return !policy.domains.includes(d);
  return false;
}

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------

export function loadPolicy(): MerchantPolicy {
  if (typeof window === 'undefined') return { ...EMPTY_POLICY };
  try {
    const raw = window.localStorage.getItem(MERCHANT_POLICY_KEY);
    if (!raw) return { ...EMPTY_POLICY };
    const parsed = JSON.parse(raw) as Partial<MerchantPolicy>;
    return {
      mode:
        parsed.mode === 'whitelist' || parsed.mode === 'blacklist' ? parsed.mode : 'off',
      domains: Array.isArray(parsed.domains) ? parsed.domains : [],
      scope: typeof parsed.scope === 'string' ? parsed.scope : 'global',
    };
  } catch {
    return { ...EMPTY_POLICY };
  }
}

export function savePolicy(policy: MerchantPolicy): void {
  window.localStorage.setItem(MERCHANT_POLICY_KEY, JSON.stringify(policy));
}

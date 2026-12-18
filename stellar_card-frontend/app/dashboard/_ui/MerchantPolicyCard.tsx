'use client';

import { useEffect, useRef, useState } from 'react';
import { Card } from './Card';
import { Button } from './Button';
import { useToast } from './Toast';
import {
  addDomain,
  removeDomain,
  loadPolicy,
  savePolicy,
  validateDomain,
  DOMAIN_ERROR_MESSAGES,
  type MerchantPolicy,
  type PolicyMode,
} from '../_lib/merchantPolicy';
import type { ApiKey } from '../_lib/types';

interface MerchantPolicyCardProps {
  agents: ApiKey[];
}

export function MerchantPolicyCard({ agents }: MerchantPolicyCardProps) {
  const toast = useToast();
  const [policy, setPolicy] = useState<MerchantPolicy>(() => loadPolicy());
  const [input, setInput] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Re-load from localStorage on mount (SSR safety).
  useEffect(() => {
    setPolicy(loadPolicy());
  }, []);

  function handleModeChange(mode: PolicyMode) {
    setPolicy((p) => ({ ...p, mode }));
  }

  function handleScopeChange(scope: string) {
    setPolicy((p) => ({ ...p, scope }));
  }

  function handleAddDomain() {
    const err = validateDomain(input);
    if (err) {
      setInputError(DOMAIN_ERROR_MESSAGES[err]);
      return;
    }
    const result = addDomain(policy, input);
    if (result.error) {
      setInputError(
        result.error === 'invalid_format' && policy.domains.includes(input.trim().toLowerCase())
          ? 'Domain already in list.'
          : DOMAIN_ERROR_MESSAGES[result.error],
      );
      return;
    }
    setPolicy(result.policy);
    setInput('');
    setInputError(null);
    inputRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddDomain();
    }
  }

  function handleRemove(domain: string) {
    setPolicy((p) => removeDomain(p, domain));
  }

  function handleSave() {
    savePolicy(policy);
    toast.push('Merchant policy saved', 'success');
  }

  const modeLabel: Record<PolicyMode, string> = {
    off: 'Off',
    whitelist: 'Whitelist (allow only)',
    blacklist: 'Blacklist (block only)',
  };

  return (
    <Card title="Merchant policy" padding="1.25rem 1.5rem">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
        <p
          style={{
            margin: 0,
            fontSize: '0.74rem',
            color: 'var(--fg-dim)',
            lineHeight: 1.5,
          }}
        >
          Restrict virtual card charges to specific merchant domains (whitelist) or block
          high-risk merchants (blacklist). Changes apply after Save.
        </p>

        {/* ── Mode selector ── */}
        <RowLabel label="Policy mode">
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {(['off', 'whitelist', 'blacklist'] as const).map((m) => (
              <button
                key={m}
                onClick={() => handleModeChange(m)}
                aria-pressed={policy.mode === m}
                style={{
                  padding: '0.4rem 0.75rem',
                  borderRadius: 6,
                  border: `1px solid ${policy.mode === m ? 'var(--fg)' : 'var(--border)'}`,
                  background: policy.mode === m ? 'var(--surface-2)' : 'transparent',
                  color: policy.mode === m ? 'var(--fg)' : 'var(--fg-muted)',
                  fontSize: '0.74rem',
                  cursor: 'pointer',
                  fontWeight: policy.mode === m ? 600 : 500,
                }}
              >
                {modeLabel[m]}
              </button>
            ))}
          </div>
        </RowLabel>

        {/* ── Scope selector ── */}
        <RowLabel label="Apply to">
          <select
            value={policy.scope}
            onChange={(e) => handleScopeChange(e.target.value)}
            style={{
              padding: '0.4rem 0.6rem',
              borderRadius: 6,
              border: '1px solid var(--border)',
              background: 'var(--surface)',
              color: 'var(--fg)',
              fontSize: '0.74rem',
              minWidth: 180,
            }}
          >
            <option value="global">All agents (global)</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label || `Agent ${a.id.slice(0, 8)}`}
              </option>
            ))}
          </select>
        </RowLabel>

        {/* ── Domain tag input (only shown when mode is active) ── */}
        {policy.mode !== 'off' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--fg)', fontWeight: 500 }}>
              {policy.mode === 'whitelist' ? 'Allowed domains' : 'Blocked domains'}
            </span>

            {/* Tag cloud */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.35rem',
                minHeight: 32,
                padding: policy.domains.length ? '0.4rem' : 0,
                border: policy.domains.length ? '1px solid var(--border)' : 'none',
                borderRadius: 8,
              }}
            >
              {policy.domains.length === 0 && (
                <span style={{ fontSize: '0.74rem', color: 'var(--fg-dim)' }}>
                  No domains added yet.
                </span>
              )}
              {policy.domains.map((d) => (
                <span
                  key={d}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    padding: '0.2rem 0.55rem',
                    borderRadius: 20,
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    fontSize: '0.72rem',
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--fg)',
                  }}
                >
                  {d}
                  <button
                    type="button"
                    aria-label={`Remove ${d}`}
                    onClick={() => handleRemove(d)}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--fg-dim)',
                      padding: 0,
                      lineHeight: 1,
                      fontSize: '0.9rem',
                    }}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>

            {/* Input row */}
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    setInputError(null);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="e.g. openai.com"
                  aria-label="Add merchant domain"
                  aria-describedby={inputError ? 'domain-error' : undefined}
                  style={{
                    padding: '0.45rem 0.65rem',
                    borderRadius: 6,
                    border: `1px solid ${inputError ? 'var(--red-border)' : 'var(--border)'}`,
                    background: 'var(--surface)',
                    color: 'var(--fg)',
                    fontSize: '0.78rem',
                    fontFamily: 'var(--font-mono)',
                    outline: 'none',
                  }}
                />
                {inputError && (
                  <span
                    id="domain-error"
                    role="alert"
                    style={{ fontSize: '0.68rem', color: 'var(--red)', lineHeight: 1.4 }}
                  >
                    {inputError}
                  </span>
                )}
              </div>
              <Button size="sm" onClick={handleAddDomain}>
                Add
              </Button>
            </div>
          </div>
        )}

        {/* ── Save ── */}
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button variant="primary" onClick={handleSave}>
            Save policy
          </Button>
        </div>
      </div>
    </Card>
  );
}

function RowLabel({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1rem',
        flexWrap: 'wrap',
      }}
    >
      <span style={{ fontSize: '0.82rem', color: 'var(--fg)', fontWeight: 500 }}>{label}</span>
      {children}
    </div>
  );
}

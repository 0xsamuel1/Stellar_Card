import { describe, it, expect, vi, beforeEach } from 'vitest';

// Pure logic extracted from the page: role-change and revoke guards.

type PlatformUser = {
  id: string;
  email: string;
  role: string;
  active_sessions: number;
};

const ROLES = ['owner', 'admin', 'operator', 'viewer'] as const;
type Role = (typeof ROLES)[number];

function isSelf(u: PlatformUser, currentEmail: string) {
  return u.email === currentEmail;
}

function canChangeRole(u: PlatformUser, currentEmail: string) {
  return !isSelf(u, currentEmail);
}

function canRevoke(u: PlatformUser, currentEmail: string) {
  return !isSelf(u, currentEmail) && u.active_sessions > 0;
}

function applyRoleChange(
  users: PlatformUser[],
  userId: string,
  newRole: Role,
): PlatformUser[] {
  return users.map((u) => (u.id === userId ? { ...u, role: newRole } : u));
}

function applyRevoke(users: PlatformUser[], userId: string): PlatformUser[] {
  return users.map((u) => (u.id === userId ? { ...u, active_sessions: 0 } : u));
}

function makeUser(overrides: Partial<PlatformUser> = {}): PlatformUser {
  return {
    id: 'user-001',
    email: 'other@example.com',
    role: 'operator',
    active_sessions: 2,
    ...overrides,
  };
}

describe('self-lockout prevention', () => {
  it('prevents the current user from changing their own role', () => {
    const me = makeUser({ email: 'admin@example.com', role: 'admin' });
    expect(canChangeRole(me, 'admin@example.com')).toBe(false);
  });

  it('prevents the current user from revoking their own sessions', () => {
    const me = makeUser({ email: 'admin@example.com', active_sessions: 3 });
    expect(canRevoke(me, 'admin@example.com')).toBe(false);
  });

  it('allows role changes for other users', () => {
    const other = makeUser({ email: 'other@example.com' });
    expect(canChangeRole(other, 'admin@example.com')).toBe(true);
  });

  it('allows session revocation for other users with active sessions', () => {
    const other = makeUser({ email: 'other@example.com', active_sessions: 1 });
    expect(canRevoke(other, 'admin@example.com')).toBe(true);
  });

  it('disallows revoke when target has no active sessions', () => {
    const other = makeUser({ email: 'other@example.com', active_sessions: 0 });
    expect(canRevoke(other, 'admin@example.com')).toBe(false);
  });
});

describe('role modification', () => {
  it('updates the target user role and leaves others unchanged', () => {
    const users: PlatformUser[] = [
      makeUser({ id: 'u1', email: 'a@x.com', role: 'operator' }),
      makeUser({ id: 'u2', email: 'b@x.com', role: 'viewer' }),
    ];
    const result = applyRoleChange(users, 'u1', 'admin');
    expect(result[0].role).toBe('admin');
    expect(result[1].role).toBe('viewer');
  });

  it('applies every valid role', () => {
    const users = [makeUser({ id: 'u1', role: 'viewer' })];
    for (const role of ROLES) {
      const result = applyRoleChange(users, 'u1', role);
      expect(result[0].role).toBe(role);
    }
  });

  it('is a pure transform — does not mutate the original array', () => {
    const users: PlatformUser[] = [makeUser({ id: 'u1', role: 'operator' })];
    const result = applyRoleChange(users, 'u1', 'admin');
    expect(users[0].role).toBe('operator');
    expect(result).not.toBe(users);
  });
});

describe('session revocation', () => {
  it('zeroes active_sessions for the target user', () => {
    const users: PlatformUser[] = [
      makeUser({ id: 'u1', active_sessions: 5 }),
      makeUser({ id: 'u2', active_sessions: 2 }),
    ];
    const result = applyRevoke(users, 'u1');
    expect(result[0].active_sessions).toBe(0);
    expect(result[1].active_sessions).toBe(2);
  });

  it('is a pure transform — does not mutate the original array', () => {
    const users: PlatformUser[] = [makeUser({ id: 'u1', active_sessions: 3 })];
    const result = applyRevoke(users, 'u1');
    expect(users[0].active_sessions).toBe(3);
    expect(result).not.toBe(users);
  });
});

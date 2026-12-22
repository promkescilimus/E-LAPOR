import type { UserAccount, UserRole } from '../types/posyandu';

export type AccountType = 'admin' | 'kader';

export interface AuthSession {
  username: string;
  accountType: AccountType;
  displayName: string;
  signedInAt: string;
}

// SHA-256 hex digests for initial accounts (admin/admin123, kader/kader123)
export const DEFAULT_ACCOUNTS: UserAccount[] = [
  {
    id: 'acc-admin',
    username: 'admin',
    accountType: 'admin',
    displayName: 'Admin Promkes',
    passwordSha256:
      '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9',
    aktif: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'acc-kader',
    username: 'kader',
    accountType: 'kader',
    displayName: 'Kader Posyandu',
    passwordSha256:
      '301d393f0dd2009a21bda0352166d522a46fd9a2e9597ec2fa3d05cb3836610b',
    aktif: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function authenticateUser(
  rawUsername: string,
  rawPassword: string,
  accounts: UserAccount[] = DEFAULT_ACCOUNTS
): Promise<
  | { ok: true; session: AuthSession }
  | { ok: false; error: string }
> {
  const username = rawUsername.trim().toLowerCase();
  if (!username || !rawPassword) {
    return {
      ok: false,
      error: 'Masukkan username dan kata sandi terlebih dahulu.',
    };
  }

  const account = accounts.find((acc) => acc.username.toLowerCase() === username);
  if (!account) {
    return {
      ok: false,
      error: 'Username atau kata sandi salah. Silakan periksa kembali.',
    };
  }
  if (!account.aktif) {
    return {
      ok: false,
      error: 'Akun ini sedang dinonaktifkan oleh Admin.',
    };
  }

  const candidateHash = await sha256Hex(rawPassword);
  if (candidateHash !== account.passwordSha256) {
    return {
      ok: false,
      error: 'Username atau kata sandi salah. Silakan periksa kembali.',
    };
  }

  return {
    ok: true,
    session: {
      username: account.username,
      accountType: account.accountType,
      displayName: account.displayName,
      signedInAt: new Date().toISOString(),
    },
  };
}

export function getAvailableRolesForAccount(
  accountType: AccountType
): UserRole[] {
  if (accountType === 'admin') {
    return ['admin'];
  }
  return ['kader'];
}

export function getDefaultRoleForAccount(accountType: AccountType): UserRole {
  return accountType === 'admin' ? 'admin' : 'kader';
}

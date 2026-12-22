import { HeartHandshake, LogOut, RotateCcw } from 'lucide-react';
import type { UserRole } from '../types/posyandu';
import type { AuthSession } from '../utils/authLogic';

interface HeaderProps {
  session: AuthSession;
  availableRoles: UserRole[];
  activeRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  onResetDemo: () => void;
  onLogout: () => void;
}

const ROLE_LABELS: Record<UserRole, { full: string; mobile: string }> = {
  kader: { full: 'Kader Posyandu', mobile: 'Kader' },
  admin: { full: 'Admin Promkes', mobile: 'Admin Promkes' },
};

export function Header({
  session,
  availableRoles,
  activeRole,
  onChangeRole,
  onResetDemo,
  onLogout,
}: HeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
        {/* Zone 1: Brand Title */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
              <HeartHandshake className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap truncate">
              E-Lapor Posyandu Digital
            </span>
          </div>

          <div className="flex items-center gap-1.5 lg:hidden shrink-0">
            {activeRole === 'admin' && (
              <button
                type="button"
                onClick={onResetDemo}
                aria-label="Reset Simulasi"
                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
                title="Kembalikan data simulasi awal"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Keluar
            </button>
          </div>
        </div>

        {/* Zone 2: Role Indicator or Switcher for Admin */}
        {availableRoles.length > 1 ? (
          <nav
            aria-label="Pemilih Peran Pengguna"
            className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 lg:flex lg:items-center"
          >
            {availableRoles.map((role) => {
              const isActive = activeRole === role;
              return (
                <button
                  key={role}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onChangeRole(role)}
                  className={`min-h-[44px] rounded-lg px-3 py-2 text-center text-xs sm:text-sm font-semibold transition-colors sm:px-4 whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'text-slate-700 hover:bg-white/70 hover:text-slate-900'
                  }`}
                >
                  <span className="sm:hidden">{ROLE_LABELS[role].mobile}</span>
                  <span className="hidden sm:inline">
                    {ROLE_LABELS[role].full}
                  </span>
                </button>
              );
            })}
          </nav>
        ) : (
          <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-700">
            <span className="font-semibold text-teal-800">
              {session.displayName}
            </span>
            <span className="mx-2 text-slate-400" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-xs text-slate-600">
              @{session.username}
            </span>
          </div>
        )}

        {/* Zone 3: Desktop Actions (Reset & Logout) */}
        <div className="hidden lg:flex lg:items-center lg:gap-2.5 lg:shrink-0">
          <span className="text-sm text-slate-600 whitespace-nowrap">
            Akun: <strong className="text-slate-900">{session.username}</strong>
          </span>
          {activeRole === 'admin' && (
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100 whitespace-nowrap shrink-0"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Keluar
          </button>
        </div>
      </div>
    </header>
  );
}

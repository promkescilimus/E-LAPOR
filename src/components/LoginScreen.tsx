import { useState } from 'react';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  HeartHandshake,
  LogIn,
  Megaphone,
} from 'lucide-react';
import type { AppState, UserAccount } from '../types/posyandu';
import type { AuthSession } from '../utils/authLogic';
import { authenticateUser } from '../utils/authLogic';
import { PublicAchievementChart } from './PublicAchievementChart';

interface LoginScreenProps {
  appState: AppState;
  accounts: UserAccount[];
  onLoginSuccess: (session: AuthSession) => void;
}

export function LoginScreen({
  appState,
  accounts,
  onLoginSuccess,
}: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const cfg = appState.loginPageConfig;
  const activeAnnouncements = cfg.tampilkanPengumuman
    ? cfg.pengumumanList.filter((item) => item.aktif)
    : [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const result = await authenticateUser(username, password, accounts);
      if (!result.ok) {
        setErrorMsg(result.error);
        return;
      }
      onLoginSuccess(result.session);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-5 sm:px-6 lg:py-8">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        {/* Compact Top Brand Header */}
        <header className="flex items-center justify-between gap-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
              <HeartHandshake className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                {cfg.namaAplikasi}
              </p>
              <p className="truncate text-xs text-slate-600 sm:text-sm">
                {appState.puskesmasSettings.puskesmas} · Reg.{' '}
                {appState.puskesmasSettings.noRegistrasi}
              </p>
            </div>
          </div>
          <a
            href="#form-login"
            className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-sm font-bold text-white transition-colors hover:bg-teal-700 whitespace-nowrap sm:px-4"
          >
            <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">Masuk</span>
            <span className="hidden sm:inline">{cfg.teksTombolMasuk}</span>
          </a>
        </header>

        {/* Top Section: Real-Time Activity Achievement Chart */}
        {cfg.tampilkanGrafikCapaian && (
          <PublicAchievementChart appState={appState} />
        )}

        {/* Optional Public Announcements / Info Strip */}
        {activeAnnouncements.length > 0 && (
          <section
            aria-label="Informasi dan Pengumuman"
            className="rounded-3xl border border-teal-200 bg-white p-5 sm:p-6"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-teal-800">
              <Megaphone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Informasi &amp; Pengumuman</span>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              {activeAnnouncements.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                      {item.judul}
                    </h3>
                    <span className="shrink-0 text-xs font-medium text-slate-500 tabular-nums">
                      {item.tanggal}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    {item.isi}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Bottom Section: Login Form & Editorial Info Card */}
        <div
          id="form-login"
          className="grid scroll-mt-6 grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch"
        >
          {/* Login Form Card (First on Mobile, Right on Desktop) */}
          <section
            aria-label="Formulir Masuk Akun"
            className={`order-1 flex flex-col justify-center rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 ${
              cfg.tampilkanPanelInfo
                ? 'lg:order-2 lg:col-span-7'
                : 'lg:col-span-12 lg:mx-auto lg:w-full lg:max-w-xl'
            }`}
          >
            <div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
              {cfg.judulFormLogin}
            </h1>
            {cfg.subjudulFormLogin && (
              <p className="mt-1.5 text-base text-slate-600">
                {cfg.subjudulFormLogin}
              </p>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-base font-semibold text-slate-900"
                >
                  Username
                </label>
                <input
                  id="login-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="Masukkan username"
                  className="mt-2 block min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-base font-semibold text-slate-900"
                >
                  Password
                </label>
                <div className="relative mt-2">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="Masukkan password"
                    className="block min-h-[48px] w-full rounded-xl border border-slate-300 bg-white py-3 pl-4 pr-14 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  />
                  <button
                    type="button"
                    aria-label={
                      showPassword
                        ? 'Sembunyikan password'
                        : 'Tampilkan password'
                    }
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-1.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <Eye className="h-5 w-5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-base font-semibold text-rose-800"
                >
                  <AlertTriangle
                    className="mt-0.5 h-5 w-5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-base font-bold text-white transition-colors hover:bg-teal-700 active:bg-teal-800 disabled:bg-teal-400"
              >
                <LogIn className="h-5 w-5" aria-hidden="true" />
                {isSubmitting ? 'Memeriksa...' : cfg.teksTombolSubmit}
              </button>
            </form>
          </div>
        </section>

        {/* Teal Editorial Info Column (Second on Mobile, Left on Desktop) */}
        {cfg.tampilkanPanelInfo && (
          <aside className="order-2 flex flex-col justify-between overflow-hidden rounded-3xl bg-teal-700 p-6 text-white sm:p-8 lg:order-1 lg:col-span-5">
            <div>
              {cfg.labelKickerInfo && (
                <p className="text-sm font-semibold uppercase tracking-wide text-teal-100">
                  {cfg.labelKickerInfo}
                </p>
              )}
              <h2 className="mt-2 text-xl font-bold leading-snug sm:text-2xl text-balance">
                {cfg.judulPanelInfo}
              </h2>
              {cfg.deskripsiPanelInfo && (
                <p className="mt-2.5 text-base text-teal-50 leading-relaxed">
                  {cfg.deskripsiPanelInfo}
                </p>
              )}
            </div>

            <div className="mt-6 overflow-hidden rounded-2xl border border-white/15 bg-teal-800">
              <img
                src={cfg.gambarInfoDataUrl}
                alt={cfg.captionGambarInfo || cfg.judulPanelInfo}
                referrerPolicy="no-referrer"
                className="h-44 w-full object-cover sm:h-52"
              />
              {cfg.captionGambarInfo && (
                <p className="px-3.5 py-2.5 text-sm text-teal-50">
                  {cfg.captionGambarInfo}
                </p>
              )}
            </div>
          </aside>
        )}
        </div>
      </div>
    </div>
  );
}

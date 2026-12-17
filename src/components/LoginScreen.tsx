import { useState } from 'react';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  HeartHandshake,
  KeyRound,
  LogIn,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { AuthSession } from '../utils/authLogic';
import { authenticateUser } from '../utils/authLogic';

interface LoginScreenProps {
  onLoginSuccess: (session: AuthSession) => void;
}

export function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const result = await authenticateUser(username, password);
      if (!result.ok) {
        setErrorMsg(result.error);
        return;
      }
      onLoginSuccess(result.session);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFillDemo = (demoUser: string, demoPass: string) => {
    setUsername(demoUser);
    setPassword(demoPass);
    setErrorMsg('');
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-6 sm:px-6 lg:py-12">
      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Login Form Card (First on Mobile, Right on Desktop) */}
        <section
          aria-label="Formulir Masuk Akun"
          className="order-1 flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 lg:order-2 lg:col-span-7"
        >
          <div>
            {/* Compact Mobile Brand Header */}
            <div className="mb-5 flex items-center gap-3 lg:hidden">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
                <HeartHandshake className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-lg font-bold tracking-tight text-slate-900">
                  E-Lapor Posyandu Digital
                </p>
                <p className="text-sm text-slate-600">
                  Pelaporan ILP Puskesmas
                </p>
              </div>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
              Masuk ke Aplikasi
            </h1>
            <p className="mt-1.5 text-base text-slate-600">
              Silakan masuk menggunakan akun Kader Posyandu atau Admin Puskesmas.
            </p>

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
                  placeholder="Masukkan username (kader / admin)"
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
                {isSubmitting ? 'Memeriksa...' : 'Masuk'}
              </button>
            </form>
          </div>

          {/* Demo Credential Quick-Fill Box */}
          <div className="mt-6 border-t border-slate-200 pt-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <KeyRound className="h-4 w-4 text-teal-700" aria-hidden="true" />
              <span>Akun Uji Coba (Klik untuk isi otomatis)</span>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => handleFillDemo('kader', 'kader123')}
                className="flex min-h-[56px] items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-left transition-colors hover:border-teal-500 hover:bg-teal-50/60"
              >
                <div>
                  <span className="block text-sm font-bold text-slate-900">
                    Akun Kader
                  </span>
                  <span className="block font-mono text-xs text-slate-600">
                    kader / kader123
                  </span>
                </div>
                <UserCheck
                  className="h-5 w-5 shrink-0 text-teal-700"
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={() => handleFillDemo('admin', 'admin123')}
                className="flex min-h-[56px] items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-left transition-colors hover:border-teal-500 hover:bg-teal-50/60"
              >
                <div>
                  <span className="block text-sm font-bold text-slate-900">
                    Akun Admin
                  </span>
                  <span className="block font-mono text-xs text-slate-600">
                    admin / admin123
                  </span>
                </div>
                <ShieldCheck
                  className="h-5 w-5 shrink-0 text-teal-700"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </section>

        {/* Teal Editorial Info Column (Second on Mobile, Left on Desktop) */}
        <aside className="order-2 flex flex-col justify-between overflow-hidden rounded-3xl bg-teal-700 p-6 text-white sm:p-8 lg:order-1 lg:col-span-5">
          <div>
            <div className="hidden items-center gap-3 lg:flex">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
                <HeartHandshake className="h-6 w-6" aria-hidden="true" />
              </div>
              <span className="text-lg font-bold tracking-tight">
                E-Lapor Posyandu Digital
              </span>
            </div>

            <h2 className="text-xl font-bold leading-snug sm:text-2xl lg:mt-6 text-balance">
              Pelaporan Posyandu ILP Lebih Mudah &amp; Cepat
            </h2>
            <p className="mt-2.5 text-base text-teal-50 leading-relaxed">
              Mendukung kader melaporkan kegiatan hari buka dan kunjungan rumah, verifikasi Admin Promkes, hingga ekspor rekap Microsite Promkes Kemenkes.
            </p>
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl border border-white/15 bg-teal-800">
            <img
              src="/src/assets/images/posyandu_kegiatan_melati2_1797429352238.jpg"
              alt="Kader Posyandu melayani penimbangan balita bersama ibu warga"
              referrerPolicy="no-referrer"
              className="h-44 w-full object-cover sm:h-52"
            />
            <p className="px-3.5 py-2.5 text-sm text-teal-50">
              Posyandu Integrasi Layanan Primer · Puskesmas Cilimus
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudUpload,
  GitBranch,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  FIREBASE_DATABASE_ID,
  FIREBASE_PROJECT_ID,
} from '../lib/firebase';
import type { AppState } from '../types/posyandu';
import type { UploadProgress } from '../utils/firebaseSync';

export type AutoSyncStatus = 'idle' | 'pending' | 'syncing' | 'synced' | 'error';

interface AdminFirebaseSyncPanelProps {
  appState: AppState;
  firebaseUser: User | null;
  firebaseAuthReady: boolean;
  isSyncing: boolean;
  syncProgress: UploadProgress | null;
  lastSyncedAt: string | null;
  cloudError: string;
  autoSyncEnabled: boolean;
  autoSyncStatus: AutoSyncStatus;
  autoSyncLastCount: number;
  onToggleAutoSync: (enabled: boolean) => void;
  onGoogleSignIn: () => Promise<void>;
  onGoogleSignOut: () => Promise<void>;
  onPushAllToFirebase: () => Promise<void>;
  onPullFromFirebase: () => Promise<void>;
}

export function AdminFirebaseSyncPanel({
  appState,
  firebaseUser,
  firebaseAuthReady,
  isSyncing,
  syncProgress,
  lastSyncedAt,
  cloudError,
  autoSyncEnabled,
  autoSyncStatus,
  autoSyncLastCount,
  onToggleAutoSync,
  onGoogleSignIn,
  onGoogleSignOut,
  onPushAllToFirebase,
  onPullFromFirebase,
}: AdminFirebaseSyncPanelProps) {
  const [confirmPull, setConfirmPull] = useState(false);

  const totalFeatureRecords = appState.customFeatures.reduce(
    (sum, feat) => sum + feat.records.length,
    0
  );
  const totalMasterOptions =
    appState.masterOptions.topikPenyuluhan.length +
    appState.masterOptions.sumberDana.length +
    appState.masterOptions.tindakLanjut.length +
    appState.masterOptions.desaList.length;
  const totalAuditLogsToSync = Math.min(100, appState.auditLogs.length);
  const totalDocsEstimate =
    2 + // appSettings + publicConfig
    appState.posyandus.length +
    appState.kaders.length +
    appState.hariBukaReports.length +
    appState.kunjunganRumahReports.length +
    appState.phsRecords.length +
    appState.customFeatures.length +
    totalFeatureRecords +
    appState.accounts.length +
    Math.min(100, appState.auditLogs.length);

  const isVerifiedAdminEmail =
    Boolean(firebaseUser?.emailVerified) &&
    firebaseUser?.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

  const progressPct =
    syncProgress && syncProgress.total > 0
      ? Math.round((syncProgress.done / syncProgress.total) * 100)
      : 0;

  const autoSyncLabel = !firebaseUser
    ? 'Menunggu koneksi akun Google Admin'
    : !autoSyncEnabled
      ? 'Sinkronisasi otomatis nonaktif'
      : autoSyncStatus === 'pending'
        ? 'Perubahan terdeteksi, menyiapkan unggahan...'
        : autoSyncStatus === 'syncing'
          ? 'Menyimpan perubahan ke Firebase...'
          : autoSyncStatus === 'synced'
            ? autoSyncLastCount > 0
              ? `Tersimpan otomatis (${autoSyncLastCount} dokumen terakhir diperbarui)`
              : 'Semua perubahan sudah sinkron'
            : autoSyncStatus === 'error'
              ? 'Gagal menyimpan otomatis — periksa pesan di atas'
              : 'Aktif — setiap tambah, ubah, atau hapus langsung dikirim ke Firebase';

  return (
    <div className="mt-5 space-y-5 border-t border-slate-100 pt-5">
      {/* Header Banner */}
      <div className="flex flex-col gap-3 rounded-2xl border border-teal-200 bg-teal-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-sm font-bold text-teal-800">
            <Cloud className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Sinkronisasi Database Firebase Firestore</span>
          </div>
          <p className="mt-0.5 text-sm text-teal-900/80">
            Unggah seluruh database Posyandu, Kader, Data Master, Akun, Laporan, PHS, Program Promkes, Menu, Log Audit, dan Tampilan Awal ke proyek Firebase Anda.
          </p>
        </div>
        <div className="shrink-0 text-left sm:text-right">
          <p className="text-xs font-semibold text-teal-900 tabular-nums">
            Proyek: {FIREBASE_PROJECT_ID}
          </p>
          <p className="mt-0.5 max-w-[260px] truncate text-[11px] text-teal-800/80">
            DB: {FIREBASE_DATABASE_ID}
          </p>
        </div>
      </div>

      {/* Error Alert */}
      {cloudError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="break-words">{cloudError}</span>
        </div>
      )}

      {/* Google Auth Connection Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <h3 className="text-base font-bold text-slate-900">
          1. Koneksi Akun Google Admin Firebase
        </h3>

        {!firebaseAuthReady ? (
          <p className="mt-3 text-sm text-slate-500">
            Memeriksa status koneksi Firebase...
          </p>
        ) : !firebaseUser ? (
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-600">
              Masuk menggunakan akun Google Admin terdaftar (
              <strong>{BOOTSTRAP_ADMIN_EMAIL}</strong>) untuk mengamankan dan menyimpan data ke Firestore.
            </p>
            <button
              type="button"
              disabled={isSyncing}
              onClick={() => void onGoogleSignIn()}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-700 disabled:opacity-60 whitespace-nowrap"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Hubungkan Akun Google
            </button>
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  isVerifiedAdminEmail
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">
                  {firebaseUser.displayName || 'Akun Google'}
                </p>
                <p className="truncate text-xs text-slate-600">
                  {firebaseUser.email} ·{' '}
                  {isVerifiedAdminEmail
                    ? 'Terverifikasi sebagai Admin'
                    : 'Terhubung (Pastikan akun ini terdaftar sebagai Admin)'}
                </p>
                {lastSyncedAt && (
                  <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-700 tabular-nums">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Sinkronisasi terakhir:{' '}
                    {new Date(lastSyncedAt).toLocaleString('id-ID')}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              disabled={isSyncing}
              onClick={() => void onGoogleSignOut()}
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Putuskan Akun
            </button>
          </div>
        )}
      </div>

      {/* Auto-Sync Toggle Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <RefreshCw
                className={`h-5 w-5 ${
                  autoSyncStatus === 'syncing' ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                2. Sinkronisasi Otomatis Setiap Pembaruan
              </h3>
              <p className="mt-0.5 text-sm text-slate-600">{autoSyncLabel}</p>
            </div>
          </div>

          <label className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-2.5 self-start rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-800 sm:self-center">
            <input
              type="checkbox"
              checked={autoSyncEnabled}
              onChange={(e) => onToggleAutoSync(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <span>Otomatis ke Firebase</span>
          </label>
        </div>

        <p className="mt-3 text-xs text-slate-500">
          Hanya dokumen yang ditambah, diubah, atau dihapus yang dikirim ke Firestore (hemat kuota baca/tulis). Saat pertama kali menghubungkan akun Google di perangkat baru, tekan tombol <strong>Kirim Semua Data ke Firebase</strong> sekali di bawah agar seluruh database awal ikut masuk.
        </p>
      </div>

      {/* Data Inventory Summary */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              3. Kirim &amp; Ambil Seluruh Data
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Ringkasan data lokal yang akan dikirim ke koleksi Firestore Anda.
            </p>
          </div>
          <span className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800 tabular-nums">
            Total ±{totalDocsEstimate} dokumen
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <p className="text-xs font-medium text-slate-500">Posyandu</p>
            <p className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
              {appState.posyandus.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <p className="text-xs font-medium text-slate-500">Database Kader</p>
            <p className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
              {appState.kaders.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <p className="text-xs font-medium text-slate-500">Laporan &amp; Kunjungan</p>
            <p className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
              {appState.hariBukaReports.length +
                appState.kunjunganRumahReports.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <p className="text-xs font-medium text-slate-500">PHS &amp; Program</p>
            <p className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
              {appState.phsRecords.length + totalFeatureRecords}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <p className="text-xs font-medium text-slate-500">Akun Aplikasi</p>
            <p className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
              {appState.accounts.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <p className="text-xs font-medium text-slate-500">Opsi Data Master</p>
            <p className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
              {totalMasterOptions}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <p className="text-xs font-medium text-slate-500">Menu &amp; Fitur</p>
            <p className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
              {appState.builtinMenus.length + appState.customFeatures.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <p className="text-xs font-medium text-slate-500">Log Audit</p>
            <p className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
              {totalAuditLogsToSync}
            </p>
          </div>
        </div>

        {syncProgress && (
          <div className="mt-4 space-y-1.5 rounded-xl border border-teal-200 bg-teal-50/60 p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-teal-900">
              <span>{syncProgress.stage}</span>
              <span className="tabular-nums">{progressPct}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-teal-100">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full rounded-full bg-teal-600 transition-all duration-300"
              />
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            disabled={!firebaseUser || isSyncing}
            onClick={() => void onPushAllToFirebase()}
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-700 disabled:bg-slate-300 disabled:text-slate-500"
          >
            <CloudUpload className="h-4 w-4" aria-hidden="true" />
            {isSyncing
              ? 'Sedang Menyinkronkan...'
              : 'Kirim Semua Data ke Firebase'}
          </button>

          <button
            type="button"
            disabled={!firebaseUser || isSyncing}
            onClick={() => setConfirmPull(true)}
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
          >
            <CloudDownload className="h-4 w-4" aria-hidden="true" />
            Ambil Data dari Firebase
          </button>
        </div>

        <p className="mt-3 text-xs text-slate-500">
          Foto yang berukuran sangat besar otomatis dilewati saat unggah agar tetap aman di bawah batas ukuran dokumen Firestore (1 MB). Data publik seperti tampilan awal disimpan terpisah di koleksi khusus non-pribadi.
        </p>
      </div>

      {/* GitHub Clarification Card */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-200/80 text-slate-700">
            <GitBranch className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Pembaruan Kode Aplikasi ke GitHub
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Firebase menyimpan <strong>data operasional</strong> secara otomatis setiap ada perubahan. Untuk menyimpan dan memperbarui <strong>kode sumber aplikasi</strong> ke GitHub, gunakan tombol panel GitHub yang tersedia di chat ini setiap selesai mengubah fitur.
            </p>
          </div>
        </div>
      </div>

      {/* Confirm Pull Dialog */}
      {confirmPull && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              Ambil Data dari Firebase?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Data lokal di perangkat ini akan diperbarui menggunakan data terbaru yang tersimpan di Firebase Firestore Anda.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmPull(false)}
                className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmPull(false);
                  void onPullFromFirebase();
                }}
                className="min-h-[42px] rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700"
              >
                Ya, Ambil Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

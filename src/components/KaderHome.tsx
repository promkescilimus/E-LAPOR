import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  ChevronRight,
  Cloud,
  Footprints,
  HeartPulse,
  Home,
  Layers,
  LogIn,
  LogOut,
  MessageSquareText,
  Plus,
  Users,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  CustomFeature,
  HariBukaDraft,
  HariBukaReport,
  KaderMember,
  KunjunganRumahReport,
  PhsFamilyRecord,
  Posyandu,
} from '../types/posyandu';
import {
  computeReportIlpCoverage,
  formatBulanLabel,
  getPosyanduCurrentMonthReport,
  getPosyanduCurrentStatus,
  sumClusterMetrics,
} from '../utils/posyanduLogic';
import { StatusBadge } from './StatusBadge';

interface KaderHomeProps {
  posyandus: Posyandu[];
  kaders: KaderMember[];
  customFeatures?: CustomFeature[];
  activePosyanduId: string;
  activeBulanKey: string;
  onSelectPosyandu: (id: string) => void;
  hariBukaReports: HariBukaReport[];
  kunjunganRumahReports: KunjunganRumahReport[];
  phsRecords?: PhsFamilyRecord[];
  draftHariBuka: Record<string, HariBukaDraft>;
  onStartHariBuka: () => void;
  onStartKunjunganRumah: () => void;
  onStartPhs?: () => void;
  onOpenCustomFeature?: (featureId: string) => void;
  firebaseUser?: User | null;
  firebaseAuthReady?: boolean;
  firebaseCloudError?: string;
  draftAutoSaveState?: 'idle' | 'saving' | 'saved' | 'error';
  onGoogleSignIn?: () => Promise<void>;
  onGoogleSignOut?: () => Promise<void>;
}

export function KaderHome({
  posyandus,
  kaders,
  customFeatures = [],
  activePosyanduId,
  activeBulanKey,
  onSelectPosyandu,
  hariBukaReports,
  kunjunganRumahReports,
  phsRecords = [],
  draftHariBuka,
  onStartHariBuka,
  onStartKunjunganRumah,
  onStartPhs,
  onOpenCustomFeature,
  firebaseUser = null,
  firebaseAuthReady = true,
  firebaseCloudError = '',
  draftAutoSaveState = 'idle',
  onGoogleSignIn,
  onGoogleSignOut,
}: KaderHomeProps) {
  const activePosyandu =
    posyandus.find((p) => p.id === activePosyanduId) ?? posyandus[0];

  const currentStatus = getPosyanduCurrentStatus(
    activePosyandu.id,
    hariBukaReports,
    draftHariBuka,
    activeBulanKey
  );
  const currentMonthReport = getPosyanduCurrentMonthReport(
    activePosyandu.id,
    hariBukaReports,
    activeBulanKey
  );
  const hasDraft = Boolean(draftHariBuka[activePosyandu.id]);

  const posyanduReports = hariBukaReports
    .filter((r) => r.posyanduId === activePosyandu.id)
    .sort((a, b) => b.bulanKey.localeCompare(a.bulanKey));

  const posyanduKaders = kaders.filter((k) => k.posyanduId === activePosyandu.id);
  const registeredKaderCount =
    posyanduKaders.length > 0
      ? posyanduKaders.length
      : activePosyandu.jumlahKaderTerdaftar;

  const posyanduVisits = kunjunganRumahReports
    .filter((v) => v.posyanduId === activePosyandu.id)
    .sort((a, b) => b.tanggalKunjungan.localeCompare(a.tanggalKunjungan));

  const posyanduPhsCount = phsRecords.filter(
    (r) => r.posyanduId === activePosyandu.id
  ).length;

  let primaryCtaTitle = '+ Lapor Kegiatan Hari Buka';
  let primaryCtaSub = 'Isi setelah Posyandu tutup';
  if (hasDraft) {
    primaryCtaTitle = 'Lanjutkan Draft Laporan';
    primaryCtaSub = `Lanjutkan pengisian (${formatBulanLabel(activeBulanKey)})`;
  } else if (currentStatus === 'Perlu Revisi') {
    primaryCtaTitle = 'Perbaiki Laporan Bulan Ini';
    primaryCtaSub = 'Terdapat catatan revisi dari Admin Promkes';
  } else if (currentMonthReport) {
    primaryCtaTitle = 'Lihat / Ubah Laporan Bulan Ini';
    primaryCtaSub = `Sudah tercatat untuk ${formatBulanLabel(activeBulanKey)}`;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      {/* Posyandu Switcher Bar (for easy testing across 3 Posyandu) */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl text-balance">
            Beranda Kader Posyandu
          </h1>
          <p className="text-base text-slate-600">
            Periode pelaporan {formatBulanLabel(activeBulanKey)}
          </p>
        </div>

        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2.5">
          <label
            htmlFor="posyandu-selector"
            className="text-sm font-semibold text-slate-700 whitespace-nowrap"
          >
            Posyandu Aktif ({posyandus.length}):
          </label>
          <select
            id="posyandu-selector"
            value={activePosyandu.id}
            onChange={(e) => onSelectPosyandu(e.target.value)}
            className="min-h-[44px] w-full max-w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base font-semibold text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 sm:w-auto"
          >
            {Array.from(new Set(posyandus.map((p) => p.desa))).map((desa) => (
              <optgroup key={desa} label={`Desa ${desa}`}>
                {posyandus
                  .filter((p) => p.desa === desa)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      #{p.nomorUrut} {p.nama}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>
      </div>

      {/* Compact Firebase Auto-Sync Card */}
      {onGoogleSignIn && firebaseAuthReady && (
        <section
          aria-label="Status Sinkronisasi Otomatis Firebase"
          className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
            firebaseUser
              ? 'border-emerald-200 bg-emerald-50/70'
              : 'border-teal-200 bg-teal-50/60'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                firebaseUser
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-teal-100 text-teal-700'
              }`}
            >
              {firebaseUser ? (
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Cloud className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900">
                {firebaseUser
                  ? 'Sinkronisasi Otomatis Firebase Aktif'
                  : 'Hubungkan Firebase agar Otomatis Masuk ke Admin'}
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                {firebaseUser ? (
                  <>
                    Terhubung sebagai <strong>{firebaseUser.email}</strong> ·
                    Setiap pengisian &amp; draft otomatis dikirim ke Firebase dan
                    tampil di Admin.
                    {draftAutoSaveState === 'saving'
                      ? ' (Menyimpan...)'
                      : draftAutoSaveState === 'saved'
                        ? ' (Tersimpan otomatis)'
                        : ''}
                  </>
                ) : (
                  'Masuk sekali dengan akun Google agar laporan, kunjungan rumah, PHS, dan draft langsung masuk ke Firebase & Admin.'
                )}
              </p>
              {firebaseCloudError && (
                <p
                  role="alert"
                  className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-rose-700"
                >
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{firebaseCloudError}</span>
                </p>
              )}
            </div>
          </div>

          {firebaseUser ? (
            onGoogleSignOut && (
              <button
                type="button"
                onClick={() => void onGoogleSignOut()}
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-emerald-50 whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Putuskan
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={() => void onGoogleSignIn()}
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 whitespace-nowrap"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              Hubungkan Akun Google
            </button>
          )}
        </section>
      )}

      {/* Main 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Active Posyandu Card + 2 Big Action Buttons */}
        <div className="space-y-5 lg:col-span-6">
          {/* Active Posyandu Status Card */}
          <section
            aria-label="Status Posyandu Aktif"
            className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-teal-700">
                  {activePosyandu.puskesmas} (Reg. {activePosyandu.noRegPuskesmas}) · Strata{' '}
                  {activePosyandu.strata}
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
                  {activePosyandu.nama} - {activePosyandu.desa}
                </h2>
                <p className="mt-1 text-base text-slate-600">
                  Ketua Kader: {activePosyandu.namaKetuaKader} ·{' '}
                  <span className="tabular-nums">
                    {registeredKaderCount} kader
                  </span>{' '}
                  · Siklus Hidup: {activePosyandu.statusKriteria}
                </p>
              </div>
              <StatusBadge status={currentStatus} />
            </div>

            {currentMonthReport?.catatanAdmin && (
              <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50/70 p-4">
                <p className="text-sm font-semibold text-teal-900">
                  Catatan Admin Promkes ({currentMonthReport.namaVerifikator ?? 'Admin Promkes'})
                </p>
                <p className="mt-1 text-base text-teal-900">
                  {currentMonthReport.catatanAdmin}
                </p>
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
              <div>
                <p className="text-sm text-slate-500">Total Sasaran Warga</p>
                {(() => {
                  const totalSasaran = Object.values(
                    activePosyandu.defaultSasaran
                  ).reduce((a, b) => a + b, 0);
                  return (
                    <p className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
                      {totalSasaran}{' '}
                      <span className="text-sm font-normal text-slate-600">
                        {totalSasaran === 0 ? 'jiwa (belum diisi)' : 'jiwa'}
                      </span>
                    </p>
                  );
                })()}
              </div>
              <div>
                <p className="text-sm text-slate-500">Kunjungan Rumah Bulan Ini</p>
                <p className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
                  {posyanduVisits
                    .filter((v) => v.bulanKey === activeBulanKey)
                    .reduce((sum, v) => sum + v.jumlahRumah, 0)}{' '}
                  <span className="text-sm font-normal text-slate-600">rumah</span>
                </p>
              </div>
            </div>
          </section>

          {/* 2 Prominent Action Buttons */}
          <section aria-label="Menu Pelaporan Utama" className="space-y-3.5">
            <button
              type="button"
              onClick={onStartHariBuka}
              className="group flex w-full min-h-[76px] items-center justify-between gap-4 rounded-2xl bg-teal-600 px-5 py-4 text-left text-white shadow-sm transition-colors hover:bg-teal-700 active:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <Plus className="h-7 w-7" aria-hidden="true" />
                </div>
                <div>
                  <span className="block text-lg font-bold leading-snug">
                    {primaryCtaTitle}
                  </span>
                  <span className="mt-0.5 block text-sm text-teal-50">
                    {primaryCtaSub}
                  </span>
                </div>
              </div>
              <ChevronRight
                className="h-6 w-6 shrink-0 text-teal-100 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={onStartKunjunganRumah}
              className="group flex w-full min-h-[76px] items-center justify-between gap-4 rounded-2xl border-2 border-teal-600 bg-white px-5 py-4 text-left text-slate-900 transition-colors hover:bg-teal-50 active:bg-teal-100/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <Home className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <span className="block text-lg font-bold leading-snug text-teal-900">
                    + Lapor Kunjungan Rumah
                  </span>
                  <span className="mt-0.5 block text-sm text-slate-600">
                    Isi saat keliling warga
                  </span>
                </div>
              </div>
              <ChevronRight
                className="h-6 w-6 shrink-0 text-teal-700 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>

            {onStartPhs && (
              <button
                type="button"
                onClick={onStartPhs}
                className="group flex w-full min-h-[76px] items-center justify-between gap-4 rounded-2xl border-2 border-teal-200 bg-teal-50/70 px-5 py-4 text-left text-slate-900 transition-colors hover:border-teal-500 hover:bg-teal-50 active:bg-teal-100/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-teal-700 border border-teal-200">
                    <HeartPulse className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="block text-lg font-bold leading-snug text-teal-900">
                      + Pendataan Perilaku Hidup Sehat
                    </span>
                    <span className="mt-0.5 block text-sm text-slate-600 tabular-nums">
                      Catat data KK, ART &amp; indikator PHS sesuai umur ·{' '}
                      <strong className="font-semibold text-teal-800">
                        {posyanduPhsCount} KK terdata
                      </strong>
                    </span>
                  </div>
                </div>
                <ChevronRight
                  className="h-6 w-6 shrink-0 text-teal-700 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
            )}

            {/* Admin-added Custom Features visible to Kader */}
            {onOpenCustomFeature &&
              customFeatures
                .filter(
                  (f) =>
                    f.aktif &&
                    (f.targetRole === 'kader' || f.targetRole === 'semua')
                )
                .sort((a, b) => a.urutan - b.urutan)
                .map((feat) => (
                  <button
                    key={feat.id}
                    type="button"
                    onClick={() => onOpenCustomFeature(feat.id)}
                    className="group flex w-full min-h-[68px] items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-left text-slate-900 transition-colors hover:border-teal-500 hover:bg-teal-50/50"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                        <Layers className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div>
                        <span className="block text-base font-bold text-slate-900">
                          {feat.namaMenu}
                        </span>
                        <span className="mt-0.5 block text-xs text-slate-600">
                          {feat.deskripsi}
                        </span>
                      </div>
                    </div>
                    <ChevronRight
                      className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-700"
                      aria-hidden="true"
                    />
                  </button>
                ))}
          </section>

          {/* Registered Kaders Roster for Active Posyandu */}
          <section
            aria-label="Tim Kader Terdaftar"
            className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900">
                Tim Kader Terdaftar
              </h2>
              <span className="text-sm font-semibold text-teal-800 tabular-nums">
                {posyanduKaders.length} orang
              </span>
            </div>
            {posyanduKaders.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">
                Belum ada daftar kader individu untuk Posyandu ini.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100">
                {posyanduKaders.map((kader) => (
                  <li
                    key={kader.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-base font-semibold text-slate-900">
                        {kader.nama}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {kader.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'}
                        {kader.usia !== null ? ` · ${kader.usia} th` : ''} ·{' '}
                        {kader.pelatihan25Keterampilan
                          ? 'Sudah 25 Ket. Dasar'
                          : 'Belum 25 Ket. Dasar'}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-teal-800">
                      {kader.tingkatan}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right Column: Report History + Admin Promkes Notes + Kunjungan Rumah */}
        <div className="space-y-6 lg:col-span-6">
          <section
            aria-label="Riwayat Laporan Hari Buka"
            className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900">
                Riwayat Laporan &amp; Catatan Admin
              </h2>
              <span className="text-sm font-medium text-slate-500 tabular-nums">
                {posyanduReports.length} laporan
              </span>
            </div>

            {posyanduReports.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center">
                <p className="text-base font-medium text-slate-700">
                  Belum ada riwayat laporan untuk {activePosyandu.nama}.
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Tekan tombol &ldquo;+ Lapor Kegiatan Hari Buka&rdquo; untuk mengirim laporan pertama.
                </p>
              </div>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {posyanduReports.map((report) => {
                  const sums = sumClusterMetrics(report.clusters);
                  const coverage = computeReportIlpCoverage(report);
                  return (
                    <article key={report.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-base font-bold text-slate-900">
                            {formatBulanLabel(report.bulanKey)}
                          </h3>
                          <p className="text-sm text-slate-500 tabular-nums">
                            Tanggal buka: {report.tanggalKegiatan} ·{' '}
                            {report.kaderHadir} kader hadir
                          </p>
                        </div>
                        <StatusBadge status={report.status} />
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-700 tabular-nums">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-teal-800">
                          <Users className="h-4 w-4 text-teal-700" aria-hidden="true" />
                          {sums.totalHadir}/{sums.totalSasaran} warga hadir ({coverage}%)
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarCheck className="h-4 w-4 text-slate-500" aria-hidden="true" />
                          {report.melayaniSemuaUsia
                            ? 'Layanan Semua Usia (ILP)'
                            : 'Belum Semua Usia'}
                        </span>
                      </div>

                      {report.catatanAdmin ? (
                        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                          <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                            <MessageSquareText
                              className="h-4 w-4 text-teal-700"
                              aria-hidden="true"
                            />
                            Catatan Admin Promkes:
                          </div>
                          <p className="mt-1 text-base text-slate-700">
                            {report.catatanAdmin}
                          </p>
                        </div>
                      ) : (
                        <p className="mt-2.5 text-sm text-slate-500">
                          Belum ada catatan verifikasi dari Admin Promkes.
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Home Visits History */}
          <section
            aria-label="Riwayat Kunjungan Rumah"
            className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900">
                Riwayat Kunjungan Rumah
              </h2>
              <span className="text-sm font-medium text-slate-500 tabular-nums">
                {posyanduVisits.length} catatan
              </span>
            </div>

            {posyanduVisits.length === 0 ? (
              <p className="mt-3 text-base text-slate-600">
                Belum ada catatan kunjungan rumah bulan ini.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {posyanduVisits.map((visit) => {
                  const totalTarget = Object.values(
                    visit.sasaranDikunjungi
                  ).reduce((a, b) => a + b, 0);
                  return (
                    <div key={visit.id} className="py-3.5 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-base font-semibold text-slate-900 tabular-nums">
                          <Footprints
                            className="h-4 w-4 text-teal-700"
                            aria-hidden="true"
                          />
                          {visit.jumlahRumah} rumah dikunjungi
                        </span>
                        <span className="text-sm text-slate-500 tabular-nums">
                          {visit.tanggalKunjungan}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-600 tabular-nums">
                        {totalTarget} sasaran ditemui · Tindak lanjut:{' '}
                        {visit.tindakLanjut.join(', ') || 'Edukasi'}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

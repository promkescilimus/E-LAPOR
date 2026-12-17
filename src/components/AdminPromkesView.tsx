import { useState } from 'react';
import {
  Award,
  Building2,
  Check,
  Copy,
  Download,
  Home,
  Save,
  Search,
  TrendingUp,
} from 'lucide-react';
import type {
  AppState,
  HariBukaReport,
  KunjunganRumahReport,
  PosyanduStrata,
  PuskesmasSettings,
  ReportStatus,
} from '../types/posyandu';
import type { KaderFormInput, PosyanduFormInput } from '../utils/adminAuditLogic';
import {
  MICROSITE_HEADERS,
  computeAdminSummary,
  computeKaderCapacitySummary,
  computeReportIlpCoverage,
  formatBulanLabel,
  formatMicrositeCsv,
  formatMicrositeTsv,
  getPosyanduCurrentMonthReport,
  getPosyanduCurrentStatus,
  mapReportsToMicrositeRows,
  sumClusterMetrics,
} from '../utils/posyanduLogic';
import { AdminAuditPanel } from './AdminAuditPanel';
import { AdminVerifyPanel } from './AdminVerifyPanel';
import { StatusBadge } from './StatusBadge';

interface AdminPromkesViewProps {
  appState: AppState;
  onVerifyReport: (
    reportId: string,
    status: ReportStatus,
    catatanAdmin: string
  ) => void;
  onAddPosyandu: (input: PosyanduFormInput) => { ok: boolean; error?: string };
  onUpdatePosyandu: (
    id: string,
    input: PosyanduFormInput
  ) => { ok: boolean; error?: string };
  onDeletePosyandu: (id: string) => { ok: boolean; error?: string };
  onAddKader: (input: KaderFormInput) => { ok: boolean; error?: string };
  onUpdateKader: (
    id: string,
    input: KaderFormInput
  ) => { ok: boolean; error?: string };
  onDeleteKader: (id: string) => { ok: boolean; error?: string };
  onUpsertReport: (
    report: HariBukaReport,
    mode: 'create' | 'edit'
  ) => { ok: boolean; error?: string };
  onDeleteReport: (id: string) => { ok: boolean; error?: string };
  onUpsertVisit: (
    visit: KunjunganRumahReport,
    mode: 'create' | 'edit'
  ) => { ok: boolean; error?: string };
  onDeleteVisit: (id: string) => { ok: boolean; error?: string };
  onDeleteDraft: (posyanduId: string) => void;
  onUpdateSettings: (settings: PuskesmasSettings) => {
    ok: boolean;
    error?: string;
  };
  onClearAuditLogs: () => void;
  onSaveAllData: () => void;
}

type AdminTab = 'ringkasan' | 'verifikasi' | 'audit' | 'microsite';

const STRATA_LIST: PosyanduStrata[] = ['Purwa', 'Madya', 'Utama'];

export function AdminPromkesView({
  appState,
  onVerifyReport,
  onAddPosyandu,
  onUpdatePosyandu,
  onDeletePosyandu,
  onAddKader,
  onUpdateKader,
  onDeleteKader,
  onUpsertReport,
  onDeleteReport,
  onUpsertVisit,
  onDeleteVisit,
  onDeleteDraft,
  onUpdateSettings,
  onClearAuditLogs,
  onSaveAllData,
}: AdminPromkesViewProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('ringkasan');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDesa, setSelectedDesa] = useState('Semua');
  const [copied, setCopied] = useState(false);

  const {
    posyandus,
    kaders,
    hariBukaReports,
    kunjunganRumahReports,
    draftHariBuka,
    puskesmasSettings,
  } = appState;
  const activeBulanKey = puskesmasSettings.activeBulanKey;

  const desaOptions = Array.from(new Set(posyandus.map((p) => p.desa)));
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredPosyandus = posyandus.filter((p) => {
    const matchDesa = selectedDesa === 'Semua' || p.desa === selectedDesa;
    const matchQuery =
      !normalizedQuery ||
      p.nama.toLowerCase().includes(normalizedQuery) ||
      p.desa.toLowerCase().includes(normalizedQuery) ||
      p.namaKetuaKader.toLowerCase().includes(normalizedQuery);
    return matchDesa && matchQuery;
  });

  const summary = computeAdminSummary(
    posyandus,
    hariBukaReports,
    kunjunganRumahReports,
    activeBulanKey
  );
  const kaderCap = computeKaderCapacitySummary(kaders);
  const micrositeRows = mapReportsToMicrositeRows(
    filteredPosyandus,
    hariBukaReports,
    kunjunganRumahReports,
    draftHariBuka,
    activeBulanKey
  );
  const allMicrositeRows = mapReportsToMicrositeRows(
    posyandus,
    hariBukaReports,
    kunjunganRumahReports,
    draftHariBuka,
    activeBulanKey
  );

  const handleCopyData = async () => {
    const tsv = formatMicrositeTsv(allMicrositeRows);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(tsv);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = tsv;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleDownloadCsv = () => {
    const csvContent = '\uFEFF' + formatMicrositeCsv(allMicrositeRows);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rekap-microsite-promkes-${activeBulanKey}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Header & Tabs */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl text-balance">
              Dashboard Admin Promkes Puskesmas
            </h1>
            <p className="mt-1 text-base text-slate-600">
              {puskesmasSettings.puskesmas} (Reg. {puskesmasSettings.noRegistrasi}) ·{' '}
              {puskesmasSettings.kabupaten} · Periode{' '}
              {formatBulanLabel(activeBulanKey)}
            </p>
          </div>
          <button
            type="button"
            onClick={onSaveAllData}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700 whitespace-nowrap shrink-0"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            Simpan Perubahan Data
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Menu Admin Promkes"
          className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ringkasan'}
            onClick={() => setActiveTab('ringkasan')}
            className={`min-h-[44px] rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'ringkasan'
                ? 'bg-teal-600 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            Ringkasan Capaian
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'verifikasi'}
            onClick={() => setActiveTab('verifikasi')}
            className={`min-h-[44px] rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
              activeTab === 'verifikasi'
                ? 'bg-teal-600 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            Verifikasi Laporan ({summary.menungguVerifikasi})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'audit'}
            onClick={() => setActiveTab('audit')}
            className={`min-h-[44px] rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'audit'
                ? 'bg-teal-600 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            Panel Audit &amp; CRUD
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'microsite'}
            onClick={() => setActiveTab('microsite')}
            className={`min-h-[44px] rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'microsite'
                ? 'bg-teal-600 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            Rekap Siap Microsite Promkes
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <section
        aria-label="Ringkasan Indikator Puskesmas"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-sm font-semibold">Posyandu Aktif Lapor</span>
            <Building2 className="h-5 w-5 text-teal-700" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
            {summary.posyanduAktifBulanIni}
            <span className="text-lg font-medium text-slate-500">
              /{summary.totalPosyandu}
            </span>
          </p>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            {summary.posyanduTerverifikasi} terverifikasi ·{' '}
            {summary.menungguVerifikasi} menunggu
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-sm font-semibold">Cakupan Layanan ILP</span>
            <TrendingUp className="h-5 w-5 text-teal-700" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-bold text-teal-700 tabular-nums">
            {summary.rataRataCakupanIlp}%
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Rata-rata kehadiran 5 klaster usia
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-sm font-semibold">Kunjungan Rumah</span>
            <Home className="h-5 w-5 text-teal-700" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
            {summary.totalKunjunganRumah}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Total rumah dikunjungi bulan ini
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-sm font-semibold">Database Kader Terdaftar</span>
            <Award className="h-5 w-5 text-teal-700" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
            {kaderCap.totalKader}{' '}
            <span className="text-base font-normal text-slate-600">kader</span>
          </p>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            Utama {kaderCap.tingkatanCounts.UTAMA} · Madya{' '}
            {kaderCap.tingkatanCounts.MADYA} · Purwa{' '}
            {kaderCap.tingkatanCounts.PURWA}
          </p>
        </div>
      </section>

      {activeTab === 'ringkasan' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Posyandu Status Table */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-8">
            <div className="flex flex-col gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Database &amp; Capaian Posyandu ({filteredPosyandus.length}/
                  {posyandus.length})
                </h2>
                <p className="text-sm text-slate-600">
                  Status kriteria aktif &amp; siklus hidup wilayah kerja{' '}
                  {puskesmasSettings.puskesmas}
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    aria-label="Cari Posyandu atau desa"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari Posyandu / desa..."
                    className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none sm:w-64"
                  />
                </div>
                <select
                  aria-label="Filter Desa atau Kelurahan"
                  value={selectedDesa}
                  onChange={(e) => setSelectedDesa(e.target.value)}
                  className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value="Semua">Semua Desa ({posyandus.length})</option>
                  {desaOptions.map((desa) => (
                    <option key={desa} value={desa}>
                      {desa} ({posyandus.filter((p) => p.desa === desa).length})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4 max-h-[520px] overflow-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-slate-700">
                  <tr>
                    <th className="px-3 py-3 font-semibold">No</th>
                    <th className="px-3 py-3 font-semibold">Posyandu</th>
                    <th className="px-3 py-3 font-semibold">Kriteria</th>
                    <th className="px-3 py-3 text-right font-semibold">
                      Cakupan ILP
                    </th>
                    <th className="px-3 py-3 font-semibold">Status Lapor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {filteredPosyandus.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-base text-slate-500"
                      >
                        Tidak ada Posyandu yang cocok dengan pencarian &ldquo;
                        {searchQuery}&rdquo;.
                      </td>
                    </tr>
                  ) : (
                    filteredPosyandus.map((p) => {
                      const rep = getPosyanduCurrentMonthReport(
                        p.id,
                        hariBukaReports,
                        activeBulanKey
                      );
                      const status = getPosyanduCurrentStatus(
                        p.id,
                        hariBukaReports,
                        draftHariBuka,
                        activeBulanKey
                      );
                      const sums = rep ? sumClusterMetrics(rep.clusters) : null;
                      const cov = rep ? computeReportIlpCoverage(rep) : 0;

                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70">
                          <td className="px-3 py-3 font-medium text-slate-500">
                            {p.nomorUrut}
                          </td>
                          <td className="px-3 py-3">
                            <span className="block font-bold text-slate-900">
                              {p.nama}
                            </span>
                            <span className="text-xs text-slate-500">
                              {p.desa} · Strata {p.strata} ·{' '}
                              {p.jumlahKaderTerdaftar} kader
                            </span>
                          </td>
                          <td className="px-3 py-3 text-xs font-bold text-teal-800 whitespace-nowrap">
                            {p.statusKriteria}
                          </td>
                          <td className="px-3 py-3 text-right font-semibold text-teal-800 whitespace-nowrap">
                            {rep && sums
                              ? `${cov}% (${sums.totalHadir}/${sums.totalSasaran})`
                              : '-'}
                          </td>
                          <td className="px-3 py-3">
                            <StatusBadge status={status} />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Kepala UPTD: {puskesmasSettings.kepalaPuskesmas} · Petugas Promkes:{' '}
              {puskesmasSettings.petugasPromkes}
            </p>
          </section>

          {/* Kader Capacity & Strata Breakdown */}
          <div className="space-y-6 lg:col-span-4">
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-lg font-bold text-slate-900">
                Kapasitas Kader (TW 1)
              </h2>
              <p className="mt-1 text-sm text-slate-600 tabular-nums">
                {kaderCap.terlatih25Count}/{kaderCap.totalKader} kader (
                {kaderCap.terlatih25Persen}%) lulus 25 keterampilan dasar.
              </p>
              <div className="mt-4 space-y-2.5">
                {(
                  [
                    'UTAMA',
                    'MADYA',
                    'PURWA',
                    'BELUM ADA STATUS',
                  ] as const
                ).map((tingkat) => {
                  const count = kaderCap.tingkatanCounts[tingkat];
                  const pct =
                    kaderCap.totalKader > 0
                      ? Math.round((count / kaderCap.totalKader) * 100)
                      : 0;
                  return (
                    <div
                      key={tingkat}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {tingkat}
                        </span>
                        <span className="text-sm font-semibold text-teal-800 tabular-nums">
                          {count} kader ({pct}%)
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-teal-600"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-lg font-bold text-slate-900">
                Distribusi Strata Posyandu
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Pengelompokan Posyandu dan jumlah kader berdasarkan strata.
              </p>
              <div className="mt-4 space-y-3">
                {STRATA_LIST.map((strata) => {
                  const count = summary.strataCounts[strata];
                  const pct =
                    summary.totalKaderTerdaftar > 0
                      ? Math.round(
                          (count.kader / summary.totalKaderTerdaftar) * 100
                        )
                      : 0;
                  return (
                    <div
                      key={strata}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-base font-bold text-slate-900">
                          Strata {strata}
                        </span>
                        <span className="text-sm font-semibold text-teal-800 tabular-nums">
                          {count.kader} kader ({count.posyandu} Posyandu)
                        </span>
                      </div>
                      <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-teal-600"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}

      {activeTab === 'verifikasi' && (
        <AdminVerifyPanel
          posyandus={posyandus}
          reports={hariBukaReports}
          verifikatorName={puskesmasSettings.petugasPromkes}
          onVerifyReport={onVerifyReport}
        />
      )}

      {activeTab === 'audit' && (
        <AdminAuditPanel
          appState={appState}
          onAddPosyandu={onAddPosyandu}
          onUpdatePosyandu={onUpdatePosyandu}
          onDeletePosyandu={onDeletePosyandu}
          onAddKader={onAddKader}
          onUpdateKader={onUpdateKader}
          onDeleteKader={onDeleteKader}
          onUpsertReport={onUpsertReport}
          onDeleteReport={onDeleteReport}
          onUpsertVisit={onUpsertVisit}
          onDeleteVisit={onDeleteVisit}
          onDeleteDraft={onDeleteDraft}
          onUpdateSettings={onUpdateSettings}
          onClearAuditLogs={onClearAuditLogs}
        />
      )}

      {activeTab === 'microsite' && (
        /* Tab: Rekap Siap Microsite Promkes */
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Rekap Siap Microsite Promkes Kemenkes
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                Kolom telah dipetakan ke variabel standar input Microsite Promkes ILP.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyData}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check
                      className="h-4 w-4 text-teal-700"
                      aria-hidden="true"
                    />
                    Data Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Salin Data
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700 whitespace-nowrap"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download CSV
              </button>
            </div>
          </div>

          <div className="mt-4 max-h-[540px] overflow-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[1200px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <tr>
                  {MICROSITE_HEADERS.map((header, idx) => (
                    <th
                      key={header}
                      className={`px-3 py-3 font-semibold whitespace-nowrap ${
                        idx === 0
                          ? 'sticky left-0 z-10 bg-slate-50 border-r border-slate-200'
                          : ''
                      }`}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {micrositeRows.map((row) => (
                  <tr
                    key={`${row.namaPosyandu}-${row.desa}`}
                    className="group hover:bg-slate-50"
                  >
                    <td className="sticky left-0 z-10 border-r border-slate-100 bg-white px-3 py-3 font-bold text-slate-900 whitespace-nowrap group-hover:bg-slate-50">
                      {row.namaPosyandu}
                    </td>
                    <td className="px-3 py-3 text-slate-700 whitespace-nowrap">
                      {row.desa}
                    </td>
                    <td className="px-3 py-3 text-slate-700 whitespace-nowrap">
                      {row.strata}
                    </td>
                    <td className="px-3 py-3 text-slate-700 whitespace-nowrap">
                      {row.bulanLapor}
                    </td>
                    <td className="px-3 py-3 font-semibold text-slate-800 whitespace-nowrap">
                      {row.melayaniSemuaUsiaIlp}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold text-slate-800">
                      {row.kaderHadir}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {row.bayiBalitaHadir}/{row.bayiBalitaSasaran}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {row.ibuHamilHadir}/{row.ibuHamilSasaran}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {row.remajaHadir}/{row.remajaSasaran}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {row.produktifHadir}/{row.produktifSasaran}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {row.lansiaHadir}/{row.lansiaSasaran}
                    </td>
                    <td className="px-3 py-3 text-right font-bold text-teal-800">
                      {row.cakupanIlpPersen}%
                    </td>
                    <td className="px-3 py-3 text-right">
                      {row.totalDirujuk}
                    </td>
                    <td className="px-3 py-3 text-slate-700 max-w-[220px]">
                      {row.topikPenyuluhan}
                    </td>
                    <td className="px-3 py-3 text-slate-700 whitespace-nowrap">
                      {row.statusPmt}
                    </td>
                    <td className="px-3 py-3 text-slate-700 whitespace-nowrap">
                      {row.sumberDana}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold text-slate-800">
                      {row.totalRumahDikunjungi}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <StatusBadge status={row.statusVerifikasi} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

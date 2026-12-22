import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  ImageOff,
  RotateCcw,
  X,
} from 'lucide-react';
import type {
  HariBukaReport,
  Posyandu,
  ReportStatus,
} from '../types/posyandu';
import {
  CLUSTER_KEYS,
  CLUSTER_META,
  calculateCoveragePercent,
  computeReportIlpCoverage,
  formatBulanLabel,
  formatPmtLabel,
  sumClusterMetrics,
} from '../utils/posyanduLogic';
import { StatusBadge } from './StatusBadge';

interface AdminVerifyPanelProps {
  posyandus: Posyandu[];
  reports: HariBukaReport[];
  verifikatorName: string;
  draftPosyanduNames?: string[];
  onVerifyReport: (
    reportId: string,
    status: ReportStatus,
    catatanAdmin: string
  ) => void;
}

type FilterOption = 'Semua' | ReportStatus;

const FILTER_OPTIONS: FilterOption[] = [
  'Semua',
  'Menunggu Verifikasi',
  'Perlu Revisi',
  'Sudah Diverifikasi',
];

export function AdminVerifyPanel({
  posyandus,
  reports,
  verifikatorName,
  draftPosyanduNames = [],
  onVerifyReport,
}: AdminVerifyPanelProps) {
  const [filter, setFilter] = useState<FilterOption>('Semua');
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [catatanAdmin, setCatatanAdmin] = useState('');
  const [modalError, setModalError] = useState('');

  const posyanduMap = new Map(posyandus.map((p) => [p.id, p]));

  const sortedReports = [...reports].sort((a, b) => {
    if (a.status === 'Menunggu Verifikasi' && b.status !== 'Menunggu Verifikasi')
      return -1;
    if (b.status === 'Menunggu Verifikasi' && a.status !== 'Menunggu Verifikasi')
      return 1;
    return b.updatedAt.localeCompare(a.updatedAt);
  });

  const filteredReports =
    filter === 'Semua'
      ? sortedReports
      : sortedReports.filter((r) => r.status === filter);

  const selectedReport = selectedReportId
    ? reports.find((r) => r.id === selectedReportId) ?? null
    : null;

  const selectedPosyandu = selectedReport
    ? posyanduMap.get(selectedReport.posyanduId)
    : undefined;

  const openModal = (report: HariBukaReport) => {
    setSelectedReportId(report.id);
    setCatatanAdmin(report.catatanAdmin ?? '');
    setModalError('');
  };

  const closeModal = () => {
    setSelectedReportId(null);
    setModalError('');
  };

  useEffect(() => {
    if (!selectedReportId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedReportId]);

  const handleApprove = () => {
    if (!selectedReport) return;
    onVerifyReport(selectedReport.id, 'Sudah Diverifikasi', catatanAdmin.trim());
    closeModal();
  };

  const handleReturnRevision = () => {
    if (!selectedReport) return;
    if (!catatanAdmin.trim()) {
      setModalError(
        'Tuliskan catatan arahan perbaikan agar kader mengetahui bagian yang perlu diperbaiki.'
      );
      return;
    }
    onVerifyReport(selectedReport.id, 'Perlu Revisi', catatanAdmin.trim());
    closeModal();
  };

  const pendingCount = reports.filter(
    (r) => r.status === 'Menunggu Verifikasi'
  ).length;

  return (
    <section aria-label="Verifikasi Laporan Admin Promkes" className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
            Verifikasi Laporan Masuk (Admin Promkes)
          </h2>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            {pendingCount} laporan menunggu verifikasi · Total {reports.length}{' '}
            laporan masuk · Verifikator: {verifikatorName}
          </p>
        </div>

        {/* Status Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter status verifikasi laporan"
          className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1"
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt;
            return (
              <button
                key={opt}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(opt)}
                className={`min-h-[40px] rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>

      {draftPosyanduNames.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-900">
          <strong>Sedang diisi kader ({draftPosyanduNames.length} Posyandu):</strong>{' '}
          {draftPosyanduNames.slice(0, 8).join(', ')}
          {draftPosyanduNames.length > 8
            ? ` dan ${draftPosyanduNames.length - 8} lainnya`
            : ''}
          . Status tampil sebagai <strong>Draft Tersimpan</strong> di Ringkasan Capaian.
        </div>
      )}

      {/* Report Grid */}
      {filteredReports.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-base font-semibold text-slate-700">
            Tidak ada laporan pada status &ldquo;{filter}&rdquo;.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredReports.map((report) => {
            const posyandu = posyanduMap.get(report.posyanduId);
            const sums = sumClusterMetrics(report.clusters);
            const coverage = computeReportIlpCoverage(report);
            return (
              <article
                key={report.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-teal-700">
                        {posyandu?.desa ?? '-'} · Strata {posyandu?.strata ?? '-'}
                      </p>
                      <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                        {posyandu?.nama ?? report.posyanduId}
                      </h3>
                    </div>
                    <StatusBadge status={report.status} />
                  </div>

                  <p className="mt-2 text-sm text-slate-600 tabular-nums">
                    Periode {formatBulanLabel(report.bulanKey)} · Tanggal{' '}
                    {report.tanggalKegiatan} · {report.kaderHadir} kader hadir
                  </p>

                  <div className="mt-4 grid grid-cols-3 gap-3 border-y border-slate-100 py-3 text-center tabular-nums">
                    <div>
                      <p className="text-xs text-slate-500">Hadir / Sasaran</p>
                      <p className="mt-0.5 text-base font-bold text-slate-900">
                        {sums.totalHadir}/{sums.totalSasaran}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Cakupan ILP</p>
                      <p className="mt-0.5 text-base font-bold text-teal-800">
                        {coverage}%
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Dirujuk</p>
                      <p className="mt-0.5 text-base font-bold text-slate-900">
                        {sums.totalDirujuk}
                      </p>
                    </div>
                  </div>

                  {report.catatanAdmin && (
                    <p className="mt-3 text-sm text-slate-700">
                      <span className="font-semibold">Catatan Admin Promkes:</span>{' '}
                      {report.catatanAdmin}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-2">
                  <button
                    type="button"
                    onClick={() => openModal(report)}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm sm:text-base font-bold text-white transition-colors hover:bg-teal-700"
                  >
                    <Eye className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      Periksa &amp; Verifikasi ({posyandu?.nama ?? 'Laporan'} ·{' '}
                      {formatBulanLabel(report.bulanKey)})
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Detail & Verification Modal */}
      {selectedReport && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-verifikasi-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 sm:items-center sm:p-4"
        >
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-sm font-medium text-teal-700">
                  Verifikasi Admin Promkes · {formatBulanLabel(selectedReport.bulanKey)}
                </p>
                <h2
                  id="modal-verifikasi-title"
                  className="mt-0.5 text-xl font-bold text-slate-900"
                >
                  {selectedPosyandu?.nama ?? selectedReport.posyanduId} —{' '}
                  {selectedPosyandu?.desa}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Tutup detail laporan"
                onClick={closeModal}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {/* Summary Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                <div>
                  <span className="font-semibold text-slate-900">
                    Tanggal Buka:
                  </span>{' '}
                  <span className="tabular-nums">
                    {selectedReport.tanggalKegiatan}
                  </span>{' '}
                  ·{' '}
                  <span className="font-semibold text-slate-900">
                    Kader Hadir:
                  </span>{' '}
                  <span className="tabular-nums">
                    {selectedReport.kaderHadir} orang
                  </span>{' '}
                  ·{' '}
                  <span className="font-semibold text-slate-900">ILP:</span>{' '}
                  {selectedReport.melayaniSemuaUsia
                    ? 'Melayani Semua Usia'
                    : 'Belum Semua Usia'}
                </div>
                <StatusBadge status={selectedReport.status} />
              </div>

              {/* Cluster Breakdown Table */}
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Rekap Kehadiran &amp; Rujukan per Klaster Usia
                </h3>
                <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
                      <tr>
                        <th className="px-3.5 py-2.5 font-semibold">
                          Kelompok Usia
                        </th>
                        <th className="px-3.5 py-2.5 text-right font-semibold">
                          Sasaran
                        </th>
                        <th className="px-3.5 py-2.5 text-right font-semibold">
                          Hadir
                        </th>
                        <th className="px-3.5 py-2.5 text-right font-semibold">
                          Cakupan
                        </th>
                        <th className="px-3.5 py-2.5 text-right font-semibold">
                          Dirujuk
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {CLUSTER_KEYS.map((key) => {
                        const meta = CLUSTER_META[key];
                        const item = selectedReport.clusters[key];
                        const pct = calculateCoveragePercent(
                          item.sasaran,
                          item.hadir
                        );
                        return (
                          <tr key={key}>
                            <td className="px-3.5 py-2.5 font-medium text-slate-900">
                              <span aria-hidden="true" className="mr-1.5">
                                {meta.emoji}
                              </span>
                              {meta.label}
                            </td>
                            <td className="px-3.5 py-2.5 text-right text-slate-700">
                              {item.sasaran}
                            </td>
                            <td className="px-3.5 py-2.5 text-right font-bold text-slate-900">
                              {item.hadir}
                            </td>
                            <td className="px-3.5 py-2.5 text-right font-semibold text-teal-800">
                              {pct}%
                            </td>
                            <td className="px-3.5 py-2.5 text-right text-slate-700">
                              {item.dirujuk}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Penyuluhan, PMT, Dana & Photo */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                  <div>
                    <p className="font-semibold text-slate-900">
                      Topik Penyuluhan
                    </p>
                    <p className="text-slate-700">
                      {selectedReport.topikPenyuluhan.join(', ') || '-'}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">Status PMT</p>
                    <p className="text-slate-700">
                      {formatPmtLabel(selectedReport.statusPmt)}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">Sumber Dana</p>
                    <p className="text-slate-700">
                      {selectedReport.sumberDana.join(', ') || '-'}
                    </p>
                  </div>
                  {selectedReport.catatanKendala && (
                    <div>
                      <p className="font-semibold text-slate-900">
                        Kendala Lapangan Kader
                      </p>
                      <p className="text-slate-700">
                        {selectedReport.catatanKendala}
                      </p>
                    </div>
                  )}
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  {selectedReport.fotoDataUrl ? (
                    <img
                      src={selectedReport.fotoDataUrl}
                      alt={`Dokumentasi ${selectedPosyandu?.nama ?? 'Posyandu'}`}
                      referrerPolicy="no-referrer"
                      className="h-52 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-52 flex-col items-center justify-center gap-2 text-slate-500">
                      <ImageOff className="h-8 w-8" aria-hidden="true" />
                      <span className="text-sm">Tidak ada foto dilampirkan</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Catatan Admin Promkes */}
              <div>
                <label
                  htmlFor="catatan-admin-input"
                  className="block text-base font-bold text-slate-900"
                >
                  Catatan Verifikasi Admin Promkes
                </label>
                <textarea
                  id="catatan-admin-input"
                  rows={3}
                  value={catatanAdmin}
                  onChange={(e) => {
                    setCatatanAdmin(e.target.value);
                    setModalError('');
                  }}
                  placeholder="Berikan apresiasi atau arahan perbaikan untuk kader Posyandu..."
                  className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
                {modalError && (
                  <p role="alert" className="mt-2 text-sm font-semibold text-rose-700">
                    {modalError}
                  </p>
                )}
              </div>

              {/* Verification Actions */}
              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={handleReturnRevision}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-rose-600 bg-white px-5 py-2.5 text-base font-bold text-rose-700 hover:bg-rose-50"
                >
                  <RotateCcw className="h-5 w-5" aria-hidden="true" />
                  Kembalikan untuk Revisi
                </button>
                <button
                  type="button"
                  onClick={handleApprove}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-2.5 text-base font-bold text-white hover:bg-teal-700"
                >
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  Setujui Laporan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

import { useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Download,
  Edit3,
  HeartPulse,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type {
  PhsFamilyRecord,
  Posyandu,
  PuskesmasSettings,
} from '../types/posyandu';
import {
  PHS_INDICATORS,
  computePhsFamilySummary,
  computePhsPuskesmasSummary,
  evaluateArtPhsStatus,
  formatPhsCsv,
  isIndicatorRequiredForArt,
} from '../utils/phsLogic';
import { PhsFormModal } from './PhsFormModal';

interface PhsManagerViewProps {
  records: PhsFamilyRecord[];
  posyandus: Posyandu[];
  desaOptions: string[];
  puskesmasSettings: PuskesmasSettings;
  defaultPosyanduId?: string;
  isAdmin?: boolean;
  onUpsertRecord: (
    record: PhsFamilyRecord,
    mode: 'create' | 'edit'
  ) => { ok: boolean; error?: string };
  onDeleteRecord: (recordId: string) => { ok: boolean; error?: string };
  onBack?: () => void;
}

function getStatusClass(status: string): string {
  if (status === 'Ber-PHS') {
    return 'border-teal-200 bg-teal-50 text-teal-800';
  }
  if (status === 'Belum Ber-PHS') {
    return 'border-rose-200 bg-rose-50 text-rose-800';
  }
  if (status === 'Belum Lengkap') {
    return 'border-amber-200 bg-amber-50 text-amber-800';
  }
  return 'border-slate-200 bg-slate-100 text-slate-600';
}

export function PhsManagerView({
  records,
  posyandus,
  desaOptions,
  puskesmasSettings,
  defaultPosyanduId,
  isAdmin = false,
  onUpsertRecord,
  onDeleteRecord,
  onBack,
}: PhsManagerViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [posyanduFilter, setPosyanduFilter] = useState(
    isAdmin ? 'Semua' : defaultPosyanduId ?? 'Semua'
  );
  const [expandedId, setExpandedId] = useState<string | null>(
    records[0]?.id ?? null
  );
  const [modalState, setModalState] = useState<{
    mode: 'create' | 'edit';
    record?: PhsFamilyRecord;
  } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<PhsFamilyRecord | null>(
    null
  );

  const q = searchTerm.trim().toLowerCase();
  const filteredRecords = records.filter((rec) => {
    const matchPyd =
      posyanduFilter === 'Semua' || rec.posyanduId === posyanduFilter;
    if (!matchPyd) return false;
    if (!q) return true;
    return (
      rec.namaKepalaKeluarga.toLowerCase().includes(q) ||
      rec.namaPosyandu.toLowerCase().includes(q) ||
      rec.desa.toLowerCase().includes(q) ||
      rec.anggotaRumahTangga.some((a) => a.nama.toLowerCase().includes(q))
    );
  });

  const aggregate = computePhsPuskesmasSummary(filteredRecords);

  const handleDownloadCsv = () => {
    const csv = '\uFEFF' + formatPhsCsv(filteredRecords);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pendataan-phs-${puskesmasSettings.activeBulanKey}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const nextKkNumber =
    records.reduce((max, rec) => {
      const n = Number(rec.nomorUrutKk);
      return Number.isFinite(n) && n > max ? n : max;
    }, 0) + 1;

  return (
    <section
      aria-label="Pendataan Perilaku Hidup Sehat"
      className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
    >
      {/* Top Heading */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="mb-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Kembali ke Beranda
            </button>
          )}
          <div className="flex items-center gap-2">
            <HeartPulse className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
              Pendataan Perilaku Hidup Sehat (PHS)
            </h2>
          </div>
          <p className="mt-0.5 text-sm text-slate-600">
            Pencatatan tingkat keluarga (KK) &amp; individu (ART) sesuai definisi operasional baku dan batasan usia.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={filteredRecords.length === 0}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap sm:w-auto"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Ekspor CSV
          </button>
          <button
            type="button"
            onClick={() => setModalState({ mode: 'create' })}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700 whitespace-nowrap sm:w-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Keluarga (KK)
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="text-xs font-semibold text-slate-500">Total Keluarga (KK)</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {aggregate.totalKk}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="text-xs font-semibold text-slate-500">Total ART Terdata</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {aggregate.totalArt}
          </p>
        </div>
        <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3.5">
          <p className="text-xs font-semibold text-teal-800">Individu Ber-PHS</p>
          <p className="mt-1 text-2xl font-bold text-teal-800 tabular-nums">
            {aggregate.berPhsCount}
            <span className="ml-1 text-sm font-medium text-teal-700">
              /{aggregate.wajibDinilaiCount} ({aggregate.persenBerPhs}%)
            </span>
          </p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5">
          <p className="text-xs font-semibold text-rose-800">Belum Ber-PHS</p>
          <p className="mt-1 text-2xl font-bold text-rose-800 tabular-nums">
            {aggregate.belumBerPhsCount}
          </p>
        </div>
      </div>

      {/* Indicator Recap Strip */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <p className="text-sm font-bold text-slate-900">
          Capaian Indikator PHS (Sesuai Batas Usia)
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {PHS_INDICATORS.map((ind) => {
            const stat = aggregate.indicatorStats[ind.key];
            return (
              <div
                key={ind.key}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-800">{ind.shortLabel}</span>
                  <span className="font-semibold text-teal-800 tabular-nums">
                    {stat.ya}/{stat.wajib} ({stat.persenYa}%)
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {ind.syaratLabel} · {ind.definisiOperasional}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Cari kepala keluarga atau ART"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari KK, ART, atau desa..."
              className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none sm:w-64"
            />
          </div>
          <select
            aria-label="Filter Posyandu PHS"
            value={posyanduFilter}
            onChange={(e) => setPosyanduFilter(e.target.value)}
            className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
          >
            <option value="Semua">Semua Posyandu ({records.length})</option>
            {[...posyandus]
              .sort((a, b) => a.nomorUrut - b.nomorUrut)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  #{p.nomorUrut} {p.nama}
                </option>
              ))}
          </select>
        </div>
        <span className="text-xs font-medium text-slate-500 tabular-nums">
          Menampilkan {filteredRecords.length} keluarga
        </span>
      </div>

      {/* Records List (Expandable Cards — clean on both Mobile & Desktop) */}
      <div className="space-y-3">
        {filteredRecords.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center text-sm text-slate-600">
            Belum ada data pendataan PHS untuk filter ini. Klik{' '}
            <strong>&ldquo;Tambah Keluarga (KK)&rdquo;</strong> untuk mulai mencatat.
          </div>
        ) : (
          filteredRecords.map((rec) => {
            const fam = computePhsFamilySummary(rec);
            const isExpanded = expandedId === rec.id;

            return (
              <article
                key={rec.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
              >
                <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700 tabular-nums">
                        KK #{rec.nomorUrutKk}
                      </span>
                      <h3 className="text-base font-bold text-slate-900">
                        {rec.namaKepalaKeluarga}
                      </h3>
                      <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-800 tabular-nums">
                        {fam.berPhsCount}/{fam.wajibDinilaiCount} Ber-PHS ({fam.persenBerPhs}%)
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 tabular-nums">
                      {rec.namaPosyandu} · Desa {rec.desa} · RT {rec.rt}/RW {rec.rw} ·{' '}
                      {rec.tanggalPendataan} · {fam.totalArt} ART
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : rec.id)
                      }
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                          Tutup Detail
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                          Detail ART ({fam.totalArt})
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      aria-label={`Edit PHS KK ${rec.namaKepalaKeluarga}`}
                      onClick={() => setModalState({ mode: 'edit', record: rec })}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      aria-label={`Hapus PHS KK ${rec.namaKepalaKeluarga}`}
                      onClick={() => setConfirmDelete(rec)}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Hapus
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-slate-200 bg-slate-50/70 p-4">
                    <p className="mb-3 text-xs font-medium text-slate-600">
                      Kecamatan: <strong>{rec.kecamatan}</strong> · Puskesmas:{' '}
                      <strong>{rec.puskesmas}</strong>
                    </p>

                    {rec.fotoDataUrl && (
                      <div className="mb-3 flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-2.5 sm:flex-row sm:items-center">
                        <img
                          src={rec.fotoDataUrl}
                          alt={
                            rec.fotoLabel
                              ? `Dokumentasi ${rec.fotoLabel}`
                              : `Dokumentasi PHS KK ${rec.namaKepalaKeluarga}`
                          }
                          className="h-28 w-full rounded-lg object-cover sm:h-20 sm:w-32"
                        />
                        <div className="min-w-0 text-xs">
                          <p className="font-bold text-slate-800">
                            Dokumentasi Pendataan PHS
                          </p>
                          <p className="truncate text-slate-500">
                            {rec.fotoLabel ?? 'dokumentasi_phs.jpg'}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Mobile Cards */}
                    <div className="space-y-2.5 md:hidden">
                      {rec.anggotaRumahTangga.map((art) => {
                        const ev = evaluateArtPhsStatus(art);
                        return (
                          <div
                            key={art.id}
                            className="rounded-xl border border-slate-200 bg-white p-3.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-sm font-bold text-slate-900">
                                  {art.nama}
                                </p>
                                <p className="text-xs text-slate-500 tabular-nums">
                                  {art.umurTahun} th ·{' '}
                                  {art.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'}
                                  {art.punyaFaktorRisiko ? ' · Faktor Risiko' : ''}
                                </p>
                              </div>
                              <span
                                className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-bold ${getStatusClass(
                                  ev.status
                                )}`}
                              >
                                {ev.status}
                              </span>
                            </div>
                            <dl className="mt-2.5 grid grid-cols-2 gap-1.5 border-t border-slate-100 pt-2 text-xs tabular-nums">
                              {PHS_INDICATORS.map((ind) => {
                                const req = isIndicatorRequiredForArt(
                                  ind.key,
                                  art.umurTahun,
                                  art.punyaFaktorRisiko
                                );
                                const val = art.answers[ind.key];
                                return (
                                  <div key={ind.key} className="flex justify-between gap-1">
                                    <dt className="text-slate-500">{ind.shortLabel}:</dt>
                                    <dd className="font-bold text-slate-800">
                                      {!req ? '-' : val === 1 ? '1' : val === 0 ? '0' : '?'}
                                    </dd>
                                  </div>
                                );
                              })}
                            </dl>
                          </div>
                        );
                      })}
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white md:block">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-100 text-slate-700">
                          <tr>
                            <th className="px-3 py-2.5 font-semibold">Nama ART</th>
                            <th className="px-2.5 py-2.5 font-semibold whitespace-nowrap">
                              Umur / JK
                            </th>
                            {PHS_INDICATORS.map((ind) => (
                              <th
                                key={ind.key}
                                className="px-2.5 py-2.5 text-center font-semibold whitespace-nowrap"
                                title={ind.definisiOperasional}
                              >
                                {ind.shortLabel}
                              </th>
                            ))}
                            <th className="px-3 py-2.5 text-right font-semibold whitespace-nowrap">
                              Status Individu
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 tabular-nums">
                          {rec.anggotaRumahTangga.map((art) => {
                            const ev = evaluateArtPhsStatus(art);
                            return (
                              <tr key={art.id}>
                                <td className="px-3 py-2.5 font-semibold text-slate-900">
                                  {art.nama}
                                  {art.punyaFaktorRisiko && (
                                    <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                      Risiko
                                    </span>
                                  )}
                                </td>
                                <td className="px-2.5 py-2.5 text-slate-600 whitespace-nowrap">
                                  {art.umurTahun} th / {art.jenisKelamin}
                                </td>
                                {PHS_INDICATORS.map((ind) => {
                                  const req = isIndicatorRequiredForArt(
                                    ind.key,
                                    art.umurTahun,
                                    art.punyaFaktorRisiko
                                  );
                                  const val = art.answers[ind.key];
                                  return (
                                    <td
                                      key={ind.key}
                                      className="px-2.5 py-2.5 text-center font-bold"
                                    >
                                      {!req ? (
                                        <span className="text-slate-300">-</span>
                                      ) : val === 1 ? (
                                        <span className="text-teal-700">1</span>
                                      ) : val === 0 ? (
                                        <span className="text-rose-700">0</span>
                                      ) : (
                                        <span className="text-amber-600">?</span>
                                      )}
                                    </td>
                                  );
                                })}
                                <td className="px-3 py-2.5 text-right whitespace-nowrap">
                                  <span
                                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getStatusClass(
                                      ev.status
                                    )}`}
                                  >
                                    {ev.status}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalState && (
        <PhsFormModal
          mode={modalState.mode}
          initialRecord={modalState.record}
          posyandus={posyandus}
          desaOptions={desaOptions}
          puskesmasSettings={puskesmasSettings}
          defaultPosyanduId={defaultPosyanduId}
          nextKkNumber={nextKkNumber}
          onSave={onUpsertRecord}
          onClose={() => setModalState(null)}
        />
      )}

      {/* Delete Confirmation */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="phs-del-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 id="phs-del-title" className="text-lg font-bold text-slate-900">
                  Hapus data PHS keluarga ini?
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Data KK <strong>{confirmDelete.namaKepalaKeluarga}</strong> beserta{' '}
                  {confirmDelete.anggotaRumahTangga.length} ART akan dihapus permanen.
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteRecord(confirmDelete.id);
                  setConfirmDelete(null);
                }}
                className="min-h-[42px] rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

import { useState } from 'react';
import { Search } from 'lucide-react';
import type {
  HariBukaDraft,
  HariBukaReport,
  KaderMember,
  Posyandu,
  PosyanduStrata,
  PuskesmasSettings,
} from '../types/posyandu';
import {
  computeAdminSummary,
  computeKaderCapacitySummary,
  computeReportIlpCoverage,
  getPosyanduCurrentMonthReport,
  getPosyanduCurrentStatus,
  sumClusterMetrics,
} from '../utils/posyanduLogic';
import { StatusBadge } from './StatusBadge';

interface AdminRingkasanPanelProps {
  posyandus: Posyandu[];
  kaders: KaderMember[];
  hariBukaReports: HariBukaReport[];
  kunjunganRumahReports: Parameters<typeof computeAdminSummary>[2];
  draftHariBuka: Record<string, HariBukaDraft>;
  puskesmasSettings: PuskesmasSettings;
  searchQuery?: string;
  onSearchQueryChange?: (val: string) => void;
  selectedDesa?: string;
  onSelectedDesaChange?: (val: string) => void;
}

const STRATA_LIST: PosyanduStrata[] = ['Purwa', 'Madya', 'Utama'];

export function AdminRingkasanPanel({
  posyandus,
  kaders,
  hariBukaReports,
  kunjunganRumahReports,
  draftHariBuka,
  puskesmasSettings,
  searchQuery: controlledSearch,
  onSearchQueryChange,
  selectedDesa: controlledDesa,
  onSelectedDesaChange,
}: AdminRingkasanPanelProps) {
  const [internalSearch, setInternalSearch] = useState('');
  const [internalDesa, setInternalDesa] = useState('Semua');

  const searchQuery = controlledSearch ?? internalSearch;
  const setSearchQuery = onSearchQueryChange ?? setInternalSearch;
  const selectedDesa = controlledDesa ?? internalDesa;
  const setSelectedDesa = onSelectedDesaChange ?? setInternalDesa;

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

  return (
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
              ['UTAMA', 'MADYA', 'PURWA', 'BELUM ADA STATUS'] as const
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
  );
}

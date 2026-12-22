import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import type {
  HariBukaDraft,
  HariBukaReport,
  KunjunganRumahReport,
  Posyandu,
} from '../types/posyandu';
import {
  MICROSITE_HEADERS,
  formatMicrositeCsv,
  formatMicrositeTsv,
  mapReportsToMicrositeRows,
} from '../utils/posyanduLogic';
import { StatusBadge } from './StatusBadge';

interface AdminMicrositePanelProps {
  posyandus: Posyandu[];
  filteredPosyandus?: Posyandu[];
  hariBukaReports: HariBukaReport[];
  kunjunganRumahReports: KunjunganRumahReport[];
  draftHariBuka: Record<string, HariBukaDraft>;
  activeBulanKey: string;
}

export function AdminMicrositePanel({
  posyandus,
  filteredPosyandus,
  hariBukaReports,
  kunjunganRumahReports,
  draftHariBuka,
  activeBulanKey,
}: AdminMicrositePanelProps) {
  const [copied, setCopied] = useState(false);

  const displayPosyandus = filteredPosyandus ?? posyandus;

  const micrositeRows = mapReportsToMicrositeRows(
    displayPosyandus,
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
                <Check className="h-4 w-4 text-teal-700" aria-hidden="true" />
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
                      ? 'sticky left-0 z-10 border-r border-slate-200 bg-slate-50'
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
                <td className="px-3 py-3 text-right">{row.totalDirujuk}</td>
                <td className="px-3 py-3 max-w-[220px] text-slate-700">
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
  );
}

import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileEdit,
  FileWarning,
} from 'lucide-react';
import type { PosyanduMonthStatus } from '../types/posyandu';

interface StatusBadgeProps {
  status: PosyanduMonthStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  switch (status) {
    case 'Sudah Diverifikasi':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-sm font-semibold text-teal-800 whitespace-nowrap">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
          Sudah Diverifikasi
        </span>
      );
    case 'Menunggu Verifikasi':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-sm font-semibold text-amber-800 whitespace-nowrap">
          <Clock className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          Menunggu Verifikasi
        </span>
      );
    case 'Perlu Revisi':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-sm font-semibold text-rose-800 whitespace-nowrap">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
          Perlu Revisi
        </span>
      );
    case 'Draft Tersimpan':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-sm font-semibold text-sky-800 whitespace-nowrap">
          <FileEdit className="h-4 w-4 shrink-0 text-sky-700" aria-hidden="true" />
          Draft Tersimpan
        </span>
      );
    case 'Belum Lapor':
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 text-sm font-semibold text-slate-700 whitespace-nowrap">
          <FileWarning className="h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
          Belum Lapor
        </span>
      );
  }
}

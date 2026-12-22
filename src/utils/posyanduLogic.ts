import type {
  ClusterKey,
  ClusterMetrics,
  HariBukaDraft,
  HariBukaReport,
  KaderMember,
  KaderTingkatan,
  KunjunganRumahReport,
  MicrositeRow,
  PmtStatus,
  Posyandu,
  PosyanduMonthStatus,
  PosyanduStrata,
} from '../types/posyandu';

export const CURRENT_MONTH_KEY = '2026-12';
export const PREVIOUS_MONTH_KEY = '2026-11';

export const CLUSTER_KEYS: ClusterKey[] = [
  'bayi_balita',
  'ibu_hamil',
  'remaja',
  'usia_produktif',
  'lansia',
];

export const CLUSTER_META: Record<
  ClusterKey,
  {
    label: string;
    shortLabel: string;
    emoji: string;
    cardBg: string;
    cardBorder: string;
    accentText: string;
    badgeBg: string;
  }
> = {
  bayi_balita: {
    label: 'Bayi & Balita',
    shortLabel: 'Bayi/Balita',
    emoji: '👶',
    cardBg: 'bg-sky-50/60',
    cardBorder: 'border-sky-200',
    accentText: 'text-sky-800',
    badgeBg: 'bg-sky-100 text-sky-800',
  },
  ibu_hamil: {
    label: 'Ibu Hamil, Bersalin & Nifas',
    shortLabel: 'Ibu Hamil',
    emoji: '🤰',
    cardBg: 'bg-rose-50/60',
    cardBorder: 'border-rose-200',
    accentText: 'text-rose-800',
    badgeBg: 'bg-rose-100 text-rose-800',
  },
  remaja: {
    label: 'Anak Usia Sekolah & Remaja',
    shortLabel: 'Sekolah/Remaja',
    emoji: '🎒',
    cardBg: 'bg-amber-50/60',
    cardBorder: 'border-amber-200',
    accentText: 'text-amber-800',
    badgeBg: 'bg-amber-100 text-amber-800',
  },
  usia_produktif: {
    label: 'Usia Produktif (15–59 Tahun)',
    shortLabel: 'Produktif',
    emoji: '💼',
    cardBg: 'bg-teal-50/60',
    cardBorder: 'border-teal-200',
    accentText: 'text-teal-800',
    badgeBg: 'bg-teal-100 text-teal-800',
  },
  lansia: {
    label: 'Lansia (≥ 60 Tahun)',
    shortLabel: 'Lansia',
    emoji: '👴',
    cardBg: 'bg-indigo-50/60',
    cardBorder: 'border-indigo-200',
    accentText: 'text-indigo-800',
    badgeBg: 'bg-indigo-100 text-indigo-800',
  },
};

export const TOPIK_PENYULUHAN_OPTIONS = [
  'Gizi & Cegah Stunting',
  'Kesehatan Ibu & Anak (KIA)',
  'Imunisasi',
  'Cek Kesehatan / Hipertensi / Gula',
  'PHBS (Perilaku Hidup Bersih & Sehat)',
];

export const PMT_OPTIONS: { value: PmtStatus; label: string; hint: string }[] = [
  {
    value: 'sesuai_standar',
    label: 'Ya, menu sesuai standar gizi',
    hint: 'Mengandung protein hewani, karbohidrat, serta sayur/buah',
  },
  {
    value: 'belum_standar',
    label: 'Ya, tapi belum sesuai standar',
    hint: 'Makanan tambahan tersedia namun komposisi gizi belum lengkap',
  },
  {
    value: 'tidak_ada',
    label: 'Tidak ada PMT hari ini',
    hint: 'Tidak membagikan makanan tambahan pada jadwal hari ini',
  },
];

export const SUMBER_DANA_OPTIONS = [
  'Dana Desa',
  'Swadaya Masyarakat',
  'APBD',
  'Lainnya',
];

export const TINDAK_LANJUT_OPTIONS = [
  'Edukasi Kesehatan Keluarga',
  'Rujukan ke Puskesmas',
  'Pendampingan Minum Obat / TTD',
];

export function formatPmtLabel(status: PmtStatus): string {
  const found = PMT_OPTIONS.find((opt) => opt.value === status);
  return found ? found.label : '-';
}

export function formatBulanLabel(bulanKey: string): string {
  const [year, month] = bulanKey.split('-');
  const monthNames: Record<string, string> = {
    '01': 'Januari',
    '02': 'Februari',
    '03': 'Maret',
    '04': 'April',
    '05': 'Mei',
    '06': 'Juni',
    '07': 'Juli',
    '08': 'Agustus',
    '09': 'September',
    '10': 'Oktober',
    '11': 'November',
    '12': 'Desember',
  };
  return `${monthNames[month] ?? month} ${year}`;
}

export function calculateCoveragePercent(sasaran: number, hadir: number): number {
  if (!Number.isFinite(sasaran) || sasaran <= 0) return 0;
  if (!Number.isFinite(hadir) || hadir <= 0) return 0;
  return Math.round((hadir / sasaran) * 100);
}

export function validateClusterEntry(entry: ClusterMetrics): {
  valid: boolean;
  error?: string;
} {
  if (entry.sasaran < 0 || entry.hadir < 0 || entry.dirujuk < 0) {
    return {
      valid: false,
      error: 'Angka tidak boleh bernilai negatif',
    };
  }
  if (entry.hadir > entry.sasaran) {
    return {
      valid: false,
      error: 'Jumlah hadir tidak boleh lebih besar dari sasaran',
    };
  }
  if (entry.dirujuk > entry.hadir) {
    return {
      valid: false,
      error: 'Jumlah dirujuk tidak boleh melebihi warga yang hadir',
    };
  }
  return { valid: true };
}

export function validateAllClusters(
  clusters: Record<ClusterKey, ClusterMetrics>
): boolean {
  return CLUSTER_KEYS.every((key) => validateClusterEntry(clusters[key]).valid);
}

export function sumClusterMetrics(
  clusters: Record<ClusterKey, ClusterMetrics>
): { totalSasaran: number; totalHadir: number; totalDirujuk: number } {
  return CLUSTER_KEYS.reduce(
    (acc, key) => {
      acc.totalSasaran += clusters[key]?.sasaran ?? 0;
      acc.totalHadir += clusters[key]?.hadir ?? 0;
      acc.totalDirujuk += clusters[key]?.dirujuk ?? 0;
      return acc;
    },
    { totalSasaran: 0, totalHadir: 0, totalDirujuk: 0 }
  );
}

export function computeReportIlpCoverage(report: HariBukaReport): number {
  const { totalSasaran, totalHadir } = sumClusterMetrics(report.clusters);
  return calculateCoveragePercent(totalSasaran, totalHadir);
}

export function getPosyanduCurrentMonthReport(
  posyanduId: string,
  reports: HariBukaReport[],
  bulanKey: string = CURRENT_MONTH_KEY
): HariBukaReport | undefined {
  return reports.find(
    (r) => r.posyanduId === posyanduId && r.bulanKey === bulanKey
  );
}

export function getPosyanduCurrentStatus(
  posyanduId: string,
  reports: HariBukaReport[],
  drafts: Record<string, HariBukaDraft>,
  bulanKey: string = CURRENT_MONTH_KEY
): PosyanduMonthStatus {
  const report = getPosyanduCurrentMonthReport(posyanduId, reports, bulanKey);
  if (report) {
    return report.status;
  }
  if (drafts[posyanduId]) {
    return 'Draft Tersimpan';
  }
  return 'Belum Lapor';
}

export function getInitialSasaranForPosyandu(
  posyandu: Posyandu,
  reports: HariBukaReport[]
): Record<ClusterKey, ClusterMetrics> {
  const defaultTotal = CLUSTER_KEYS.reduce(
    (sum, key) => sum + (posyandu.defaultSasaran[key] ?? 0),
    0
  );
  if (defaultTotal === 0) {
    return {
      bayi_balita: { sasaran: 0, hadir: 0, dirujuk: 0 },
      ibu_hamil: { sasaran: 0, hadir: 0, dirujuk: 0 },
      remaja: { sasaran: 0, hadir: 0, dirujuk: 0 },
      usia_produktif: { sasaran: 0, hadir: 0, dirujuk: 0 },
      lansia: { sasaran: 0, hadir: 0, dirujuk: 0 },
    };
  }

  const sorted = reports
    .filter((r) => r.posyanduId === posyandu.id)
    .sort((a, b) => b.bulanKey.localeCompare(a.bulanKey));

  const source = sorted[0]?.clusters;

  return {
    bayi_balita: {
      sasaran: posyandu.defaultSasaran.bayi_balita || source?.bayi_balita.sasaran || 0,
      hadir: 0,
      dirujuk: 0,
    },
    ibu_hamil: {
      sasaran: posyandu.defaultSasaran.ibu_hamil || source?.ibu_hamil.sasaran || 0,
      hadir: 0,
      dirujuk: 0,
    },
    remaja: {
      sasaran: posyandu.defaultSasaran.remaja || source?.remaja.sasaran || 0,
      hadir: 0,
      dirujuk: 0,
    },
    usia_produktif: {
      sasaran:
        posyandu.defaultSasaran.usia_produktif ||
        source?.usia_produktif.sasaran ||
        0,
      hadir: 0,
      dirujuk: 0,
    },
    lansia: {
      sasaran: posyandu.defaultSasaran.lansia || source?.lansia.sasaran || 0,
      hadir: 0,
      dirujuk: 0,
    },
  };
}

export interface AdminSummary {
  totalPosyandu: number;
  posyanduAktifBulanIni: number;
  posyanduTerverifikasi: number;
  menungguVerifikasi: number;
  rataRataCakupanIlp: number;
  totalKunjunganRumah: number;
  totalKaderTerdaftar: number;
  strataCounts: Record<PosyanduStrata, { posyandu: number; kader: number }>;
}

export function computeAdminSummary(
  posyandus: Posyandu[],
  reports: HariBukaReport[],
  visits: KunjunganRumahReport[],
  bulanKey: string = CURRENT_MONTH_KEY
): AdminSummary {
  const currentReports = reports.filter((r) => r.bulanKey === bulanKey);
  const currentVisits = visits.filter((v) => v.bulanKey === bulanKey);

  const posyanduAktifBulanIni = currentReports.length;
  const posyanduTerverifikasi = currentReports.filter(
    (r) => r.status === 'Sudah Diverifikasi'
  ).length;
  const menungguVerifikasi = currentReports.filter(
    (r) => r.status === 'Menunggu Verifikasi'
  ).length;

  let totalSasaranAll = 0;
  let totalHadirAll = 0;
  for (const rep of currentReports) {
    const sums = sumClusterMetrics(rep.clusters);
    totalSasaranAll += sums.totalSasaran;
    totalHadirAll += sums.totalHadir;
  }

  const rataRataCakupanIlp = calculateCoveragePercent(
    totalSasaranAll,
    totalHadirAll
  );

  const totalKunjunganRumah = currentVisits.reduce(
    (sum, v) => sum + v.jumlahRumah,
    0
  );

  const strataCounts: Record<PosyanduStrata, { posyandu: number; kader: number }> = {
    Purwa: { posyandu: 0, kader: 0 },
    Madya: { posyandu: 0, kader: 0 },
    Utama: { posyandu: 0, kader: 0 },
  };

  let totalKaderTerdaftar = 0;
  for (const p of posyandus) {
    totalKaderTerdaftar += p.jumlahKaderTerdaftar;
    strataCounts[p.strata].posyandu += 1;
    strataCounts[p.strata].kader += p.jumlahKaderTerdaftar;
  }

  return {
    totalPosyandu: posyandus.length,
    posyanduAktifBulanIni,
    posyanduTerverifikasi,
    menungguVerifikasi,
    rataRataCakupanIlp,
    totalKunjunganRumah,
    totalKaderTerdaftar,
    strataCounts,
  };
}

export interface KaderCapacitySummary {
  totalKader: number;
  tingkatanCounts: Record<KaderTingkatan, number>;
  terlatih25Count: number;
  terlatih25Persen: number;
}

export function computeKaderCapacitySummary(
  kaders: KaderMember[]
): KaderCapacitySummary {
  const tingkatanCounts: Record<KaderTingkatan, number> = {
    UTAMA: 0,
    MADYA: 0,
    PURWA: 0,
    'BELUM ADA STATUS': 0,
  };

  let terlatih25Count = 0;
  for (const kader of kaders) {
    tingkatanCounts[kader.tingkatan] =
      (tingkatanCounts[kader.tingkatan] ?? 0) + 1;
    if (kader.pelatihan25Keterampilan) {
      terlatih25Count += 1;
    }
  }

  const totalKader = kaders.length;
  const terlatih25Persen =
    totalKader > 0 ? Math.round((terlatih25Count / totalKader) * 100) : 0;

  return {
    totalKader,
    tingkatanCounts,
    terlatih25Count,
    terlatih25Persen,
  };
}

export function mapReportsToMicrositeRows(
  posyandus: Posyandu[],
  reports: HariBukaReport[],
  visits: KunjunganRumahReport[],
  drafts: Record<string, HariBukaDraft> = {},
  bulanKey: string = CURRENT_MONTH_KEY
): MicrositeRow[] {
  return posyandus.map((posyandu) => {
    const report = getPosyanduCurrentMonthReport(posyandu.id, reports, bulanKey);
    const totalRumah = visits
      .filter((v) => v.posyanduId === posyandu.id && v.bulanKey === bulanKey)
      .reduce((acc, v) => acc + v.jumlahRumah, 0);

    if (!report) {
      return {
        namaPosyandu: posyandu.nama,
        desa: posyandu.desa,
        strata: posyandu.strata,
        bulanLapor: formatBulanLabel(bulanKey),
        melayaniSemuaUsiaIlp: 'Belum',
        kaderHadir: 0,
        bayiBalitaSasaran: posyandu.defaultSasaran.bayi_balita,
        bayiBalitaHadir: 0,
        ibuHamilSasaran: posyandu.defaultSasaran.ibu_hamil,
        ibuHamilHadir: 0,
        remajaSasaran: posyandu.defaultSasaran.remaja,
        remajaHadir: 0,
        produktifSasaran: posyandu.defaultSasaran.usia_produktif,
        produktifHadir: 0,
        lansiaSasaran: posyandu.defaultSasaran.lansia,
        lansiaHadir: 0,
        cakupanIlpPersen: 0,
        totalDirujuk: 0,
        topikPenyuluhan: '-',
        statusPmt: '-',
        sumberDana: '-',
        totalRumahDikunjungi: totalRumah,
        statusVerifikasi: drafts[posyandu.id] ? 'Draft Tersimpan' : 'Belum Lapor',
      };
    }

    const sums = sumClusterMetrics(report.clusters);

    return {
      namaPosyandu: posyandu.nama,
      desa: posyandu.desa,
      strata: posyandu.strata,
      bulanLapor: formatBulanLabel(report.bulanKey),
      melayaniSemuaUsiaIlp: report.melayaniSemuaUsia ? 'Ya' : 'Belum',
      kaderHadir: report.kaderHadir,
      bayiBalitaSasaran: report.clusters.bayi_balita.sasaran,
      bayiBalitaHadir: report.clusters.bayi_balita.hadir,
      ibuHamilSasaran: report.clusters.ibu_hamil.sasaran,
      ibuHamilHadir: report.clusters.ibu_hamil.hadir,
      remajaSasaran: report.clusters.remaja.sasaran,
      remajaHadir: report.clusters.remaja.hadir,
      produktifSasaran: report.clusters.usia_produktif.sasaran,
      produktifHadir: report.clusters.usia_produktif.hadir,
      lansiaSasaran: report.clusters.lansia.sasaran,
      lansiaHadir: report.clusters.lansia.hadir,
      cakupanIlpPersen: calculateCoveragePercent(sums.totalSasaran, sums.totalHadir),
      totalDirujuk: sums.totalDirujuk,
      topikPenyuluhan:
        report.topikPenyuluhan.length > 0
          ? report.topikPenyuluhan.join('; ')
          : '-',
      statusPmt: formatPmtLabel(report.statusPmt),
      sumberDana:
        report.sumberDana.length > 0 ? report.sumberDana.join('; ') : '-',
      totalRumahDikunjungi: totalRumah,
      statusVerifikasi: report.status,
    };
  });
}

export const MICROSITE_HEADERS = [
  'Nama Posyandu',
  'Desa/Kelurahan',
  'Strata',
  'Bulan Lapor',
  'Layanan Semua Usia (ILP)',
  'Kader Hadir',
  'Balita (Hadir/Sasaran)',
  'Bumil (Hadir/Sasaran)',
  'Remaja (Hadir/Sasaran)',
  'Produktif (Hadir/Sasaran)',
  'Lansia (Hadir/Sasaran)',
  'Cakupan ILP (%)',
  'Total Dirujuk',
  'Topik Penyuluhan',
  'Status PMT',
  'Sumber Dana',
  'Kunjungan Rumah',
  'Status Verifikasi',
];

function rowToExportCells(row: MicrositeRow): string[] {
  return [
    row.namaPosyandu,
    row.desa,
    row.strata,
    row.bulanLapor,
    row.melayaniSemuaUsiaIlp,
    String(row.kaderHadir),
    `${row.bayiBalitaHadir}/${row.bayiBalitaSasaran}`,
    `${row.ibuHamilHadir}/${row.ibuHamilSasaran}`,
    `${row.remajaHadir}/${row.remajaSasaran}`,
    `${row.produktifHadir}/${row.produktifSasaran}`,
    `${row.lansiaHadir}/${row.lansiaSasaran}`,
    `${row.cakupanIlpPersen}%`,
    String(row.totalDirujuk),
    row.topikPenyuluhan,
    row.statusPmt,
    row.sumberDana,
    String(row.totalRumahDikunjungi),
    row.statusVerifikasi,
  ];
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function formatMicrositeCsv(rows: MicrositeRow[]): string {
  const headerLine = MICROSITE_HEADERS.map(escapeCsvCell).join(',');
  const dataLines = rows.map((row) =>
    rowToExportCells(row).map(escapeCsvCell).join(',')
  );
  return [headerLine, ...dataLines].join('\r\n');
}

export function formatMicrositeTsv(rows: MicrositeRow[]): string {
  const headerLine = MICROSITE_HEADERS.join('\t');
  const dataLines = rows.map((row) =>
    rowToExportCells(row)
      .map((cell) => cell.replace(/\t|\r|\n/g, ' '))
      .join('\t')
  );
  return [headerLine, ...dataLines].join('\n');
}

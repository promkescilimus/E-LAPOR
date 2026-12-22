import type { AppState, CustomFeature } from '../types/posyandu';
import { computePhsPuskesmasSummary } from './phsLogic';
import { computeReportIlpCoverage } from './posyanduLogic';

export type PeriodMode = 'bulan' | 'triwulan' | 'semester' | 'tahun';

export interface ActivityPhotoItem {
  id: string;
  activityId: string;
  activityLabel: string;
  title: string;
  subtitle: string;
  date: string;
  fotoDataUrl: string;
  fotoLabel: string;
}

export interface TrendBucket {
  id: string;
  shortLabel: string;
  fullLabel: string;
  totalCount: number;
  isSelected: boolean;
  monthIndex?: number; // 1..12
  quarter?: 1 | 2 | 3 | 4;
  semester?: 1 | 2;
  year: number;
}

export interface ActivityMetricItem {
  id: string;
  label: string;
  category: 'inti' | 'phs' | 'promkes';
  count: number;
  unit: string;
  detailText: string;
  colorClass: string;
  dotColor: string;
  barInactiveClass: string;
  trendBuckets: TrendBucket[];
  photos: ActivityPhotoItem[];
}

export interface PeriodSummaryResult {
  mode: PeriodMode;
  year: number;
  month: number; // 1..12
  quarter: 1 | 2 | 3 | 4;
  semester: 1 | 2;
  periodLabel: string;
  totalKegiatan: number;
  totalDokumentasiFoto: number;
  posyanduLaporCount: number;
  totalPosyandu: number;
  rataRataCakupanIlp: number;
  totalRumahDikunjungi: number;
  totalKkPhs: number;
  persenBerPhs: number;
  totalPesertaPromkes: number;
  activities: ActivityMetricItem[];
  trendBuckets: TrendBucket[];
  availableYears: number[];
}

export const BULAN_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const BULAN_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function parseYearMonth(dateStr: string | undefined): { year: number; month: number } | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const match = /^(\d{4})-(\d{2})/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
    return null;
  }
  return { year, month };
}

export function getQuarterFromMonth(month: number): 1 | 2 | 3 | 4 {
  if (month <= 3) return 1;
  if (month <= 6) return 2;
  if (month <= 9) return 3;
  return 4;
}

export function getSemesterFromMonth(month: number): 1 | 2 {
  return month <= 6 ? 1 : 2;
}

export function getDefaultSelectionFromActiveBulan(activeBulanKey: string): {
  year: number;
  month: number;
  quarter: 1 | 2 | 3 | 4;
  semester: 1 | 2;
} {
  const parsed = parseYearMonth(activeBulanKey) ?? { year: 2026, month: 12 };
  return {
    year: parsed.year,
    month: parsed.month,
    quarter: getQuarterFromMonth(parsed.month),
    semester: getSemesterFromMonth(parsed.month),
  };
}

function getFeatureRecordDate(
  feature: CustomFeature,
  values: Record<string, string | number | boolean>,
  createdAt: string
): string {
  const direct = values.tanggal;
  if (typeof direct === 'string' && parseYearMonth(direct)) {
    return direct;
  }
  const dateField = feature.fields.find((f) => f.type === 'date');
  if (dateField) {
    const val = values[dateField.id];
    if (typeof val === 'string' && parseYearMonth(val)) {
      return val;
    }
  }
  return createdAt.slice(0, 10);
}

function getFeatureRecordTitle(
  feature: CustomFeature,
  values: Record<string, string | number | boolean>
): string {
  const preferredKeys = ['topik', 'nama_kegiatan', 'kegiatan', 'tahap', 'lokasi'];
  for (const key of preferredKeys) {
    const raw = values[key];
    if (typeof raw === 'string' && raw.trim()) return raw.trim();
  }
  const textField = feature.fields.find(
    (f) => f.type === 'text' || f.type === 'select'
  );
  if (textField) {
    const raw = values[textField.id];
    if (typeof raw === 'string' && raw.trim()) return raw.trim();
  }
  return feature.namaMenu;
}

function getFeatureParticipantCount(
  feature: CustomFeature,
  values: Record<string, string | number | boolean>
): number {
  const preferredKeys = ['jumlah_peserta', 'jumlah_responden'];
  for (const key of preferredKeys) {
    const raw = values[key];
    if (raw !== undefined && raw !== '') {
      const n = Number(raw);
      if (Number.isFinite(n) && n > 0) return n;
    }
  }
  const numericField = feature.fields.find(
    (f) =>
      f.type === 'number' &&
      /peserta|responden|hadir|sasaran/i.test(`${f.id} ${f.label}`)
  );
  if (numericField) {
    const n = Number(values[numericField.id]);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return 0;
}

function matchesPeriod(
  ym: { year: number; month: number } | null,
  mode: PeriodMode,
  year: number,
  month: number,
  quarter: 1 | 2 | 3 | 4,
  semester: 1 | 2
): boolean {
  if (!ym || ym.year !== year) return false;
  if (mode === 'tahun') return true;
  if (mode === 'bulan') return ym.month === month;
  if (mode === 'triwulan') return getQuarterFromMonth(ym.month) === quarter;
  return getSemesterFromMonth(ym.month) === semester;
}

export function getAvailableYearsFromState(state: AppState): number[] {
  const years = new Set<number>();
  const active = parseYearMonth(state.puskesmasSettings.activeBulanKey);
  if (active) years.add(active.year);

  for (const r of state.hariBukaReports) {
    const ym = parseYearMonth(r.tanggalKegiatan || r.bulanKey);
    if (ym) years.add(ym.year);
  }
  for (const v of state.kunjunganRumahReports) {
    const ym = parseYearMonth(v.tanggalKunjungan || v.bulanKey);
    if (ym) years.add(ym.year);
  }
  for (const p of state.phsRecords) {
    const ym = parseYearMonth(p.tanggalPendataan || p.bulanKey);
    if (ym) years.add(ym.year);
  }
  for (const f of state.customFeatures) {
    for (const rec of f.records) {
      const ym = parseYearMonth(getFeatureRecordDate(f, rec.values, rec.createdAt));
      if (ym) years.add(ym.year);
    }
  }
  if (years.size === 0) years.add(2026);
  return Array.from(years).sort((a, b) => b - a);
}

function buildTrendBuckets(
  mode: PeriodMode,
  year: number,
  month: number,
  quarter: 1 | 2 | 3 | 4,
  semester: 1 | 2,
  availableYears: number[],
  counter: (predicate: (ym: { year: number; month: number } | null) => boolean) => number
): TrendBucket[] {
  const buckets: TrendBucket[] = [];
  if (mode === 'bulan') {
    for (let m = 1; m <= 12; m += 1) {
      buckets.push({
        id: `${year}-${String(m).padStart(2, '0')}`,
        shortLabel: BULAN_SHORT_ID[m - 1],
        fullLabel: `${BULAN_NAMES_ID[m - 1]} ${year}`,
        totalCount: counter((ym) => Boolean(ym && ym.year === year && ym.month === m)),
        isSelected: m === month,
        monthIndex: m,
        year,
      });
    }
  } else if (mode === 'triwulan') {
    const ranges: Record<1 | 2 | 3 | 4, string> = {
      1: 'Jan–Mar',
      2: 'Apr–Jun',
      3: 'Jul–Sep',
      4: 'Okt–Des',
    };
    ([1, 2, 3, 4] as const).forEach((q) => {
      buckets.push({
        id: `${year}-TW${q}`,
        shortLabel: `TW ${q}`,
        fullLabel: `TW ${q} (${ranges[q]}) ${year}`,
        totalCount: counter(
          (ym) => Boolean(ym && ym.year === year && getQuarterFromMonth(ym.month) === q)
        ),
        isSelected: q === quarter,
        quarter: q,
        year,
      });
    });
  } else if (mode === 'semester') {
    ([1, 2] as const).forEach((s) => {
      buckets.push({
        id: `${year}-S${s}`,
        shortLabel: `Sem ${s}`,
        fullLabel:
          s === 1 ? `Semester 1 (Jan–Jun) ${year}` : `Semester 2 (Jul–Des) ${year}`,
        totalCount: counter(
          (ym) => Boolean(ym && ym.year === year && getSemesterFromMonth(ym.month) === s)
        ),
        isSelected: s === semester,
        semester: s,
        year,
      });
    });
  } else {
    const yearsForTrend = Array.from(new Set([...availableYears, year - 1, year])).sort(
      (a, b) => a - b
    );
    yearsForTrend.forEach((yr) => {
      buckets.push({
        id: `Y-${yr}`,
        shortLabel: String(yr),
        fullLabel: `Tahun ${yr}`,
        totalCount: counter((ym) => Boolean(ym && ym.year === yr)),
        isSelected: yr === year,
        year: yr,
      });
    });
  }
  return buckets;
}

export function getPeriodLabel(
  mode: PeriodMode,
  year: number,
  month: number,
  quarter: 1 | 2 | 3 | 4,
  semester: 1 | 2
): string {
  if (mode === 'bulan') {
    return `${BULAN_NAMES_ID[month - 1] ?? 'Desember'} ${year}`;
  }
  if (mode === 'triwulan') {
    const ranges: Record<1 | 2 | 3 | 4, string> = {
      1: 'Jan–Mar',
      2: 'Apr–Jun',
      3: 'Jul–Sep',
      4: 'Okt–Des',
    };
    return `TW ${quarter} (${ranges[quarter]}) ${year}`;
  }
  if (mode === 'semester') {
    return semester === 1
      ? `Semester 1 (Jan–Jun) ${year}`
      : `Semester 2 (Jul–Des) ${year}`;
  }
  return `Tahun ${year}`;
}

export function computeAchievementSummary(
  state: AppState,
  selection: {
    mode: PeriodMode;
    year: number;
    month: number;
    quarter: 1 | 2 | 3 | 4;
    semester: 1 | 2;
  }
): PeriodSummaryResult {
  const { mode, year, month, quarter, semester } = selection;
  const availableYears = getAvailableYearsFromState(state);
  const posyanduMap = new Map(state.posyandus.map((p) => [p.id, p]));

  const inPeriod = (dateStr: string | undefined) =>
    matchesPeriod(parseYearMonth(dateStr), mode, year, month, quarter, semester);

  // 1. Hari Buka Posyandu
  const filteredReports = state.hariBukaReports.filter((r) =>
    inPeriod(r.tanggalKegiatan || r.bulanKey)
  );
  const posyanduLaporSet = new Set(filteredReports.map((r) => r.posyanduId));
  const rataRataCakupanIlp =
    filteredReports.length > 0
      ? Math.round(
          filteredReports.reduce((sum, r) => sum + computeReportIlpCoverage(r), 0) /
            filteredReports.length
        )
      : 0;
  const hariBukaPhotos: ActivityPhotoItem[] = filteredReports
    .filter((r) => Boolean(r.fotoDataUrl))
    .map((r) => {
      const pos = posyanduMap.get(r.posyanduId);
      return {
        id: r.id,
        activityId: 'hari_buka',
        activityLabel: 'Hari Buka Posyandu',
        title: pos ? `${pos.nama} (${pos.desa})` : 'Posyandu',
        subtitle: `Cakupan ILP ${computeReportIlpCoverage(r)}% · ${r.status}`,
        date: r.tanggalKegiatan || r.bulanKey,
        fotoDataUrl: r.fotoDataUrl!,
        fotoLabel: r.fotoLabel ?? 'dokumentasi_hari_buka.jpg',
      };
    });

  // 2. Kunjungan Rumah
  const filteredVisits = state.kunjunganRumahReports.filter((v) =>
    inPeriod(v.tanggalKunjungan || v.bulanKey)
  );
  const totalRumahDikunjungi = filteredVisits.reduce(
    (sum, v) => sum + v.jumlahRumah,
    0
  );
  const kunjunganPhotos: ActivityPhotoItem[] = filteredVisits
    .filter((v) => Boolean(v.fotoDataUrl))
    .map((v) => {
      const pos = posyanduMap.get(v.posyanduId);
      return {
        id: v.id,
        activityId: 'kunjungan_rumah',
        activityLabel: 'Kunjungan Rumah',
        title: pos ? `${pos.nama} (${pos.desa})` : 'Kunjungan Rumah',
        subtitle: `${v.jumlahRumah} rumah dikunjungi`,
        date: v.tanggalKunjungan || v.bulanKey,
        fotoDataUrl: v.fotoDataUrl!,
        fotoLabel: v.fotoLabel ?? 'dokumentasi_kunjungan.jpg',
      };
    });

  // 3. Pendataan PHS
  const filteredPhs = state.phsRecords.filter((p) =>
    inPeriod(p.tanggalPendataan || p.bulanKey)
  );
  const phsSummary = computePhsPuskesmasSummary(filteredPhs);
  const phsPhotos: ActivityPhotoItem[] = filteredPhs
    .filter((p) => Boolean(p.fotoDataUrl))
    .map((p) => ({
      id: p.id,
      activityId: 'pendataan_phs',
      activityLabel: 'Pendataan PHS',
      title: `KK ${p.namaKepalaKeluarga}`,
      subtitle: `${p.namaPosyandu} · RT ${p.rt}/RW ${p.rw}`,
      date: p.tanggalPendataan || p.bulanKey,
      fotoDataUrl: p.fotoDataUrl!,
      fotoLabel: p.fotoLabel ?? 'dokumentasi_phs.jpg',
    }));

  const activities: ActivityMetricItem[] = [
    {
      id: 'hari_buka',
      label: 'Hari Buka Posyandu',
      category: 'inti',
      count: filteredReports.length,
      unit: 'laporan',
      detailText:
        filteredReports.length > 0
          ? `${posyanduLaporSet.size}/${state.posyandus.length} Posyandu · ILP ${rataRataCakupanIlp}%`
          : 'Belum ada laporan pada periode ini',
      colorClass: 'bg-teal-600',
      dotColor: 'bg-teal-600',
      barInactiveClass: 'bg-teal-200 group-hover:bg-teal-400',
      trendBuckets: buildTrendBuckets(
        mode,
        year,
        month,
        quarter,
        semester,
        availableYears,
        (pred) =>
          state.hariBukaReports.filter((r) =>
            pred(parseYearMonth(r.tanggalKegiatan || r.bulanKey))
          ).length
      ),
      photos: hariBukaPhotos,
    },
    {
      id: 'kunjungan_rumah',
      label: 'Kunjungan Rumah',
      category: 'inti',
      count: filteredVisits.length,
      unit: 'kegiatan',
      detailText:
        filteredVisits.length > 0
          ? `${totalRumahDikunjungi} rumah dikunjungi`
          : 'Belum ada kunjungan tercatat',
      colorClass: 'bg-teal-500',
      dotColor: 'bg-teal-500',
      barInactiveClass: 'bg-teal-200 group-hover:bg-teal-400',
      trendBuckets: buildTrendBuckets(
        mode,
        year,
        month,
        quarter,
        semester,
        availableYears,
        (pred) =>
          state.kunjunganRumahReports.filter((v) =>
            pred(parseYearMonth(v.tanggalKunjungan || v.bulanKey))
          ).length
      ),
      photos: kunjunganPhotos,
    },
    {
      id: 'pendataan_phs',
      label: 'Pendataan PHS',
      category: 'phs',
      count: filteredPhs.length,
      unit: 'KK',
      detailText:
        filteredPhs.length > 0
          ? `${phsSummary.berPhsCount}/${phsSummary.wajibDinilaiCount} ART Ber-PHS (${phsSummary.persenBerPhs}%)`
          : 'Belum ada KK terdata',
      colorClass: 'bg-emerald-600',
      dotColor: 'bg-emerald-600',
      barInactiveClass: 'bg-emerald-200 group-hover:bg-emerald-400',
      trendBuckets: buildTrendBuckets(
        mode,
        year,
        month,
        quarter,
        semester,
        availableYears,
        (pred) =>
          state.phsRecords.filter((p) =>
            pred(parseYearMonth(p.tanggalPendataan || p.bulanKey))
          ).length
      ),
      photos: phsPhotos,
    },
  ];

  let totalPesertaPromkes = 0;

  const palette = [
    { bar: 'bg-cyan-600', soft: 'bg-cyan-200 group-hover:bg-cyan-400' },
    { bar: 'bg-sky-600', soft: 'bg-sky-200 group-hover:bg-sky-400' },
    { bar: 'bg-teal-700', soft: 'bg-teal-200 group-hover:bg-teal-500' },
    { bar: 'bg-emerald-700', soft: 'bg-emerald-200 group-hover:bg-emerald-500' },
    { bar: 'bg-slate-600', soft: 'bg-slate-300 group-hover:bg-slate-400' },
  ];

  const activeFeatures = [...state.customFeatures]
    .filter((f) => f.aktif)
    .sort((a, b) => a.urutan - b.urutan);

  activeFeatures.forEach((feat, idx) => {
    const matched = feat.records.filter((rec) =>
      inPeriod(getFeatureRecordDate(feat, rec.values, rec.createdAt))
    );
    const peserta = matched.reduce(
      (sum, rec) => sum + getFeatureParticipantCount(feat, rec.values),
      0
    );
    totalPesertaPromkes += peserta;
    const tone = palette[idx % palette.length];

    const featurePhotos: ActivityPhotoItem[] = matched
      .filter((rec) => Boolean(rec.fotoDataUrl))
      .map((rec) => {
        const pos = rec.posyanduId ? posyanduMap.get(rec.posyanduId) : undefined;
        const count = getFeatureParticipantCount(feat, rec.values);
        const date = getFeatureRecordDate(feat, rec.values, rec.createdAt);
        return {
          id: rec.id,
          activityId: feat.id,
          activityLabel: feat.namaMenu,
          title: getFeatureRecordTitle(feat, rec.values),
          subtitle: pos
            ? `${pos.nama} (${pos.desa})${count > 0 ? ` · ${count} peserta` : ''}`
            : count > 0
              ? `${count} peserta / responden`
              : state.puskesmasSettings.puskesmas,
          date,
          fotoDataUrl: rec.fotoDataUrl!,
          fotoLabel: rec.fotoLabel ?? 'dokumentasi.jpg',
        };
      });

    activities.push({
      id: feat.id,
      label: feat.namaMenu,
      category: 'promkes',
      count: matched.length,
      unit: 'kegiatan',
      detailText:
        matched.length > 0
          ? peserta > 0
            ? `${peserta.toLocaleString('id-ID')} peserta / responden`
            : `${matched.length} catatan tersimpan`
          : 'Belum ada catatan pada periode ini',
      colorClass: tone.bar,
      dotColor: tone.bar,
      barInactiveClass: tone.soft,
      trendBuckets: buildTrendBuckets(
        mode,
        year,
        month,
        quarter,
        semester,
        availableYears,
        (pred) =>
          feat.records.filter((rec) =>
            pred(parseYearMonth(getFeatureRecordDate(feat, rec.values, rec.createdAt)))
          ).length
      ),
      photos: featurePhotos,
    });
  });

  const totalKegiatan = activities.reduce((sum, item) => sum + item.count, 0);
  const totalDokumentasiFoto = activities.reduce(
    (sum, item) => sum + item.photos.length,
    0
  );

  // Aggregate trend buckets for backward compatibility
  const combinedTrendBuckets = buildTrendBuckets(
    mode,
    year,
    month,
    quarter,
    semester,
    availableYears,
    (pred) => {
      let total = 0;
      total += state.hariBukaReports.filter((r) =>
        pred(parseYearMonth(r.tanggalKegiatan || r.bulanKey))
      ).length;
      total += state.kunjunganRumahReports.filter((v) =>
        pred(parseYearMonth(v.tanggalKunjungan || v.bulanKey))
      ).length;
      total += state.phsRecords.filter((p) =>
        pred(parseYearMonth(p.tanggalPendataan || p.bulanKey))
      ).length;
      for (const f of activeFeatures) {
        total += f.records.filter((rec) =>
          pred(parseYearMonth(getFeatureRecordDate(f, rec.values, rec.createdAt)))
        ).length;
      }
      return total;
    }
  );

  return {
    mode,
    year,
    month,
    quarter,
    semester,
    periodLabel: getPeriodLabel(mode, year, month, quarter, semester),
    totalKegiatan,
    totalDokumentasiFoto,
    posyanduLaporCount: posyanduLaporSet.size,
    totalPosyandu: state.posyandus.length,
    rataRataCakupanIlp,
    totalRumahDikunjungi,
    totalKkPhs: filteredPhs.length,
    persenBerPhs: phsSummary.persenBerPhs,
    totalPesertaPromkes,
    activities,
    trendBuckets: combinedTrendBuckets,
    availableYears,
  };
}

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Building2,
  CalendarRange,
  Camera,
  HeartPulse,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import type { AppState } from '../types/posyandu';
import type {
  ActivityMetricItem,
  ActivityPhotoItem,
  PeriodMode,
  TrendBucket,
} from '../utils/achievementStats';
import {
  BULAN_NAMES_ID,
  computeAchievementSummary,
  getDefaultSelectionFromActiveBulan,
} from '../utils/achievementStats';

interface PublicAchievementChartProps {
  appState: AppState;
}

const MODE_OPTIONS: { key: PeriodMode; label: string }[] = [
  { key: 'bulan', label: 'Bulanan' },
  { key: 'triwulan', label: 'Triwulan' },
  { key: 'semester', label: 'Semester' },
  { key: 'tahun', label: 'Tahunan' },
];

interface ActivityChartCardProps {
  item: ActivityMetricItem;
  mode: PeriodMode;
  year: number;
  month: number;
  onSelectBucket: (bucket: TrendBucket) => void;
  onOpenPhoto: (photo: ActivityPhotoItem) => void;
}

function ActivityChartCard({
  item,
  mode,
  year,
  month,
  onSelectBucket,
  onOpenPhoto,
}: ActivityChartCardProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || mode !== 'bulan') return;
    const scrollToActive = () => {
      const activeBtn = el.querySelector<HTMLButtonElement>(
        'button[aria-pressed="true"]'
      );
      if (activeBtn && el.scrollWidth > el.clientWidth) {
        const containerRect = el.getBoundingClientRect();
        const btnRect = activeBtn.getBoundingClientRect();
        const delta =
          btnRect.left -
          containerRect.left -
          el.clientWidth / 2 +
          btnRect.width / 2;
        el.scrollLeft = Math.max(
          0,
          Math.min(el.scrollWidth - el.clientWidth, el.scrollLeft + delta)
        );
      }
    };
    scrollToActive();
    window.addEventListener('resize', scrollToActive);
    return () => window.removeEventListener('resize', scrollToActive);
  }, [mode, month, year]);

  const maxBucket = Math.max(1, ...item.trendBuckets.map((b) => b.totalCount));
  const extraPhotosCount = Math.max(0, item.photos.length - 3);
  const previewPhotos = item.photos.slice(0, 3);

  const gridColsClass =
    mode === 'bulan'
      ? 'grid-cols-12'
      : mode === 'triwulan'
        ? 'grid-cols-4'
        : mode === 'semester'
          ? 'grid-cols-2'
          : item.trendBuckets.length === 2
            ? 'grid-cols-2'
            : item.trendBuckets.length === 3
              ? 'grid-cols-3'
              : 'grid-cols-4';

  return (
    <article
      aria-label={`Grafik ${item.label}`}
      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/40 p-4"
    >
      {/* Card Header */}
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.dotColor}`}
                aria-hidden="true"
              />
              <h3 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                {item.label}
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              {item.detailText}
            </p>
          </div>
          <div className="shrink-0 text-right tabular-nums">
            <span className="text-xl font-bold text-slate-900">{item.count}</span>
            <span className="ml-1 text-xs font-medium text-slate-500">
              {item.unit}
            </span>
          </div>
        </div>

        {/* Individual Activity Column Chart */}
        <div ref={scrollRef} className="mt-3.5 overflow-x-auto pb-1">
          <div
            className={`px-1 ${mode === 'bulan' ? 'min-w-[380px] sm:min-w-0' : ''}`}
          >
            <div
              role="group"
              aria-label={`Tren ${item.label}`}
              className={`grid h-32 items-end gap-1 border-b border-slate-200 pb-1.5 sm:gap-1.5 ${gridColsClass}`}
            >
              {item.trendBuckets.map((bucket) => {
                const heightPct =
                  bucket.totalCount > 0
                    ? Math.max(
                        12,
                        Math.round((bucket.totalCount / maxBucket) * 100)
                      )
                    : 5;
                return (
                  <button
                    key={`${item.id}-${bucket.id}`}
                    type="button"
                    aria-label={`${item.label} ${bucket.fullLabel}: ${bucket.totalCount} ${item.unit}`}
                    aria-pressed={bucket.isSelected}
                    onClick={() => onSelectBucket(bucket)}
                    title={`${item.label} · ${bucket.fullLabel}: ${bucket.totalCount} ${item.unit}`}
                    className="group flex h-full flex-col items-center justify-end gap-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 rounded-md"
                  >
                    <span
                      className={`text-[10px] font-bold tabular-nums sm:text-[11px] ${
                        bucket.isSelected
                          ? 'text-slate-900'
                          : bucket.totalCount > 0
                            ? 'text-slate-600'
                            : 'text-slate-300'
                      }`}
                    >
                      {bucket.totalCount}
                    </span>
                    <div className="flex w-full flex-1 items-end justify-center">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full max-w-[34px] rounded-t-md transition-all duration-300 ${
                          bucket.isSelected
                            ? `${item.colorClass} ring-2 ring-slate-900/15 ring-offset-1`
                            : bucket.totalCount > 0
                              ? item.barInactiveClass
                              : 'bg-slate-200/80 group-hover:bg-slate-300'
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <div
              className={`mt-1.5 grid gap-1 text-center sm:gap-1.5 ${gridColsClass}`}
            >
              {item.trendBuckets.map((bucket) => (
                <span
                  key={`lbl-${item.id}-${bucket.id}`}
                  className={`text-[10px] whitespace-nowrap tabular-nums sm:text-[11px] ${
                    bucket.isSelected
                      ? 'font-bold text-slate-900'
                      : 'font-medium text-slate-500'
                  }`}
                >
                  {bucket.shortLabel}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Matched Documentation Photos Strip */}
      <div className="mt-3 border-t border-slate-200/80 pt-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Camera className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            Dokumentasi ({item.photos.length})
          </span>
          {item.photos.length > 0 && (
            <span className="text-[11px] text-slate-500">Klik foto untuk perbesar</span>
          )}
        </div>

        {item.photos.length === 0 ? (
          <div className="mt-2 flex min-h-[56px] items-center gap-2 rounded-xl border border-dashed border-slate-200 bg-white px-3 py-2 text-xs text-slate-400">
            <ImageIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Belum ada dokumentasi foto pada periode ini.</span>
          </div>
        ) : (
          <div className="mt-2 flex items-center gap-2 overflow-x-auto pb-0.5">
            {previewPhotos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => onOpenPhoto(photo)}
                aria-label={`Lihat dokumentasi ${item.label}: ${photo.title}`}
                className="group relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <img
                  src={photo.fotoDataUrl}
                  alt={`${photo.activityLabel} — ${photo.title}`}
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                />
              </button>
            ))}
            {extraPhotosCount > 0 && (
              <button
                type="button"
                onClick={() => onOpenPhoto(item.photos[3])}
                className="flex h-16 w-14 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 tabular-nums"
              >
                +{extraPhotosCount}
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export function PublicAchievementChart({
  appState,
}: PublicAchievementChartProps) {
  const defaults = useMemo(
    () =>
      getDefaultSelectionFromActiveBulan(
        appState.puskesmasSettings.activeBulanKey
      ),
    [appState.puskesmasSettings.activeBulanKey]
  );

  const cfg = appState.loginPageConfig;
  const [mode, setMode] = useState<PeriodMode>(cfg.defaultPeriodeGrafik);
  const [year, setYear] = useState<number>(defaults.year);
  const [month, setMonth] = useState<number>(defaults.month);
  const [quarter, setQuarter] = useState<1 | 2 | 3 | 4>(defaults.quarter);
  const [semester, setSemester] = useState<1 | 2>(defaults.semester);
  const [galleryFilter, setGalleryFilter] = useState<string>('semua');
  const [activePhoto, setActivePhoto] = useState<ActivityPhotoItem | null>(null);

  useEffect(() => {
    setMode(cfg.defaultPeriodeGrafik);
  }, [cfg.defaultPeriodeGrafik]);

  useEffect(() => {
    if (!activePhoto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActivePhoto(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePhoto]);

  const summary = useMemo(
    () =>
      computeAchievementSummary(appState, {
        mode,
        year,
        month,
        quarter,
        semester,
      }),
    [appState, mode, year, month, quarter, semester]
  );

  const visibleActivities = useMemo(
    () =>
      summary.activities.filter(
        (item) => !cfg.hiddenActivityIds.includes(item.id)
      ),
    [summary.activities, cfg.hiddenActivityIds]
  );

  useEffect(() => {
    if (
      galleryFilter !== 'semua' &&
      !visibleActivities.some((item) => item.id === galleryFilter)
    ) {
      setGalleryFilter('semua');
    }
  }, [galleryFilter, visibleActivities]);

  const visibleTotalKegiatan = useMemo(
    () => visibleActivities.reduce((sum, item) => sum + item.count, 0),
    [visibleActivities]
  );

  const allPhotos = useMemo(
    () => visibleActivities.flatMap((a) => a.photos),
    [visibleActivities]
  );

  const filteredGalleryPhotos = useMemo(
    () =>
      galleryFilter === 'semua'
        ? allPhotos
        : allPhotos.filter((p) => p.activityId === galleryFilter),
    [allPhotos, galleryFilter]
  );

  const handleSelectBucket = (bucket: TrendBucket) => {
    setYear(bucket.year);
    if (bucket.monthIndex) setMonth(bucket.monthIndex);
    if (bucket.quarter) setQuarter(bucket.quarter);
    if (bucket.semester) setSemester(bucket.semester);
  };

  const trendSubtitle =
    mode === 'bulan'
      ? `Grafik per kegiatan menampilkan tren 12 bulan (${year}).`
      : mode === 'triwulan'
        ? `Grafik per kegiatan menampilkan perbandingan TW 1–TW 4 (${year}).`
        : mode === 'semester'
          ? `Grafik per kegiatan menampilkan perbandingan Semester 1 & 2 (${year}).`
          : 'Grafik per kegiatan menampilkan perbandingan tahunan.';

  return (
    <section
      aria-label="Grafik Capaian Semua Kegiatan"
      className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6"
    >
      {/* Header + Period Controls */}
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700">
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
            <span>{cfg.labelBagianGrafik}</span>
          </div>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl text-balance">
            Capaian {summary.periodLabel}
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            {appState.puskesmasSettings.puskesmas} (Reg.{' '}
            {appState.puskesmasSettings.noRegistrasi}) · {trendSubtitle}
          </p>
        </div>

        <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center lg:flex-col lg:items-end">
          {/* Segmented Period Switcher */}
          <div
            role="tablist"
            aria-label="Pilih periode grafik"
            className="grid grid-cols-4 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1"
          >
            {MODE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={mode === opt.key}
                onClick={() => setMode(opt.key)}
                className={`min-h-[38px] rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap sm:px-3 sm:text-sm ${
                  mode === opt.key
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-700 hover:bg-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Period Value Selectors */}
          <div className="flex items-center gap-2">
            {mode === 'bulan' && (
              <select
                aria-label="Pilih bulan"
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="min-h-[42px] flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none sm:flex-none"
              >
                {BULAN_NAMES_ID.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>
            )}

            {mode === 'triwulan' && (
              <select
                aria-label="Pilih triwulan"
                value={quarter}
                onChange={(e) =>
                  setQuarter(Number(e.target.value) as 1 | 2 | 3 | 4)
                }
                className="min-h-[42px] flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none sm:flex-none"
              >
                <option value={1}>TW 1 (Jan–Mar)</option>
                <option value={2}>TW 2 (Apr–Jun)</option>
                <option value={3}>TW 3 (Jul–Sep)</option>
                <option value={4}>TW 4 (Okt–Des)</option>
              </select>
            )}

            {mode === 'semester' && (
              <select
                aria-label="Pilih semester"
                value={semester}
                onChange={(e) =>
                  setSemester(Number(e.target.value) as 1 | 2)
                }
                className="min-h-[42px] flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none sm:flex-none"
              >
                <option value={1}>Semester 1 (Jan–Jun)</option>
                <option value={2}>Semester 2 (Jul–Des)</option>
              </select>
            )}

            <select
              aria-label="Pilih tahun"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none"
            >
              {Array.from(new Set([...summary.availableYears, year - 1, year]))
                .sort((a, b) => b - a)
                .map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
            </select>
          </div>
        </div>
      </div>

      {/* Compact KPI Strip */}
      {cfg.tampilkanKpiPublik && (
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>Total Kegiatan</span>
              <CalendarRange className="h-4 w-4 text-teal-700" aria-hidden="true" />
            </div>
            <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
              {visibleTotalKegiatan}
            </p>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {visibleActivities.length} jenis program ditampilkan
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>Posyandu Lapor</span>
              <Building2 className="h-4 w-4 text-teal-700" aria-hidden="true" />
            </div>
            <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
              {summary.posyanduLaporCount}
              <span className="text-sm font-medium text-slate-500">
                /{summary.totalPosyandu}
              </span>
            </p>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              Cakupan ILP {summary.rataRataCakupanIlp}%
            </p>
          </div>

          <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-teal-800">
              <span>Individu Ber-PHS</span>
              <HeartPulse className="h-4 w-4 text-teal-700" aria-hidden="true" />
            </div>
            <p className="mt-1.5 text-2xl font-bold text-teal-800 tabular-nums">
              {summary.persenBerPhs}%
            </p>
            <p className="mt-0.5 text-xs text-teal-700 tabular-nums">
              {summary.totalKkPhs} KK terdata
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>Dokumentasi Foto</span>
              <Camera className="h-4 w-4 text-teal-700" aria-hidden="true" />
            </div>
            <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
              {allPhotos.length}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              {summary.totalPesertaPromkes.toLocaleString('id-ID')} peserta promkes
            </p>
          </div>
        </div>
      )}

      {/* Per-Activity Individual Charts Grid */}
      {visibleActivities.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center text-sm text-slate-500">
          Seluruh kegiatan sedang disembunyikan dari halaman awal oleh Admin.
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {visibleActivities.map((item) => (
            <ActivityChartCard
              key={item.id}
              item={item}
              mode={mode}
              year={year}
              month={month}
              onSelectBucket={handleSelectBucket}
              onOpenPhoto={setActivePhoto}
            />
          ))}
        </div>
      )}

      {/* Filterable Documentation Gallery Grouped by Activity */}
      {cfg.tampilkanGaleriDokumentasi && visibleActivities.length > 0 && (
        <div className="mt-6 border-t border-slate-100 pt-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Galeri Dokumentasi Kegiatan ({summary.periodLabel})
              </h3>
              <p className="text-xs text-slate-500">
                Menampilkan foto yang diunggah kader &amp; admin sesuai jenis kegiatannya.
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-600 tabular-nums">
              {filteredGalleryPhotos.length} foto ditampilkan
            </span>
          </div>

          <div
            role="group"
            aria-label="Filter galeri berdasarkan kegiatan"
            className="mt-3 flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible"
          >
            <button
              type="button"
              aria-pressed={galleryFilter === 'semua'}
              onClick={() => setGalleryFilter('semua')}
              className={`min-h-[38px] shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                galleryFilter === 'semua'
                  ? 'border-teal-600 bg-teal-600 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              Semua ({allPhotos.length})
            </button>
            {visibleActivities.map((item) => (
              <button
                key={`gf-${item.id}`}
                type="button"
                aria-pressed={galleryFilter === item.id}
                onClick={() => setGalleryFilter(item.id)}
                className={`min-h-[38px] shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  galleryFilter === item.id
                    ? 'border-teal-600 bg-teal-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {item.label} ({item.photos.length})
              </button>
            ))}
          </div>

          {filteredGalleryPhotos.length === 0 ? (
            <div className="mt-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center text-sm text-slate-500">
              Belum ada foto dokumentasi untuk filter kegiatan &amp; periode ini.
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {filteredGalleryPhotos.map((photo) => (
                <button
                  key={`gal-${photo.activityId}-${photo.id}`}
                  type="button"
                  onClick={() => setActivePhoto(photo)}
                  className="group overflow-hidden rounded-2xl border border-slate-200 bg-white text-left transition-colors hover:border-teal-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                >
                  <div className="h-36 w-full overflow-hidden bg-slate-100">
                    <img
                      src={photo.fotoDataUrl}
                      alt={`${photo.activityLabel} — ${photo.title}`}
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-3">
                    <p className="truncate text-[11px] font-bold text-teal-700">
                      {photo.activityLabel}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-bold text-slate-900">
                      {photo.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-500 tabular-nums">
                      {photo.date} · {photo.subtitle}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Lightbox Modal */}
      {activePhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="photo-lightbox-title"
          onClick={() => setActivePhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
              <div className="min-w-0">
                <p className="text-xs font-bold text-teal-700">
                  {activePhoto.activityLabel}
                </p>
                <h4
                  id="photo-lightbox-title"
                  className="truncate text-base font-bold text-slate-900 sm:text-lg"
                >
                  {activePhoto.title}
                </h4>
              </div>
              <button
                type="button"
                aria-label="Tutup pratinjau foto"
                onClick={() => setActivePhoto(null)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="bg-slate-900">
              <img
                src={activePhoto.fotoDataUrl}
                alt={`${activePhoto.activityLabel} — ${activePhoto.title}`}
                className="max-h-[65vh] w-full object-contain"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-3 text-xs text-slate-600 sm:px-5">
              <span className="tabular-nums">
                <strong>{activePhoto.date}</strong> · {activePhoto.subtitle}
              </span>
              <span className="truncate text-slate-500 max-w-[240px]">
                {activePhoto.fotoLabel}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

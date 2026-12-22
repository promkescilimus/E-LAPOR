import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Minus,
  Plus,
  Save,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  ClusterKey,
  ClusterMetrics,
  HariBukaDraft,
  HariBukaReport,
  PmtStatus,
  Posyandu,
} from '../types/posyandu';
import {
  CLUSTER_KEYS,
  CLUSTER_META,
  CURRENT_MONTH_KEY,
  PMT_OPTIONS,
  SUMBER_DANA_OPTIONS,
  TOPIK_PENYULUHAN_OPTIONS,
  calculateCoveragePercent,
  getInitialSasaranForPosyandu,
  validateAllClusters,
  validateClusterEntry,
} from '../utils/posyanduLogic';
import { compressImageFile } from '../utils/storage';

interface HariBukaWizardProps {
  posyandu: Posyandu;
  existingReport?: HariBukaReport;
  savedDraft?: HariBukaDraft;
  allReports: HariBukaReport[];
  topikOptions?: string[];
  sumberDanaOptions?: string[];
  onSaveDraft: (draft: HariBukaDraft) => void;
  onAutoSaveDraft?: (draft: HariBukaDraft) => void;
  autoSaveState?: 'idle' | 'saving' | 'saved' | 'error';
  onSubmitReport: (report: HariBukaReport) => void;
  onCancel: () => void;
}

export function HariBukaWizard({
  posyandu,
  existingReport,
  savedDraft,
  allReports,
  topikOptions = TOPIK_PENYULUHAN_OPTIONS,
  sumberDanaOptions = SUMBER_DANA_OPTIONS,
  onSaveDraft,
  onAutoSaveDraft,
  autoSaveState = 'idle',
  onSubmitReport,
  onCancel,
}: HariBukaWizardProps) {
  const defaultClusters = getInitialSasaranForPosyandu(posyandu, allReports);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(savedDraft?.step ?? 1);
  const [tanggalKegiatan, setTanggalKegiatan] = useState<string>(
    savedDraft?.tanggalKegiatan ??
      existingReport?.tanggalKegiatan ??
      '2026-12-16'
  );
  const [melayaniSemuaUsia, setMelayaniSemuaUsia] = useState<boolean | null>(
    savedDraft?.melayaniSemuaUsia ??
      (existingReport ? existingReport.melayaniSemuaUsia : null)
  );
  const [kaderHadir, setKaderHadir] = useState<number>(
    savedDraft?.kaderHadir ??
      existingReport?.kaderHadir ??
      posyandu.jumlahKaderTerdaftar
  );
  const [clusters, setClusters] = useState<Record<ClusterKey, ClusterMetrics>>(
    savedDraft?.clusters ?? existingReport?.clusters ?? defaultClusters
  );
  const [topikPenyuluhan, setTopikPenyuluhan] = useState<string[]>(
    savedDraft?.topikPenyuluhan ?? existingReport?.topikPenyuluhan ?? []
  );
  const [statusPmt, setStatusPmt] = useState<PmtStatus | null>(
    savedDraft?.statusPmt ?? existingReport?.statusPmt ?? null
  );
  const [sumberDana, setSumberDana] = useState<string[]>(
    savedDraft?.sumberDana ?? existingReport?.sumberDana ?? []
  );
  const [catatanKendala, setCatatanKendala] = useState<string>(
    savedDraft?.catatanKendala ?? existingReport?.catatanKendala ?? ''
  );
  const [fotoDataUrl, setFotoDataUrl] = useState<string | undefined>(
    savedDraft?.fotoDataUrl ?? existingReport?.fotoDataUrl
  );
  const [fotoLabel, setFotoLabel] = useState<string | undefined>(
    savedDraft?.fotoLabel ?? existingReport?.fotoLabel
  );
  const [compressInfo, setCompressInfo] = useState<string>('');
  const [stepError, setStepError] = useState<string>('');

  const initialSnapshotRef = useRef<string | null>(null);
  const lastAutoSavedRef = useRef<string | null>(null);
  const autoSaveFnRef = useRef(onAutoSaveDraft);
  autoSaveFnRef.current = onAutoSaveDraft;

  const currentComparablePayload = JSON.stringify({
    posyanduId: posyandu.id,
    step,
    tanggalKegiatan,
    melayaniSemuaUsia,
    kaderHadir,
    clusters,
    topikPenyuluhan,
    statusPmt,
    sumberDana,
    catatanKendala,
    fotoDataUrl: fotoDataUrl ?? '',
    fotoLabel: fotoLabel ?? '',
    editingReportId: existingReport?.id ?? '',
  });

  if (initialSnapshotRef.current === null) {
    initialSnapshotRef.current = currentComparablePayload;
    lastAutoSavedRef.current = currentComparablePayload;
  }

  useEffect(() => {
    if (!autoSaveFnRef.current) return;
    if (currentComparablePayload === lastAutoSavedRef.current) return;

    const timer = window.setTimeout(() => {
      if (!autoSaveFnRef.current) return;
      if (currentComparablePayload === lastAutoSavedRef.current) return;
      lastAutoSavedRef.current = currentComparablePayload;
      autoSaveFnRef.current({
        posyanduId: posyandu.id,
        step,
        tanggalKegiatan,
        melayaniSemuaUsia,
        kaderHadir,
        clusters,
        topikPenyuluhan,
        statusPmt,
        sumberDana,
        catatanKendala,
        fotoDataUrl,
        fotoLabel,
        editingReportId: existingReport?.id,
        savedAt: new Date().toISOString(),
      });
    }, 1800);

    return () => window.clearTimeout(timer);
  }, [
    currentComparablePayload,
    posyandu.id,
    step,
    tanggalKegiatan,
    melayaniSemuaUsia,
    kaderHadir,
    clusters,
    topikPenyuluhan,
    statusPmt,
    sumberDana,
    catatanKendala,
    fotoDataUrl,
    fotoLabel,
    existingReport?.id,
  ]);

  const allClustersValid = validateAllClusters(clusters);

  const handleClusterFieldChange = (
    key: ClusterKey,
    field: keyof ClusterMetrics,
    rawValue: string
  ) => {
    const cleaned = rawValue.replace(/[^0-9]/g, '');
    const numeric = cleaned === '' ? 0 : parseInt(cleaned, 10);
    setClusters((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: Number.isNaN(numeric) ? 0 : numeric,
      },
    }));
  };

  const toggleTopik = (item: string) => {
    setStepError('');
    setTopikPenyuluhan((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const toggleSumberDana = (item: string) => {
    setStepError('');
    setSumberDana((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handlePhotoUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setFotoDataUrl(compressed.dataUrl);
      setFotoLabel(file.name);
      setCompressInfo(
        `Foto dikompresi otomatis (${compressed.originalKb} KB → ${compressed.compressedKb} KB) agar hemat kuota.`
      );
    } catch {
      setStepError('Gagal memproses foto. Silakan pilih file gambar lain.');
    }
  };

  const handleUseDemoPhoto = () => {
    setFotoDataUrl('/src/assets/images/posyandu_kegiatan_melati2_1797429352238.jpg');
    setFotoLabel('foto_hari_buka_kompres.jpg');
    setCompressInfo('Foto dikompresi otomatis agar hemat kuota (82 KB).');
  };

  const canAdvanceFromStep1 =
    Boolean(tanggalKegiatan) &&
    melayaniSemuaUsia !== null &&
    kaderHadir >= 1;

  const canAdvanceFromStep3 =
    topikPenyuluhan.length > 0 && statusPmt !== null && sumberDana.length > 0;

  const handleNextStep = () => {
    setStepError('');
    if (step === 1) {
      if (!canAdvanceFromStep1) {
        setStepError(
          'Pilih apakah melayani semua usia dan pastikan minimal 1 kader hadir.'
        );
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!allClustersValid) {
        setStepError(
          'Periksa kartu yang bertanda merah sebelum melanjutkan ke langkah berikutnya.'
        );
        return;
      }
      setStep(3);
      return;
    }
    if (step === 3) {
      if (!canAdvanceFromStep3) {
        setStepError(
          'Pilih minimal 1 topik penyuluhan, status PMT, dan minimal 1 sumber dana.'
        );
        return;
      }
      setStep(4);
    }
  };

  const handleSaveDraftClick = () => {
    onSaveDraft({
      posyanduId: posyandu.id,
      step,
      tanggalKegiatan,
      melayaniSemuaUsia,
      kaderHadir,
      clusters,
      topikPenyuluhan,
      statusPmt,
      sumberDana,
      catatanKendala,
      fotoDataUrl,
      fotoLabel,
      editingReportId: existingReport?.id,
      savedAt: new Date().toISOString(),
    });
  };

  const handleSubmitFinal = () => {
    if (!canAdvanceFromStep1 || !allClustersValid || !canAdvanceFromStep3) {
      setStepError('Pastikan seluruh data langkah 1–3 sudah terisi dengan benar.');
      return;
    }
    const now = new Date().toISOString();
    const derivedBulanKey = tanggalKegiatan.slice(0, 7) || CURRENT_MONTH_KEY;
    const report: HariBukaReport = {
      id: existingReport?.id ?? `rep-${posyandu.id}-${Date.now()}`,
      posyanduId: posyandu.id,
      bulanKey: existingReport?.bulanKey ?? derivedBulanKey,
      tanggalKegiatan,
      melayaniSemuaUsia: Boolean(melayaniSemuaUsia),
      kaderHadir,
      clusters,
      topikPenyuluhan,
      statusPmt: statusPmt ?? 'tidak_ada',
      sumberDana,
      catatanKendala: catatanKendala.trim(),
      fotoDataUrl,
      fotoLabel,
      status: 'Menunggu Verifikasi',
      catatanAdmin: existingReport?.catatanAdmin ?? '',
      createdAt: existingReport?.createdAt ?? now,
      updatedAt: now,
    };
    onSubmitReport(report);
  };

  const stepTitles: Record<1 | 2 | 3 | 4, string> = {
    1: 'Waktu & Kesiapan Layanan',
    2: 'Data Kehadiran Warga',
    3: 'Penyuluhan, PMT & Sumber Dana',
    4: 'Foto Bukti & Kirim Laporan',
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Top Back & Progress Header */}
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 py-2 text-base font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            Kembali ke Beranda
          </button>
          <span className="text-sm font-bold text-teal-800 tabular-nums">
            Langkah {step} dari 4
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-sm font-medium text-slate-500">
              {posyandu.nama} · {posyandu.desa}
            </p>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {stepTitles[step]}
            </h1>
          </div>
          {autoSaveState !== 'idle' && (
            <span
              className={`text-xs font-semibold ${
                autoSaveState === 'saved'
                  ? 'text-emerald-700'
                  : autoSaveState === 'error'
                    ? 'text-rose-700'
                    : 'text-teal-700'
              }`}
            >
              {autoSaveState === 'saving'
                ? 'Menyimpan draft otomatis...'
                : autoSaveState === 'saved'
                  ? 'Draft tersimpan otomatis'
                  : 'Tersimpan lokal (Firebase belum terhubung)'}
            </span>
          )}
        </div>

        {/* 4-Step Progress Bar */}
        <div
          className="mt-4 grid grid-cols-4 gap-2"
          role="progressbar"
          aria-valuenow={step}
          aria-valuemin={1}
          aria-valuemax={4}
          aria-label={`Progres pengisian laporan: Langkah ${step} dari 4`}
        >
          {[1, 2, 3, 4].map((num) => (
            <div
              key={num}
              className={`h-2.5 rounded-full transition-colors ${
                num <= step ? 'bg-teal-600' : 'bg-slate-200'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Step Content */}
      {step === 1 && (
        <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          {/* Date Picker */}
          <div>
            <label
              htmlFor="tanggal-kegiatan"
              className="block text-base font-bold text-slate-900"
            >
              Tanggal Pelaksanaan Posyandu
            </label>
            <p className="mt-0.5 text-sm text-slate-600">
              Pilih tanggal hari buka Posyandu berlangsung.
            </p>
            <input
              id="tanggal-kegiatan"
              type="date"
              value={tanggalKegiatan}
              onChange={(e) => setTanggalKegiatan(e.target.value)}
              className="mt-2.5 block min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base font-medium text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          {/* Card Selector: Melayani Semua Usia */}
          <div>
            <p className="text-base font-bold text-slate-900">
              Apakah hari ini melayani SEMUA USIA (Balita, Bumil, Remaja, Dewasa, Lansia)?
            </p>
            <p className="mt-0.5 text-sm text-slate-600">
              Sesuai standar Posyandu Integrasi Layanan Primer (ILP).
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                aria-pressed={melayaniSemuaUsia === true}
                onClick={() => {
                  setMelayaniSemuaUsia(true);
                  setStepError('');
                }}
                className={`flex min-h-[72px] items-center justify-center gap-2.5 rounded-2xl border-2 px-5 py-4 text-lg font-bold transition-colors ${
                  melayaniSemuaUsia === true
                    ? 'border-teal-600 bg-teal-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-teal-400 hover:bg-teal-50/50'
                }`}
              >
                <Check className="h-6 w-6 shrink-0" aria-hidden="true" />
                ✓ YA, SEMUA
              </button>

              <button
                type="button"
                aria-pressed={melayaniSemuaUsia === false}
                onClick={() => {
                  setMelayaniSemuaUsia(false);
                  setStepError('');
                }}
                className={`flex min-h-[72px] items-center justify-center gap-2.5 rounded-2xl border-2 px-5 py-4 text-lg font-bold transition-colors ${
                  melayaniSemuaUsia === false
                    ? 'border-amber-600 bg-amber-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-amber-400 hover:bg-amber-50/50'
                }`}
              >
                BELUM
              </button>
            </div>
          </div>

          {/* Large Counter: Kader Hadir */}
          <div>
            <p className="text-base font-bold text-slate-900">
              Berapa kader yang hadir bertugas?
            </p>
            <p className="mt-0.5 text-sm text-slate-600">
              Tekan tombol tambah atau kurang sesuai jumlah kader di lokasi.
            </p>
            <div className="mt-3 flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:max-w-sm">
              <button
                type="button"
                aria-label="Kurangi jumlah kader hadir"
                onClick={() => setKaderHadir((v) => Math.max(1, v - 1))}
                className="flex h-14 w-14 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 active:bg-slate-200"
              >
                <Minus className="h-6 w-6" aria-hidden="true" />
              </button>
              <div className="text-center">
                <span
                  data-testid="kader-hadir-value"
                  className="text-3xl font-bold text-slate-900 tabular-nums"
                >
                  {kaderHadir}
                </span>
                <span className="block text-sm text-slate-600">kader bertugas</span>
              </div>
              <button
                type="button"
                aria-label="Tambah jumlah kader hadir"
                onClick={() => setKaderHadir((v) => Math.min(30, v + 1))}
                className="flex h-14 w-14 items-center justify-center rounded-xl bg-teal-600 text-white hover:bg-teal-700 active:bg-teal-800"
              >
                <Plus className="h-6 w-6" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-base text-teal-950">
            {CLUSTER_KEYS.every((k) => clusters[k].sasaran === 0) ? (
              <>
                Silakan isi jumlah <strong>Sasaran</strong> sesuai data{' '}
                <strong>{posyandu.nama}</strong>. Angka ini akan otomatis tersimpan untuk pelaporan bulan berikutnya.
              </>
            ) : (
              <>
                Angka <strong>Sasaran</strong> sudah terisi otomatis dari data Posyandu, tetapi bisa diubah jika ada warga baru atau pindah.
              </>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {CLUSTER_KEYS.map((key) => {
              const meta = CLUSTER_META[key];
              const entry = clusters[key];
              const validation = validateClusterEntry(entry);
              const coverage = calculateCoveragePercent(
                entry.sasaran,
                entry.hadir
              );

              return (
                <section
                  key={key}
                  data-testid={`cluster-card-${key}`}
                  className={`rounded-2xl border-2 p-4 sm:p-5 transition-colors ${
                    validation.valid
                      ? `${meta.cardBg} ${meta.cardBorder}`
                      : 'border-rose-500 bg-rose-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                      <span aria-hidden="true" className="text-2xl">
                        {meta.emoji}
                      </span>
                      <span>{meta.label}</span>
                    </h2>
                  </div>

                  {/* 3 Side-by-Side Numeric Inputs */}
                  <div className="mt-4 grid grid-cols-3 gap-2.5">
                    <div>
                      <label
                        htmlFor={`${key}-sasaran`}
                        className="block text-sm font-semibold text-slate-700"
                      >
                        Sasaran
                      </label>
                      <input
                        id={`${key}-sasaran`}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={entry.sasaran}
                        onChange={(e) =>
                          handleClusterFieldChange(key, 'sasaran', e.target.value)
                        }
                        className="mt-1.5 block min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-center text-lg font-bold text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`${key}-hadir`}
                        className="block text-sm font-semibold text-slate-700"
                      >
                        Hadir
                      </label>
                      <input
                        id={`${key}-hadir`}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={entry.hadir}
                        onChange={(e) =>
                          handleClusterFieldChange(key, 'hadir', e.target.value)
                        }
                        className={`mt-1.5 block min-h-[48px] w-full rounded-xl border bg-white px-3 py-2 text-center text-lg font-bold text-slate-900 tabular-nums focus:outline-none focus:ring-2 ${
                          validation.valid
                            ? 'border-slate-300 focus:border-teal-600 focus:ring-teal-600/20'
                            : 'border-rose-500 text-rose-800 focus:border-rose-600 focus:ring-rose-600/20'
                        }`}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`${key}-dirujuk`}
                        className="block text-sm font-semibold text-slate-700"
                      >
                        Dirujuk
                      </label>
                      <input
                        id={`${key}-dirujuk`}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={entry.dirujuk}
                        onChange={(e) =>
                          handleClusterFieldChange(key, 'dirujuk', e.target.value)
                        }
                        className="mt-1.5 block min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-center text-lg font-bold text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                      />
                    </div>
                  </div>

                  {/* Coverage Footer or Friendly Validation Error */}
                  <div className="mt-3.5 border-t border-slate-200/70 pt-3">
                    {validation.valid ? (
                      <div className="flex items-center justify-between text-sm font-semibold text-slate-700">
                        <span>Cakupan kehadiran</span>
                        <span className="text-base font-bold text-teal-800 tabular-nums">
                          {coverage}%
                        </span>
                      </div>
                    ) : (
                      <div
                        role="alert"
                        className="flex items-start gap-2 text-sm font-bold text-rose-700"
                      >
                        <AlertTriangle
                          className="mt-0.5 h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{validation.error}</span>
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          {/* Topik Penyuluhan (Multi-select) */}
          <div>
            <p className="text-base font-bold text-slate-900">
              Topik penyuluhan hari ini (boleh pilih lebih dari satu)
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {topikOptions.map((topic) => {
                const selected = topikPenyuluhan.includes(topic);
                return (
                  <button
                    key={topic}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleTopik(topic)}
                    className={`flex min-h-[56px] items-center justify-between gap-3 rounded-xl border-2 px-4 py-3 text-left text-base font-semibold transition-colors ${
                      selected
                        ? 'border-teal-600 bg-teal-50 text-teal-900'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <span>{topic}</span>
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                        selected
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {selected && <Check className="h-4 w-4" aria-hidden="true" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Status PMT (Single-select) */}
          <div>
            <p className="text-base font-bold text-slate-900">
              Apakah ada PMT (Makanan Tambahan)?
            </p>
            <div className="mt-3 space-y-2.5">
              {PMT_OPTIONS.map((opt) => {
                const selected = statusPmt === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setStatusPmt(opt.value);
                      setStepError('');
                    }}
                    className={`flex w-full min-h-[64px] items-center justify-between gap-3 rounded-xl border-2 px-4 py-3 text-left transition-colors ${
                      selected
                        ? 'border-teal-600 bg-teal-50 text-teal-950'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <span className="block text-base font-bold">{opt.label}</span>
                      <span className="block text-sm text-slate-600">{opt.hint}</span>
                    </div>
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                        selected
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {selected && <Check className="h-4 w-4" aria-hidden="true" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sumber Dana (Multi-select) */}
          <div>
            <p className="text-base font-bold text-slate-900">
              Sumber dana kegiatan
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {sumberDanaOptions.map((dana) => {
                const selected = sumberDana.includes(dana);
                return (
                  <button
                    key={dana}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleSumberDana(dana)}
                    className={`flex min-h-[54px] items-center justify-between gap-2 rounded-xl border-2 px-4 py-3 text-left text-base font-semibold transition-colors ${
                      selected
                        ? 'border-teal-600 bg-teal-50 text-teal-900'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <span>{dana}</span>
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                        selected
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {selected && <Check className="h-4 w-4" aria-hidden="true" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          {/* Photo Upload Area */}
          <div>
            <p className="text-base font-bold text-slate-900">
              Foto Dokumentasi Kegiatan
            </p>
            <p className="mt-0.5 text-sm text-slate-600">
              Foto dikompresi otomatis agar hemat kuota internet.
            </p>

            {fotoDataUrl ? (
              <div className="mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                <img
                  src={fotoDataUrl}
                  alt="Pratinjau foto kegiatan Posyandu"
                  referrerPolicy="no-referrer"
                  className="h-60 w-full object-cover"
                />
                <div className="flex flex-wrap items-center justify-between gap-3 p-3.5">
                  <div className="text-sm text-slate-700">
                    <p className="font-semibold text-slate-900">
                      {fotoLabel ?? 'foto_kegiatan.jpg'}
                    </p>
                    <p className="text-teal-700">
                      {compressInfo || 'Foto dikompresi otomatis agar hemat kuota'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setFotoDataUrl(undefined);
                      setFotoLabel(undefined);
                      setCompressInfo('');
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Hapus Foto
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <label
                    htmlFor="upload-foto-haribuka-file"
                    className="flex min-h-[120px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-teal-400 bg-teal-50/50 p-5 text-center transition-colors hover:bg-teal-50"
                  >
                    <Upload className="h-8 w-8 text-teal-700" aria-hidden="true" />
                    <span className="text-base font-bold text-teal-900">
                      Pilih dari Galeri / File
                    </span>
                    <span className="text-xs text-slate-600">
                      Gunakan foto yang sudah tersimpan di HP/perangkat
                    </span>
                    <input
                      id="upload-foto-haribuka-file"
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="sr-only"
                    />
                  </label>

                  <label
                    htmlFor="upload-foto-haribuka-camera"
                    className="flex min-h-[120px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-white p-5 text-center transition-colors hover:border-teal-400 hover:bg-slate-50"
                  >
                    <Camera className="h-8 w-8 text-slate-700" aria-hidden="true" />
                    <span className="text-base font-bold text-slate-900">
                      Ambil Foto Kamera
                    </span>
                    <span className="text-xs text-slate-600">
                      Foto langsung kegiatan (otomatis dikompres)
                    </span>
                    <input
                      id="upload-foto-haribuka-camera"
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handlePhotoUpload}
                      className="sr-only"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  onClick={handleUseDemoPhoto}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Gunakan Contoh Foto Kegiatan (Simulasi)
                </button>
              </div>
            )}
          </div>

          {/* Optional Field Note */}
          <div>
            <label
              htmlFor="catatan-kendala"
              className="block text-base font-bold text-slate-900"
            >
              Catatan kendala lapangan (opsional)
            </label>
            <textarea
              id="catatan-kendala"
              rows={3}
              value={catatanKendala}
              onChange={(e) => setCatatanKendala(e.target.value)}
              placeholder="Contoh: Alat timbang bayi perlu kalibrasi, atau ada lansia yang belum bisa hadir..."
              className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>
        </div>
      )}

      {/* Error Message Banner */}
      {stepError && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-base font-semibold text-rose-800"
        >
          <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{stepError}</span>
        </div>
      )}

      {/* Step Navigation & Bottom Actions */}
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => {
              setStepError('');
              setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : 1));
            }}
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-base font-bold text-slate-800 hover:bg-slate-50"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            Sebelumnya
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSaveDraftClick}
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-base font-bold text-slate-700 hover:bg-slate-50"
          >
            <Save className="h-5 w-5" aria-hidden="true" />
            Simpan Sementara (Draft)
          </button>
        )}

        {step < 4 ? (
          <div className="flex flex-col gap-3 sm:flex-row">
            {step > 1 && (
              <button
                type="button"
                onClick={handleSaveDraftClick}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-base font-bold text-slate-700 hover:bg-slate-50"
              >
                <Save className="h-5 w-5" aria-hidden="true" />
                Simpan Draft
              </button>
            )}
            <button
              type="button"
              disabled={step === 2 && !allClustersValid}
              onClick={handleNextStep}
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-base font-bold text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
            >
              Lanjut
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleSaveDraftClick}
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-base font-bold text-slate-800 hover:bg-slate-50"
            >
              <Save className="h-5 w-5" aria-hidden="true" />
              Simpan Sementara (Draft)
            </button>
            <button
              type="button"
              onClick={handleSubmitFinal}
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-base font-bold text-white hover:bg-teal-700"
            >
              <Send className="h-5 w-5" aria-hidden="true" />
              ✔ Kirim Laporan ke Puskesmas
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

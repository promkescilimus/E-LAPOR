import { useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  Minus,
  Plus,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  ClusterKey,
  KunjunganRumahReport,
  Posyandu,
} from '../types/posyandu';
import {
  CLUSTER_KEYS,
  CLUSTER_META,
  CURRENT_MONTH_KEY,
  TINDAK_LANJUT_OPTIONS,
} from '../utils/posyanduLogic';
import { compressImageFile } from '../utils/storage';

interface KunjunganRumahFormProps {
  posyandu: Posyandu;
  tindakLanjutOptions?: string[];
  onSubmitVisit: (visit: KunjunganRumahReport) => void;
  onCancel: () => void;
}

export function KunjunganRumahForm({
  posyandu,
  tindakLanjutOptions = TINDAK_LANJUT_OPTIONS,
  onSubmitVisit,
  onCancel,
}: KunjunganRumahFormProps) {
  const [tanggalKunjungan, setTanggalKunjungan] = useState('2026-12-16');
  const [jumlahRumah, setJumlahRumah] = useState(5);
  const [sasaranDikunjungi, setSasaranDikunjungi] = useState<
    Record<ClusterKey, number>
  >({
    bayi_balita: 2,
    ibu_hamil: 1,
    remaja: 0,
    usia_produktif: 2,
    lansia: 3,
  });
  const [tindakLanjut, setTindakLanjut] = useState<string[]>([
    'Edukasi Kesehatan Keluarga',
  ]);
  const [catatan, setCatatan] = useState('');
  const [fotoDataUrl, setFotoDataUrl] = useState<string | undefined>(undefined);
  const [fotoLabel, setFotoLabel] = useState<string | undefined>(undefined);
  const [errorMsg, setErrorMsg] = useState('');

  const handleClusterCountChange = (key: ClusterKey, raw: string) => {
    const cleaned = raw.replace(/[^0-9]/g, '');
    const num = cleaned === '' ? 0 : parseInt(cleaned, 10);
    setSasaranDikunjungi((prev) => ({
      ...prev,
      [key]: Number.isNaN(num) ? 0 : num,
    }));
  };

  const toggleTindakLanjut = (opt: string) => {
    setTindakLanjut((prev) =>
      prev.includes(opt) ? prev.filter((item) => item !== opt) : [...prev, opt]
    );
  };

  const handlePhotoUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const res = await compressImageFile(file);
      setFotoDataUrl(res.dataUrl);
      setFotoLabel(file.name);
    } catch {
      setErrorMsg('Gagal memproses foto kunjungan.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tanggalKunjungan || jumlahRumah < 1) {
      setErrorMsg('Pastikan tanggal dan minimal 1 rumah dikunjungi terisi.');
      return;
    }
    const visit: KunjunganRumahReport = {
      id: `kr-${posyandu.id}-${Date.now()}`,
      posyanduId: posyandu.id,
      bulanKey: tanggalKunjungan.slice(0, 7) || CURRENT_MONTH_KEY,
      tanggalKunjungan,
      jumlahRumah,
      sasaranDikunjungi,
      tindakLanjut,
      catatan: catatan.trim(),
      fotoDataUrl,
      fotoLabel,
      createdAt: new Date().toISOString(),
    };
    onSubmitVisit(visit);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6 sm:py-8">
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 py-2 text-base font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          Kembali ke Beranda
        </button>
        <p className="mt-2 text-sm font-medium text-slate-500">
          {posyandu.nama} · {posyandu.desa}
        </p>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
          Lapor Kunjungan Rumah
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
      >
        {/* Tanggal Kunjungan */}
        <div>
          <label
            htmlFor="tanggal-kunjungan"
            className="block text-base font-bold text-slate-900"
          >
            Tanggal Kunjungan Rumah
          </label>
          <input
            id="tanggal-kunjungan"
            type="date"
            value={tanggalKunjungan}
            onChange={(e) => setTanggalKunjungan(e.target.value)}
            className="mt-2 block min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base font-medium text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
          />
        </div>

        {/* Counter Jumlah Rumah Dikunjungi */}
        <div>
          <p className="text-base font-bold text-slate-900">
            Jumlah rumah yang dikunjungi hari ini
          </p>
          <div className="mt-2.5 flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:max-w-sm">
            <button
              type="button"
              aria-label="Kurangi jumlah rumah dikunjungi"
              onClick={() => setJumlahRumah((v) => Math.max(1, v - 1))}
              className="flex h-14 w-14 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
            >
              <Minus className="h-6 w-6" aria-hidden="true" />
            </button>
            <div className="text-center">
              <span
                data-testid="jumlah-rumah-value"
                className="text-3xl font-bold text-slate-900 tabular-nums"
              >
                {jumlahRumah}
              </span>
              <span className="block text-sm text-slate-600">rumah warga</span>
            </div>
            <button
              type="button"
              aria-label="Tambah jumlah rumah dikunjungi"
              onClick={() => setJumlahRumah((v) => Math.min(200, v + 1))}
              className="flex h-14 w-14 items-center justify-center rounded-xl bg-teal-600 text-white hover:bg-teal-700"
            >
              <Plus className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Sasaran Dikunjungi per Klaster Usia */}
        <div>
          <p className="text-base font-bold text-slate-900">
            Jumlah sasaran yang ditemui per kelompok usia
          </p>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {CLUSTER_KEYS.map((key) => {
              const meta = CLUSTER_META[key];
              return (
                <div
                  key={key}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${meta.cardBg} ${meta.cardBorder}`}
                >
                  <label
                    htmlFor={`kr-${key}`}
                    className="flex items-center gap-2 text-base font-semibold text-slate-900"
                  >
                    <span aria-hidden="true" className="text-xl">
                      {meta.emoji}
                    </span>
                    <span>{meta.shortLabel}</span>
                  </label>
                  <input
                    id={`kr-${key}`}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={sasaranDikunjungi[key]}
                    onChange={(e) =>
                      handleClusterCountChange(key, e.target.value)
                    }
                    className="min-h-[48px] w-20 rounded-xl border border-slate-300 bg-white px-3 py-2 text-center text-lg font-bold text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Checklist Tindak Lanjut */}
        <div>
          <p className="text-base font-bold text-slate-900">
            Tindak lanjut yang dilakukan
          </p>
          <div className="mt-3 space-y-2.5">
            {tindakLanjutOptions.map((opt) => {
              const selected = tindakLanjut.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleTindakLanjut(opt)}
                  className={`flex w-full min-h-[54px] items-center justify-between gap-3 rounded-xl border-2 px-4 py-3 text-left text-base font-semibold transition-colors ${
                    selected
                      ? 'border-teal-600 bg-teal-50 text-teal-900'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                  }`}
                >
                  <span>{opt}</span>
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

        {/* Upload Foto Kunjungan */}
        <div>
          <p className="text-base font-bold text-slate-900">
            Foto Bukti Kunjungan (opsional)
          </p>
          {fotoDataUrl ? (
            <div className="mt-2.5 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              <img
                src={fotoDataUrl}
                alt="Foto kunjungan rumah"
                referrerPolicy="no-referrer"
                className="h-48 w-full object-cover"
              />
              <div className="flex items-center justify-between p-3">
                <span className="text-sm font-medium text-slate-700">
                  {fotoLabel ?? 'foto_kunjungan.jpg'} (kompresi otomatis)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFotoDataUrl(undefined);
                    setFotoLabel(undefined);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-sm font-semibold text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Hapus
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <label
                htmlFor="upload-foto-kunjungan-file"
                className="flex min-h-[104px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-teal-400 bg-teal-50/50 p-4 text-center hover:bg-teal-50"
              >
                <Upload className="h-6 w-6 text-teal-700" aria-hidden="true" />
                <span className="text-sm font-bold text-teal-900">
                  Pilih dari Galeri / File
                </span>
                <span className="text-xs text-slate-600">
                  Foto tersimpan di perangkat
                </span>
                <input
                  id="upload-foto-kunjungan-file"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="sr-only"
                />
              </label>
              <label
                htmlFor="upload-foto-kunjungan-camera"
                className="flex min-h-[104px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-slate-300 bg-white p-4 text-center hover:border-teal-400 hover:bg-slate-50"
              >
                <Camera className="h-6 w-6 text-slate-700" aria-hidden="true" />
                <span className="text-sm font-bold text-slate-900">
                  Ambil Foto Kamera
                </span>
                <span className="text-xs text-slate-600">
                  Foto langsung di lokasi
                </span>
                <input
                  id="upload-foto-kunjungan-camera"
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoUpload}
                  className="sr-only"
                />
              </label>
            </div>
          )}
        </div>

        {/* Catatan Singkat */}
        <div>
          <label
            htmlFor="catatan-kunjungan"
            className="block text-base font-bold text-slate-900"
          >
            Catatan singkat kunjungan (opsional)
          </label>
          <textarea
            id="catatan-kunjungan"
            rows={2}
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="Contoh: Ibu hamil KEK sudah diberi edukasi makan protein..."
            className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
          />
        </div>

        {errorMsg && (
          <p role="alert" className="text-base font-semibold text-rose-700">
            {errorMsg}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[52px] rounded-xl border border-slate-300 bg-white px-5 py-3 text-base font-bold text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="submit"
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-base font-bold text-white hover:bg-teal-700"
          >
            <Send className="h-5 w-5" aria-hidden="true" />
            Simpan Laporan Kunjungan
          </button>
        </div>
      </form>
    </div>
  );
}

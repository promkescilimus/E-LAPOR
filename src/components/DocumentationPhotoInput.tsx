import { useRef, useState } from 'react';
import { Camera, Trash2, Upload } from 'lucide-react';
import { compressImageFile } from '../utils/storage';

interface DocumentationPhotoInputProps {
  fotoDataUrl?: string;
  fotoLabel?: string;
  label?: string;
  inputId?: string;
  helperText?: string;
  onChange: (next: { fotoDataUrl?: string; fotoLabel?: string }) => void;
}

export function DocumentationPhotoInput({
  fotoDataUrl,
  fotoLabel,
  label = 'Foto / Dokumentasi Kegiatan (opsional)',
  inputId = 'doc-photo-upload',
  helperText = 'Pilih foto yang sudah tersimpan di HP/perangkat atau ambil foto baru. Otomatis dikompres.',
  onChange,
}: DocumentationPhotoInputProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Mohon pilih file gambar (JPG, PNG, atau WebP).');
      e.target.value = '';
      return;
    }
    setError('');
    setIsProcessing(true);
    try {
      const compressed = await compressImageFile(file);
      onChange({
        fotoDataUrl: compressed.dataUrl,
        fotoLabel: file.name,
      });
    } catch {
      setError('Gagal memproses gambar. Coba pilih foto lain.');
    } finally {
      setIsProcessing(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800"
        >
          <Camera className="h-4 w-4 text-teal-700" aria-hidden="true" />
          <span>{label}</span>
        </label>
        {fotoDataUrl && (
          <span className="max-w-[160px] truncate text-xs font-medium text-teal-700">
            {fotoLabel ?? 'dokumentasi.jpg'}
          </span>
        )}
      </div>

      {/* File / Gallery Picker (no capture attribute so saved device files open directly) */}
      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="sr-only"
      />
      {/* Optional Camera Shortcut */}
      <input
        ref={cameraInputRef}
        id={`${inputId}-camera`}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="sr-only"
      />

      {fotoDataUrl ? (
        <div className="space-y-2.5">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <img
              src={fotoDataUrl}
              alt={fotoLabel ? `Dokumentasi ${fotoLabel}` : 'Pratinjau dokumentasi kegiatan'}
              className="h-40 w-full object-cover"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:flex-none"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Ganti dari Galeri
            </button>
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => cameraInputRef.current?.click()}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:flex-none"
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              Ambil Kamera
            </button>
            <button
              type="button"
              onClick={() => onChange({ fotoDataUrl: undefined, fotoLabel: undefined })}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 sm:flex-none"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Hapus Foto
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-teal-400 bg-white px-3.5 py-2 text-sm font-semibold text-teal-800 transition-colors hover:bg-teal-50 disabled:opacity-60"
          >
            <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {isProcessing ? 'Memproses...' : 'Pilih dari Galeri / File'}
            </span>
          </button>
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => cameraInputRef.current?.click()}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-teal-400 hover:bg-slate-50 disabled:opacity-60"
          >
            <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">Ambil Foto Kamera</span>
          </button>
        </div>
      )}

      <p className="text-xs text-slate-500">{helperText}</p>

      {error && (
        <p role="alert" className="text-xs font-semibold text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}

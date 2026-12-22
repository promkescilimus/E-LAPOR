import { useState } from 'react';
import {
  CheckCircle2,
  Plus,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  PhsAnswer,
  PhsArtMember,
  PhsFamilyRecord,
  PhsIndicatorKey,
  Posyandu,
  PuskesmasSettings,
} from '../types/posyandu';
import {
  PHS_INDICATORS,
  computePhsFamilySummary,
  createEmptyPhsAnswers,
  evaluateArtPhsStatus,
  isIndicatorRequiredForArt,
} from '../utils/phsLogic';
import { DocumentationPhotoInput } from './DocumentationPhotoInput';

interface PhsFormModalProps {
  mode: 'create' | 'edit';
  initialRecord?: PhsFamilyRecord;
  posyandus: Posyandu[];
  desaOptions: string[];
  puskesmasSettings: PuskesmasSettings;
  defaultPosyanduId?: string;
  nextKkNumber: number;
  onSave: (record: PhsFamilyRecord, mode: 'create' | 'edit') => {
    ok: boolean;
    error?: string;
  };
  onClose: () => void;
}

function createEmptyArt(idx: number): PhsArtMember {
  return {
    id: `art-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
    nama: '',
    umurTahun: 25,
    jenisKelamin: 'P',
    punyaFaktorRisiko: false,
    answers: createEmptyPhsAnswers(),
    statusIndividu: 'Belum Lengkap',
  };
}

function statusBadgeClass(status: string): string {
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

export function PhsFormModal({
  mode,
  initialRecord,
  posyandus,
  desaOptions,
  puskesmasSettings,
  defaultPosyanduId,
  nextKkNumber,
  onSave,
  onClose,
}: PhsFormModalProps) {
  const defaultPyd =
    posyandus.find((p) => p.id === (initialRecord?.posyanduId ?? defaultPosyanduId)) ??
    posyandus[0];

  const [draft, setDraft] = useState<PhsFamilyRecord>(() => {
    if (initialRecord) {
      return {
        ...initialRecord,
        anggotaRumahTangga: initialRecord.anggotaRumahTangga.map((a) => ({
          ...a,
          answers: { ...a.answers },
        })),
      };
    }
    const now = new Date().toISOString();
    return {
      id: `phs-${Date.now()}`,
      posyanduId: defaultPyd?.id ?? '',
      bulanKey: puskesmasSettings.activeBulanKey,
      tanggalPendataan: `${puskesmasSettings.activeBulanKey}-20`,
      rt: '01',
      rw: '01',
      namaPosyandu: defaultPyd?.nama ?? '',
      desa: defaultPyd?.desa ?? desaOptions[0] ?? 'CILIMUS',
      kecamatan: defaultPyd?.kecamatan ?? puskesmasSettings.kecamatan,
      puskesmas: defaultPyd?.puskesmas ?? puskesmasSettings.puskesmas,
      nomorUrutKk: String(nextKkNumber),
      namaKepalaKeluarga: '',
      anggotaRumahTangga: [createEmptyArt(1)],
      createdAt: now,
      updatedAt: now,
    };
  });

  const [error, setError] = useState('');

  const handlePosyanduChange = (posyanduId: string) => {
    const found = posyandus.find((p) => p.id === posyanduId);
    if (!found) return;
    setDraft((prev) => ({
      ...prev,
      posyanduId: found.id,
      namaPosyandu: found.nama,
      desa: found.desa,
      kecamatan: found.kecamatan,
      puskesmas: found.puskesmas,
    }));
  };

  const updateArt = (
    artId: string,
    updater: (art: PhsArtMember) => PhsArtMember
  ) => {
    setDraft((prev) => ({
      ...prev,
      anggotaRumahTangga: prev.anggotaRumahTangga.map((art) => {
        if (art.id !== artId) return art;
        const updated = updater(art);
        const ev = evaluateArtPhsStatus(updated);
        return { ...updated, statusIndividu: ev.status };
      }),
    }));
  };

  const handleAnswer = (
    artId: string,
    key: PhsIndicatorKey,
    value: PhsAnswer
  ) => {
    updateArt(artId, (art) => ({
      ...art,
      answers: {
        ...art.answers,
        [key]: value,
      },
    }));
  };

  const handleAddArt = () => {
    setDraft((prev) => ({
      ...prev,
      anggotaRumahTangga: [
        ...prev.anggotaRumahTangga,
        createEmptyArt(prev.anggotaRumahTangga.length + 1),
      ],
    }));
  };

  const handleRemoveArt = (artId: string) => {
    setDraft((prev) => {
      if (prev.anggotaRumahTangga.length <= 1) return prev;
      return {
        ...prev,
        anggotaRumahTangga: prev.anggotaRumahTangga.filter((a) => a.id !== artId),
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = onSave(draft, mode);
    if (!res.ok) {
      setError(res.error ?? 'Gagal menyimpan data pendataan PHS.');
      return;
    }
    onClose();
  };

  const familySummary = computePhsFamilySummary(draft);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="phs-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 sm:items-center sm:p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[94vh] w-full max-w-4xl flex-col rounded-t-3xl bg-white shadow-xl sm:rounded-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
          <div>
            <h3
              id="phs-modal-title"
              className="text-lg font-bold text-slate-900 sm:text-xl"
            >
              {mode === 'create'
                ? 'Tambah Pendataan Perilaku Hidup Sehat (PHS)'
                : 'Edit Pendataan Perilaku Hidup Sehat (PHS)'}
            </h3>
            <p className="text-xs text-slate-500 sm:text-sm">
              Isi identitas keluarga, data ART, lalu nilai 1 (Ya) atau 0 (Tidak) sesuai batas usia.
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup form PHS"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
          {/* 1. Identitas Keluarga */}
          <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
            <h4 className="text-base font-bold text-slate-900">
              1. Identitas Keluarga
            </h4>
            <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label
                  htmlFor="phs-tanggal"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Tanggal Pendataan *
                </label>
                <input
                  id="phs-tanggal"
                  type="date"
                  required
                  value={draft.tanggalPendataan}
                  onChange={(e) =>
                    setDraft({ ...draft, tanggalPendataan: e.target.value })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="phs-rt"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    RT *
                  </label>
                  <input
                    id="phs-rt"
                    type="text"
                    inputMode="numeric"
                    required
                    placeholder="01"
                    value={draft.rt}
                    onChange={(e) => setDraft({ ...draft, rt: e.target.value })}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 tabular-nums"
                  />
                </div>
                <div>
                  <label
                    htmlFor="phs-rw"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    RW *
                  </label>
                  <input
                    id="phs-rw"
                    type="text"
                    inputMode="numeric"
                    required
                    placeholder="01"
                    value={draft.rw}
                    onChange={(e) => setDraft({ ...draft, rw: e.target.value })}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="phs-no-kk"
                  className="block text-sm font-semibold text-slate-800"
                >
                  No. Urut KK *
                </label>
                <input
                  id="phs-no-kk"
                  type="text"
                  inputMode="numeric"
                  required
                  value={draft.nomorUrutKk}
                  onChange={(e) =>
                    setDraft({ ...draft, nomorUrutKk: e.target.value })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 tabular-nums"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="phs-kk-nama"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Nama Kepala Keluarga *
                </label>
                <input
                  id="phs-kk-nama"
                  type="text"
                  required
                  placeholder="Contoh: Bapak Dedi Kurniawan"
                  value={draft.namaKepalaKeluarga}
                  onChange={(e) =>
                    setDraft({ ...draft, namaKepalaKeluarga: e.target.value })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="phs-posyandu"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Nama Posyandu *
                </label>
                <select
                  id="phs-posyandu"
                  required
                  value={draft.posyanduId}
                  onChange={(e) => handlePosyanduChange(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900"
                >
                  {[...posyandus]
                    .sort((a, b) => a.nomorUrut - b.nomorUrut)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        #{p.nomorUrut} {p.nama}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="phs-desa"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Desa / Kelurahan
                </label>
                <input
                  id="phs-desa"
                  type="text"
                  list="phs-desa-list"
                  value={draft.desa}
                  onChange={(e) => setDraft({ ...draft, desa: e.target.value })}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900"
                />
                <datalist id="phs-desa-list">
                  {desaOptions.map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </div>

              <div>
                <label
                  htmlFor="phs-kecamatan"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Kecamatan
                </label>
                <input
                  id="phs-kecamatan"
                  type="text"
                  value={draft.kecamatan}
                  onChange={(e) =>
                    setDraft({ ...draft, kecamatan: e.target.value })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="phs-puskesmas"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Puskesmas
                </label>
                <input
                  id="phs-puskesmas"
                  type="text"
                  value={draft.puskesmas}
                  onChange={(e) =>
                    setDraft({ ...draft, puskesmas: e.target.value })
                  }
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900"
                />
              </div>
            </div>
          </section>

          {/* 2, 3, 4: ART Members + Age-Gated Indicators + Live Status */}
          <section className="space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h4 className="text-base font-bold text-slate-900">
                  2. Data Demografi Individu (ART), 3. Indikator &amp; 4. Status PHS
                </h4>
                <p className="text-xs text-slate-600">
                  Pertanyaan indikator otomatis aktif sesuai umur (dan faktor risiko gula darah).
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddArt}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-teal-600 bg-teal-50 px-3.5 py-2 text-sm font-bold text-teal-800 hover:bg-teal-100 whitespace-nowrap"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Tambah Anggota (ART)
              </button>
            </div>

            {draft.anggotaRumahTangga.map((art, index) => {
              const ev = evaluateArtPhsStatus(art);
              return (
                <article
                  key={art.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-100 text-xs font-bold text-teal-800 tabular-nums">
                        {index + 1}
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        {art.nama.trim() ? art.nama : `Anggota Keluarga #${index + 1}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-bold ${statusBadgeClass(
                          ev.status
                        )}`}
                      >
                        {ev.status}
                      </span>
                      {draft.anggotaRumahTangga.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Hapus ART #${index + 1}`}
                          onClick={() => handleRemoveArt(art.id)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Step 2: Demographics */}
                  <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-6">
                      <label
                        htmlFor={`art-nama-${art.id}`}
                        className="block text-sm font-semibold text-slate-800"
                      >
                        Nama Anggota Keluarga *
                      </label>
                      <input
                        id={`art-nama-${art.id}`}
                        type="text"
                        required
                        placeholder="Nama lengkap ART"
                        value={art.nama}
                        onChange={(e) =>
                          updateArt(art.id, (prev) => ({
                            ...prev,
                            nama: e.target.value,
                          }))
                        }
                        className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-base text-slate-900"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label
                        htmlFor={`art-umur-${art.id}`}
                        className="block text-sm font-semibold text-slate-800"
                      >
                        Umur (tahun) *
                      </label>
                      <input
                        id={`art-umur-${art.id}`}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={120}
                        required
                        value={art.umurTahun}
                        onChange={(e) =>
                          updateArt(art.id, (prev) => ({
                            ...prev,
                            umurTahun: Math.max(0, Math.min(120, Number(e.target.value) || 0)),
                          }))
                        }
                        className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-base text-slate-900 tabular-nums"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label
                        htmlFor={`art-jk-${art.id}`}
                        className="block text-sm font-semibold text-slate-800"
                      >
                        Jenis Kelamin
                      </label>
                      <select
                        id={`art-jk-${art.id}`}
                        value={art.jenisKelamin}
                        onChange={(e) =>
                          updateArt(art.id, (prev) => ({
                            ...prev,
                            jenisKelamin: e.target.value === 'L' ? 'L' : 'P',
                          }))
                        }
                        className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900"
                      >
                        <option value="P">Perempuan (P)</option>
                        <option value="L">Laki-laki (L)</option>
                      </select>
                    </div>
                  </div>

                  {art.umurTahun < 15 && (
                    <label className="mt-3 flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={art.punyaFaktorRisiko}
                        onChange={(e) =>
                          updateArt(art.id, (prev) => ({
                            ...prev,
                            punyaFaktorRisiko: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 rounded border-slate-300 text-teal-600"
                      />
                      <span>
                        Memiliki faktor risiko (mengaktifkan wajib cek gula darah berkala)
                      </span>
                    </label>
                  )}

                  {/* Step 3: Age-Gated Indicators */}
                  <div className="mt-4 space-y-2.5">
                    {PHS_INDICATORS.map((ind) => {
                      const required = isIndicatorRequiredForArt(
                        ind.key,
                        art.umurTahun,
                        art.punyaFaktorRisiko
                      );
                      const val = art.answers[ind.key];

                      return (
                        <div
                          key={ind.key}
                          className={`rounded-xl border p-3.5 ${
                            required
                              ? 'border-slate-200 bg-white'
                              : 'border-dashed border-slate-200 bg-slate-50/70 opacity-75'
                          }`}
                        >
                          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900">
                                {ind.label}{' '}
                                <span className="inline-block whitespace-nowrap text-xs font-semibold text-teal-700">
                                  ({ind.syaratLabel})
                                </span>
                              </p>
                              <p className="mt-0.5 text-xs text-slate-600">
                                DO: {ind.definisiOperasional}
                              </p>
                            </div>

                            {required ? (
                              <div
                                role="group"
                                aria-label={`${ind.label} untuk ${art.nama || `ART #${index + 1}`}`}
                                className="grid shrink-0 grid-cols-2 gap-2 sm:w-52"
                              >
                                <button
                                  type="button"
                                  aria-pressed={val === 1}
                                  onClick={() => handleAnswer(art.id, ind.key, 1)}
                                  className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-sm font-bold transition-colors ${
                                    val === 1
                                      ? 'border-teal-600 bg-teal-600 text-white'
                                      : 'border-slate-300 bg-white text-slate-700 hover:bg-teal-50'
                                  }`}
                                >
                                  1 — Ya
                                </button>
                                <button
                                  type="button"
                                  aria-pressed={val === 0}
                                  onClick={() => handleAnswer(art.id, ind.key, 0)}
                                  className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-sm font-bold transition-colors ${
                                    val === 0
                                      ? 'border-rose-600 bg-rose-600 text-white'
                                      : 'border-slate-300 bg-white text-slate-700 hover:bg-rose-50'
                                  }`}
                                >
                                  0 — Tidak
                                </button>
                              </div>
                            ) : (
                              <span className="shrink-0 rounded-lg bg-slate-200/70 px-2.5 py-1 text-xs font-semibold text-slate-600">
                                Tidak wajib ({art.umurTahun} th)
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Step 4: Live Individual Conclusion */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
                    <span className="font-semibold text-slate-700">
                      4. Kesimpulan Status Individu:
                    </span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {ev.requiredKeys.length === 0
                        ? 'Di bawah batas usia 5 tahun (tidak dinilai PHS)'
                        : `${ev.yesCount}/${ev.requiredKeys.length} indikator wajib bernilai 1 (Ya) · ${ev.status}`}
                    </span>
                  </div>
                </article>
              );
            })}

            <button
              type="button"
              onClick={handleAddArt}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-teal-400 bg-teal-50/50 px-4 py-3 text-sm font-bold text-teal-800 hover:bg-teal-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Anggota Keluarga Lainnya
            </button>
          </section>

          <DocumentationPhotoInput
            inputId="phs-doc-photo"
            fotoDataUrl={draft.fotoDataUrl}
            fotoLabel={draft.fotoLabel}
            label="Foto / Dokumentasi Pendataan PHS (opsional)"
            onChange={(next) =>
              setDraft((prev) => ({
                ...prev,
                fotoDataUrl: next.fotoDataUrl,
                fotoLabel: next.fotoLabel,
              }))
            }
          />

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700"
            >
              {error}
            </p>
          )}
        </div>

        {/* Sticky Footer with Live Family Summary */}
        <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:rounded-b-2xl sm:px-6">
          <div className="flex items-center gap-2 text-sm text-slate-700 tabular-nums">
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-teal-700"
              aria-hidden="true"
            />
            <span>
              Keluarga: <strong>{familySummary.berPhsCount}</strong>/
              {familySummary.wajibDinilaiCount} ART Ber-PHS ({familySummary.persenBerPhs}%)
            </span>
          </div>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 sm:flex-none"
            >
              Batal
            </button>
            <button
              type="submit"
              className="min-h-[44px] flex-1 rounded-xl bg-teal-600 px-5 py-2 text-sm font-bold text-white hover:bg-teal-700 sm:flex-none"
            >
              Simpan Data PHS
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

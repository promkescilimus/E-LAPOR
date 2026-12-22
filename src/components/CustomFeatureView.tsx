import { useState } from 'react';
import {
  ArrowLeft,
  Edit3,
  Plus,
  Search,
  Settings2,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CustomFeature,
  CustomFeatureRecord,
  CustomFeatureValue,
  Posyandu,
} from '../types/posyandu';
import { DocumentationPhotoInput } from './DocumentationPhotoInput';

interface CustomFeatureViewProps {
  feature: CustomFeature;
  posyandus: Posyandu[];
  defaultPosyanduId?: string;
  onUpsertRecord: (
    featureId: string,
    record: {
      id?: string;
      posyanduId?: string;
      values: Record<string, CustomFeatureValue>;
      fotoDataUrl?: string;
      fotoLabel?: string;
    },
    mode: 'create' | 'edit'
  ) => { ok: boolean; error?: string };
  onDeleteRecord: (
    featureId: string,
    recordId: string
  ) => { ok: boolean; error?: string };
  onBack?: () => void;
  onManageFeature?: () => void;
}

function buildEmptyValues(
  feature: CustomFeature
): Record<string, CustomFeatureValue> {
  const values: Record<string, CustomFeatureValue> = {};
  for (const field of feature.fields) {
    if (field.type === 'checkbox') {
      values[field.id] = false;
    } else if (field.type === 'select') {
      values[field.id] = field.options?.[0] ?? '';
    } else {
      values[field.id] = '';
    }
  }
  return values;
}

export function CustomFeatureView({
  feature,
  posyandus,
  defaultPosyanduId,
  onUpsertRecord,
  onDeleteRecord,
  onBack,
  onManageFeature,
}: CustomFeatureViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [posyanduFilter, setPosyanduFilter] = useState('Semua');
  const [recordModal, setRecordModal] = useState<{
    mode: 'create' | 'edit';
    id?: string;
    posyanduId: string;
    values: Record<string, CustomFeatureValue>;
    fotoDataUrl?: string;
    fotoLabel?: string;
  } | null>(null);
  const [modalError, setModalError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const posyanduMap = new Map(posyandus.map((p) => [p.id, p]));
  const q = searchTerm.trim().toLowerCase();

  const filteredRecords = feature.records.filter((rec) => {
    const matchPosyandu =
      posyanduFilter === 'Semua' ||
      (posyanduFilter === '__umum__'
        ? !rec.posyanduId
        : rec.posyanduId === posyanduFilter);
    if (!matchPosyandu) return false;
    if (!q) return true;
    const pName = rec.posyanduId
      ? posyanduMap.get(rec.posyanduId)?.nama.toLowerCase() ?? ''
      : '';
    if (pName.includes(q)) return true;
    return Object.values(rec.values).some((val) =>
      String(val ?? '').toLowerCase().includes(q)
    );
  });

  const openCreate = () => {
    setModalError('');
    setRecordModal({
      mode: 'create',
      posyanduId: defaultPosyanduId ?? '',
      values: buildEmptyValues(feature),
      fotoDataUrl: undefined,
      fotoLabel: undefined,
    });
  };

  const openEdit = (rec: CustomFeatureRecord) => {
    setModalError('');
    const values: Record<string, CustomFeatureValue> = {
      ...buildEmptyValues(feature),
      ...rec.values,
    };
    setRecordModal({
      mode: 'edit',
      id: rec.id,
      posyanduId: rec.posyanduId ?? '',
      values,
      fotoDataUrl: rec.fotoDataUrl,
      fotoLabel: rec.fotoLabel,
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recordModal) return;
    const res = onUpsertRecord(
      feature.id,
      {
        id: recordModal.id,
        posyanduId: recordModal.posyanduId || undefined,
        values: recordModal.values,
        fotoDataUrl: recordModal.fotoDataUrl,
        fotoLabel: recordModal.fotoLabel,
      },
      recordModal.mode
    );
    if (!res.ok) {
      setModalError(res.error ?? 'Gagal menyimpan data.');
      return;
    }
    setRecordModal(null);
    setModalError('');
  };

  const handleConfirmDelete = () => {
    if (!confirmDeleteId) return;
    onDeleteRecord(feature.id, confirmDeleteId);
    setConfirmDeleteId(null);
  };

  return (
    <section
      aria-label={`Fitur ${feature.namaMenu}`}
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="mb-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Kembali ke Beranda
            </button>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
              {feature.namaMenu}
            </h2>
            {onManageFeature && (
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                  feature.targetRole === 'admin'
                    ? 'bg-slate-100 text-slate-700 border border-slate-200'
                    : 'bg-teal-50 text-teal-800 border border-teal-200'
                }`}
              >
                {feature.targetRole === 'admin'
                  ? 'Khusus Admin'
                  : feature.targetRole === 'kader'
                    ? 'Khusus Kader'
                    : 'Admin & Kader'}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm text-slate-600">{feature.deskripsi}</p>
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
          {onManageFeature && (
            <button
              type="button"
              onClick={onManageFeature}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap sm:w-auto"
            >
              <Settings2 className="h-4 w-4" aria-hidden="true" />
              Atur Struktur Fitur
            </button>
          )}
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700 whitespace-nowrap sm:w-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Data
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-5 flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label={`Cari data ${feature.namaMenu}`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari data..."
              className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none sm:w-64"
            />
          </div>
          <select
            aria-label="Filter Posyandu"
            value={posyanduFilter}
            onChange={(e) => setPosyanduFilter(e.target.value)}
            className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
          >
            <option value="Semua">Semua Posyandu ({feature.records.length})</option>
            <option value="__umum__">Umum / Semua Wilayah</option>
            {[...posyandus]
              .sort((a, b) => a.nomorUrut - b.nomorUrut)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  #{p.nomorUrut} {p.nama}
                </option>
              ))}
          </select>
        </div>
        <span className="text-xs font-medium text-slate-500 tabular-nums">
          Menampilkan {filteredRecords.length} dari {feature.records.length} data
        </span>
      </div>

      {/* Mobile Card List (no horizontal scrolling on phones) */}
      <div className="mt-4 space-y-3 md:hidden">
        {filteredRecords.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            Belum ada data pada fitur {feature.namaMenu}. Klik &ldquo;Tambah Data&rdquo; untuk mulai mencatat.
          </div>
        ) : (
          filteredRecords.map((rec) => {
            const pos = rec.posyanduId ? posyanduMap.get(rec.posyanduId) : undefined;
            return (
              <article
                key={rec.id}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="border-b border-slate-100 pb-2.5">
                  <p className="text-sm font-bold text-slate-900">
                    {pos ? pos.nama : 'Umum / Puskesmas'}
                  </p>
                  {pos && <p className="text-xs text-slate-500">{pos.desa}</p>}
                </div>
                {rec.fotoDataUrl && (
                  <div className="mt-2.5 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                    <img
                      src={rec.fotoDataUrl}
                      alt={rec.fotoLabel ? `Dokumentasi ${rec.fotoLabel}` : `Dokumentasi ${feature.namaMenu}`}
                      className="h-32 w-full object-cover"
                    />
                  </div>
                )}
                <dl className="mt-2.5 space-y-1.5 text-sm tabular-nums">
                  {feature.fields.map((field) => {
                    const val = rec.values[field.id];
                    const formatted =
                      field.type === 'checkbox'
                        ? val
                          ? 'Ya'
                          : 'Tidak'
                        : val === undefined || val === ''
                          ? '-'
                          : String(val);
                    return field.type === 'textarea' ? (
                      <div key={field.id} className="space-y-0.5">
                        <dt className="text-xs font-medium text-slate-500">
                          {field.label}
                        </dt>
                        <dd className="font-semibold text-slate-900 break-words leading-snug">
                          {formatted}
                        </dd>
                      </div>
                    ) : (
                      <div key={field.id} className="flex items-start justify-between gap-3">
                        <dt className="max-w-[44%] shrink-0 text-slate-500">
                          {field.label}
                        </dt>
                        <dd className="min-w-0 flex-1 text-right font-semibold text-slate-900 break-words">
                          {formatted}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
                <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    aria-label={`Edit data ${feature.namaMenu}`}
                    onClick={() => openEdit(rec)}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus data ${feature.namaMenu}`}
                    onClick={() => setConfirmDeleteId(rec.id)}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Hapus
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Desktop Dynamic Table */}
      <div className="mt-4 hidden max-h-[540px] overflow-auto rounded-xl border border-slate-200 md:block">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-slate-700">
            <tr>
              <th className="px-3.5 py-3 font-semibold">Posyandu</th>
              {feature.fields.map((field) => (
                <th key={field.id} className="px-3.5 py-3 font-semibold whitespace-nowrap">
                  {field.label}
                </th>
              ))}
              <th className="px-3.5 py-3 font-semibold whitespace-nowrap">Foto</th>
              <th className="sticky right-0 top-0 z-20 border-l border-slate-200 bg-slate-50 px-3.5 py-3 text-right font-semibold whitespace-nowrap">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 tabular-nums">
            {filteredRecords.length === 0 ? (
              <tr>
                <td
                  colSpan={feature.fields.length + 3}
                  className="px-4 py-10 text-center text-base text-slate-500"
                >
                  Belum ada data pada fitur {feature.namaMenu}. Klik &ldquo;Tambah Data&rdquo; untuk mulai mencatat.
                </td>
              </tr>
            ) : (
              filteredRecords.map((rec) => {
                const pos = rec.posyanduId ? posyanduMap.get(rec.posyanduId) : undefined;
                return (
                  <tr key={rec.id} className="group hover:bg-slate-50/70">
                    <td className="px-3.5 py-3 whitespace-nowrap">
                      <span className="font-semibold text-slate-900">
                        {pos ? pos.nama : 'Umum / Puskesmas'}
                      </span>
                      {pos && (
                        <span className="block text-xs text-slate-500">{pos.desa}</span>
                      )}
                    </td>
                    {feature.fields.map((field) => {
                      const val = rec.values[field.id];
                      const cellClass =
                        field.type === 'date' || field.type === 'number' || field.type === 'checkbox'
                          ? 'px-3.5 py-3 text-slate-700 whitespace-nowrap'
                          : field.type === 'textarea'
                            ? 'min-w-[200px] max-w-[260px] px-3.5 py-3 text-slate-700'
                            : 'min-w-[120px] px-3.5 py-3 text-slate-700';
                      return (
                        <td key={field.id} className={cellClass}>
                          {field.type === 'checkbox'
                            ? val
                              ? 'Ya'
                              : 'Tidak'
                            : val === undefined || val === ''
                              ? '-'
                              : String(val)}
                        </td>
                      );
                    })}
                    <td className="px-3.5 py-3 whitespace-nowrap">
                      {rec.fotoDataUrl ? (
                        <img
                          src={rec.fotoDataUrl}
                          alt={rec.fotoLabel ? `Dokumentasi ${rec.fotoLabel}` : `Foto ${feature.namaMenu}`}
                          className="h-10 w-14 rounded-lg border border-slate-200 object-cover"
                        />
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                    <td className="sticky right-0 z-10 border-l border-slate-100 bg-white px-3.5 py-3 text-right whitespace-nowrap group-hover:bg-slate-50">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Edit data ${feature.namaMenu}`}
                          onClick={() => openEdit(rec)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus data ${feature.namaMenu}`}
                          onClick={() => setConfirmDeleteId(rec.id)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Record Modal */}
      {recordModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="custom-rec-modal-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 sm:items-center sm:p-4"
        >
          <form
            onSubmit={handleSave}
            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3
                id="custom-rec-modal-title"
                className="text-lg font-bold text-slate-900"
              >
                {recordModal.mode === 'create'
                  ? `Tambah Data — ${feature.namaMenu}`
                  : `Edit Data — ${feature.namaMenu}`}
              </h3>
              <button
                type="button"
                aria-label="Tutup form data"
                onClick={() => setRecordModal(null)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="cf-rec-posyandu"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Posyandu Terkait (opsional)
                </label>
                <select
                  id="cf-rec-posyandu"
                  value={recordModal.posyanduId}
                  onChange={(e) =>
                    setRecordModal({
                      ...recordModal,
                      posyanduId: e.target.value,
                    })
                  }
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                >
                  <option value="">Umum / Seluruh Wilayah Puskesmas</option>
                  {[...posyandus]
                    .sort((a, b) => a.nomorUrut - b.nomorUrut)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        #{p.nomorUrut} {p.nama} ({p.desa})
                      </option>
                    ))}
                </select>
              </div>

              {feature.fields.map((field) => {
                const fieldVal = recordModal.values[field.id];
                const inputId = `cf-field-${field.id}`;

                if (field.type === 'checkbox') {
                  return (
                    <label
                      key={field.id}
                      className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-semibold text-slate-800"
                    >
                      <input
                        id={inputId}
                        type="checkbox"
                        checked={Boolean(fieldVal)}
                        onChange={(e) =>
                          setRecordModal({
                            ...recordModal,
                            values: {
                              ...recordModal.values,
                              [field.id]: e.target.checked,
                            },
                          })
                        }
                        className="h-4 w-4 rounded border-slate-300 text-teal-600"
                      />
                      <span>{field.label}</span>
                    </label>
                  );
                }

                return (
                  <div key={field.id}>
                    <label
                      htmlFor={inputId}
                      className="block text-sm font-semibold text-slate-800"
                    >
                      {field.label}
                      {field.required && <span className="ml-1 text-rose-600">*</span>}
                    </label>

                    {field.type === 'textarea' ? (
                      <textarea
                        id={inputId}
                        rows={3}
                        required={field.required}
                        value={String(fieldVal ?? '')}
                        onChange={(e) =>
                          setRecordModal({
                            ...recordModal,
                            values: {
                              ...recordModal.values,
                              [field.id]: e.target.value,
                            },
                          })
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                      />
                    ) : field.type === 'select' ? (
                      <select
                        id={inputId}
                        required={field.required}
                        value={String(fieldVal ?? '')}
                        onChange={(e) =>
                          setRecordModal({
                            ...recordModal,
                            values: {
                              ...recordModal.values,
                              [field.id]: e.target.value,
                            },
                          })
                        }
                        className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                      >
                        {(field.options ?? []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={inputId}
                        type={field.type}
                        inputMode={field.type === 'number' ? 'numeric' : undefined}
                        required={field.required}
                        value={String(fieldVal ?? '')}
                        onChange={(e) =>
                          setRecordModal({
                            ...recordModal,
                            values: {
                              ...recordModal.values,
                              [field.id]: e.target.value,
                            },
                          })
                        }
                        className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                      />
                    )}
                  </div>
                );
              })}

              <DocumentationPhotoInput
                inputId="cf-doc-photo"
                fotoDataUrl={recordModal.fotoDataUrl}
                fotoLabel={recordModal.fotoLabel}
                label={`Foto / Dokumentasi ${feature.namaMenu} (opsional)`}
                onChange={(next) =>
                  setRecordModal((prev) =>
                    prev
                      ? {
                          ...prev,
                          fotoDataUrl: next.fotoDataUrl,
                          fotoLabel: next.fotoLabel,
                        }
                      : null
                  )
                }
              />
            </div>

            {modalError && (
              <p role="alert" className="mt-3 text-sm font-semibold text-rose-700">
                {modalError}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setRecordModal(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-teal-600 px-5 py-2 text-sm font-bold text-white hover:bg-teal-700"
              >
                Simpan Data
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Delete Record */}
      {confirmDeleteId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cf-del-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 id="cf-del-title" className="text-lg font-bold text-slate-900">
                  Hapus data ini?
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Data yang dihapus dari fitur {feature.namaMenu} tidak dapat dikembalikan.
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="min-h-[42px] rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  Layers,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BuiltinMenuConfig,
  BuiltinMenuKey,
  CustomFeature,
  CustomFeatureField,
  CustomFeatureFieldType,
  FeatureTargetRole,
} from '../types/posyandu';
import type { CustomFeatureInput } from '../utils/adminFeatureLogic';
import { FIELD_TYPE_LABELS, TARGET_ROLE_LABELS } from '../utils/adminFeatureLogic';

interface AdminFeatureManagerProps {
  builtinMenus: BuiltinMenuConfig[];
  customFeatures: CustomFeature[];
  onUpdateBuiltinMenu: (
    key: BuiltinMenuKey,
    updates: Partial<Pick<BuiltinMenuConfig, 'label' | 'visible'>>
  ) => { ok: boolean; error?: string };
  onReorderBuiltinMenu: (key: BuiltinMenuKey, direction: 'up' | 'down') => void;
  onAddCustomFeature: (
    input: CustomFeatureInput
  ) => { ok: boolean; error?: string };
  onUpdateCustomFeature: (
    featureId: string,
    input: CustomFeatureInput
  ) => { ok: boolean; error?: string };
  onDeleteCustomFeature: (featureId: string) => { ok: boolean; error?: string };
}

interface EditableFieldDraft {
  id: string;
  label: string;
  type: CustomFeatureFieldType;
  required: boolean;
  optionsText: string;
}

const FIELD_TYPES: CustomFeatureFieldType[] = [
  'text',
  'number',
  'date',
  'select',
  'textarea',
  'checkbox',
];

function createEmptyField(): EditableFieldDraft {
  return {
    id: '',
    label: '',
    type: 'text',
    required: false,
    optionsText: '',
  };
}

export function AdminFeatureManager({
  builtinMenus,
  customFeatures,
  onUpdateBuiltinMenu,
  onReorderBuiltinMenu,
  onAddCustomFeature,
  onUpdateCustomFeature,
  onDeleteCustomFeature,
}: AdminFeatureManagerProps) {
  const [labelDrafts, setLabelDrafts] = useState<Record<string, string>>({});
  const [menuError, setMenuError] = useState('');

  const [featureModal, setFeatureModal] = useState<{
    mode: 'create' | 'edit';
    editId?: string;
    namaMenu: string;
    deskripsi: string;
    targetRole: FeatureTargetRole;
    aktif: boolean;
    fields: EditableFieldDraft[];
  } | null>(null);
  const [modalError, setModalError] = useState('');

  const [confirmDeleteFeature, setConfirmDeleteFeature] =
    useState<CustomFeature | null>(null);

  const sortedMenus = [...builtinMenus].sort((a, b) => a.order - b.order);

  const openCreateFeature = () => {
    setModalError('');
    setFeatureModal({
      mode: 'create',
      namaMenu: '',
      deskripsi: '',
      targetRole: 'semua',
      aktif: true,
      fields: [
        { id: '', label: 'Nama Item', type: 'text', required: true, optionsText: '' },
        { id: '', label: 'Jumlah', type: 'number', required: false, optionsText: '' },
      ],
    });
  };

  const openEditFeature = (feat: CustomFeature) => {
    setModalError('');
    setFeatureModal({
      mode: 'edit',
      editId: feat.id,
      namaMenu: feat.namaMenu,
      deskripsi: feat.deskripsi,
      targetRole: feat.targetRole,
      aktif: feat.aktif,
      fields: feat.fields.map((f) => ({
        id: f.id,
        label: f.label,
        type: f.type,
        required: f.required,
        optionsText: (f.options ?? []).join(', '),
      })),
    });
  };

  const handleSaveFeatureModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!featureModal) return;
    setModalError('');

    const mappedFields: CustomFeatureField[] = featureModal.fields.map((f) => ({
      id: f.id,
      label: f.label,
      type: f.type,
      required: f.required,
      options:
        f.type === 'select'
          ? f.optionsText
              .split(',')
              .map((o) => o.trim())
              .filter(Boolean)
          : undefined,
    }));

    const payload: CustomFeatureInput = {
      namaMenu: featureModal.namaMenu,
      deskripsi: featureModal.deskripsi,
      targetRole: featureModal.targetRole,
      aktif: featureModal.aktif,
      fields: mappedFields,
    };

    const res =
      featureModal.mode === 'create'
        ? onAddCustomFeature(payload)
        : onUpdateCustomFeature(featureModal.editId!, payload);

    if (!res.ok) {
      setModalError(res.error ?? 'Gagal menyimpan fitur.');
      return;
    }
    setFeatureModal(null);
  };

  const handleSaveMenuLabel = (menu: BuiltinMenuConfig) => {
    setMenuError('');
    const nextLabel = labelDrafts[menu.key] ?? menu.label;
    const res = onUpdateBuiltinMenu(menu.key, { label: nextLabel });
    if (!res.ok) {
      setMenuError(res.error ?? 'Gagal memperbarui menu.');
      return;
    }
    setLabelDrafts((prev) => {
      const next = { ...prev };
      delete next[menu.key];
      return next;
    });
  };

  return (
    <div className="mt-5 space-y-6 border-t border-slate-100 pt-5">
      {/* Part 1: Built-in Menus */}
      <section aria-label="Pengaturan Menu Bawaan Admin">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Menu Utama Dashboard Admin
            </h3>
            <p className="text-sm text-slate-600">
              Ubah nama menu, atur urutan tampil, atau sembunyikan menu yang belum diperlukan.
            </p>
          </div>
        </div>

        {menuError && (
          <p role="alert" className="mt-2 text-sm font-semibold text-rose-700">
            {menuError}
          </p>
        )}

        <div className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {sortedMenus.map((menu, index) => {
            const draftVal = labelDrafts[menu.key] ?? menu.label;
            const isDirty = draftVal.trim() !== menu.label;
            return (
              <div
                key={menu.key}
                className="flex flex-col gap-2.5 p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex flex-1 items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700 tabular-nums">
                    {index + 1}
                  </span>
                  <input
                    type="text"
                    aria-label={`Nama menu ${menu.key}`}
                    value={draftVal}
                    onChange={(e) =>
                      setLabelDrafts((prev) => ({
                        ...prev,
                        [menu.key]: e.target.value,
                      }))
                    }
                    className="min-h-[40px] w-full max-w-sm rounded-xl border border-slate-300 px-3 text-sm font-semibold text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                  {isDirty && (
                    <button
                      type="button"
                      onClick={() => handleSaveMenuLabel(menu)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-teal-600 px-3 py-1 text-xs font-bold text-white hover:bg-teal-700 shrink-0"
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      Simpan
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Geser atas ${menu.label}`}
                    disabled={index === 0}
                    onClick={() => onReorderBuiltinMenu(menu.key, 'up')}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Geser bawah ${menu.label}`}
                    disabled={index === sortedMenus.length - 1}
                    onClick={() => onReorderBuiltinMenu(menu.key, 'down')}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={menu.key === 'audit'}
                    onClick={() => {
                      setMenuError('');
                      const res = onUpdateBuiltinMenu(menu.key, {
                        visible: !menu.visible,
                      });
                      if (!res.ok) setMenuError(res.error ?? '');
                    }}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-bold whitespace-nowrap disabled:opacity-50 ${
                      menu.visible
                        ? 'border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100'
                        : 'border-slate-300 bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {menu.visible ? (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Tampil
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        Disembunyikan
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Part 2: Custom Features / Module Builder */}
      <section aria-label="Fitur Kustom dan Modul Tambahan">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Layers className="h-4 w-4 text-teal-700" aria-hidden="true" />
              Fitur Kustom / Menu Baru ({customFeatures.length})
            </h3>
            <p className="text-sm text-slate-600">
              Tambahkan menu dan formulir pencatatan baru kapan saja tanpa mengubah kode. Fitur aktif langsung muncul sebagai tab &amp; menu di aplikasi.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateFeature}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Fitur Baru
          </button>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          {customFeatures.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500 md:col-span-2">
              Belum ada fitur kustom tambahan. Klik &ldquo;Tambah Fitur Baru&rdquo; untuk membuat modul baru (misal: Stok Alat &amp; PMT, Pemantauan Stunting, atau Inventaris Posyandu).
            </div>
          ) : (
            customFeatures.map((feat) => (
              <div
                key={feat.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-base font-bold text-slate-900">
                        {feat.namaMenu}
                      </h4>
                      <p className="mt-0.5 text-sm text-slate-600">
                        {feat.deskripsi}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg border px-2 py-0.5 text-xs font-bold ${
                        feat.aktif
                          ? 'border-teal-200 bg-teal-50 text-teal-800'
                          : 'border-slate-200 bg-slate-100 text-slate-600'
                      }`}
                    >
                      {feat.aktif ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>
                  <p className="mt-3 text-xs font-medium text-slate-500 tabular-nums">
                    Akses: <strong className="text-slate-700">{TARGET_ROLE_LABELS[feat.targetRole]}</strong> ·{' '}
                    {feat.fields.length} kolom isian · {feat.records.length} data tersimpan
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    aria-label={`Edit fitur ${feat.namaMenu}`}
                    onClick={() => openEditFeature(feat)}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit Struktur
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus fitur ${feat.namaMenu}`}
                    onClick={() => setConfirmDeleteFeature(feat)}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Hapus
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Modal: Create / Edit Custom Feature */}
      {featureModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="feat-builder-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 sm:items-center sm:p-4"
        >
          <form
            onSubmit={handleSaveFeatureModal}
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 id="feat-builder-title" className="text-lg font-bold text-slate-900">
                {featureModal.mode === 'create'
                  ? 'Tambah Fitur / Menu Baru'
                  : `Edit Fitur: ${featureModal.namaMenu}`}
              </h3>
              <button
                type="button"
                aria-label="Tutup form fitur"
                onClick={() => setFeatureModal(null)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="feat-nama"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Nama Menu / Fitur Baru
                  </label>
                  <input
                    id="feat-nama"
                    type="text"
                    required
                    value={featureModal.namaMenu}
                    onChange={(e) =>
                      setFeatureModal({ ...featureModal, namaMenu: e.target.value })
                    }
                    placeholder="Contoh: Stok Alat & PMT"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label
                    htmlFor="feat-role"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Tampilkan Untuk Peran
                  </label>
                  <select
                    id="feat-role"
                    value={featureModal.targetRole}
                    onChange={(e) =>
                      setFeatureModal({
                        ...featureModal,
                        targetRole: e.target.value as FeatureTargetRole,
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                  >
                    <option value="semua">Admin &amp; Kader</option>
                    <option value="admin">Admin Promkes saja</option>
                    <option value="kader">Kader Posyandu saja</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="feat-desc"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Deskripsi Singkat
                  </label>
                  <input
                    id="feat-desc"
                    type="text"
                    value={featureModal.deskripsi}
                    onChange={(e) =>
                      setFeatureModal({
                        ...featureModal,
                        deskripsi: e.target.value,
                      })
                    }
                    placeholder="Contoh: Pencatatan ketersediaan timbangan, pita LILA, dan bahan PMT."
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-800">
                    <input
                      type="checkbox"
                      checked={featureModal.aktif}
                      onChange={(e) =>
                        setFeatureModal({
                          ...featureModal,
                          aktif: e.target.checked,
                        })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-teal-600"
                    />
                    <span>Aktifkan dan tampilkan menu fitur ini</span>
                  </label>
                </div>
              </div>

              {/* Dynamic Fields Builder */}
              <div className="border-t border-slate-200 pt-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900">
                    Kolom Isian Fitur ({featureModal.fields.length})
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setFeatureModal({
                        ...featureModal,
                        fields: [...featureModal.fields, createEmptyField()],
                      })
                    }
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-teal-300 bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800 hover:bg-teal-100"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Tambah Kolom
                  </button>
                </div>

                <div className="mt-3 space-y-2.5">
                  {featureModal.fields.map((field, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                    >
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-end">
                        <div className="sm:col-span-5">
                          <label
                            htmlFor={`fb-label-${idx}`}
                            className="block text-xs font-semibold text-slate-700"
                          >
                            Label Kolom #{idx + 1}
                          </label>
                          <input
                            id={`fb-label-${idx}`}
                            type="text"
                            required
                            value={field.label}
                            onChange={(e) => {
                              const next = [...featureModal.fields];
                              next[idx] = { ...field, label: e.target.value };
                              setFeatureModal({ ...featureModal, fields: next });
                            }}
                            placeholder="Contoh: Nama Barang"
                            className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                          />
                        </div>

                        <div className="sm:col-span-4">
                          <label
                            htmlFor={`fb-type-${idx}`}
                            className="block text-xs font-semibold text-slate-700"
                          >
                            Jenis Input
                          </label>
                          <select
                            id={`fb-type-${idx}`}
                            value={field.type}
                            onChange={(e) => {
                              const next = [...featureModal.fields];
                              next[idx] = {
                                ...field,
                                type: e.target.value as CustomFeatureFieldType,
                              };
                              setFeatureModal({ ...featureModal, fields: next });
                            }}
                            className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                          >
                            {FIELD_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {FIELD_TYPE_LABELS[t]}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center justify-between gap-2 sm:col-span-3">
                          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                            <input
                              type="checkbox"
                              checked={field.required}
                              onChange={(e) => {
                                const next = [...featureModal.fields];
                                next[idx] = {
                                  ...field,
                                  required: e.target.checked,
                                };
                                setFeatureModal({ ...featureModal, fields: next });
                              }}
                              className="h-4 w-4 rounded border-slate-300 text-teal-600"
                            />
                            Wajib
                          </label>
                          <button
                            type="button"
                            aria-label={`Hapus kolom ${idx + 1}`}
                            disabled={featureModal.fields.length <= 1}
                            onClick={() => {
                              const next = featureModal.fields.filter(
                                (_, i) => i !== idx
                              );
                              setFeatureModal({ ...featureModal, fields: next });
                            }}
                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {field.type === 'select' && (
                        <div className="mt-2.5">
                          <label
                            htmlFor={`fb-opts-${idx}`}
                            className="block text-xs font-semibold text-slate-700"
                          >
                            Daftar Pilihan (pisahkan dengan koma)
                          </label>
                          <input
                            id={`fb-opts-${idx}`}
                            type="text"
                            value={field.optionsText}
                            onChange={(e) => {
                              const next = [...featureModal.fields];
                              next[idx] = {
                                ...field,
                                optionsText: e.target.value,
                              };
                              setFeatureModal({ ...featureModal, fields: next });
                            }}
                            placeholder="Contoh: Baik, Perlu Perbaikan, Rusak"
                            className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {modalError && (
              <p role="alert" className="mt-3 text-sm font-semibold text-rose-700">
                {modalError}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setFeatureModal(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-teal-600 px-5 py-2 text-sm font-bold text-white hover:bg-teal-700"
              >
                Simpan Fitur
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Delete Custom Feature */}
      {confirmDeleteFeature && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="del-feat-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 id="del-feat-title" className="text-lg font-bold text-slate-900">
                  Hapus Fitur &ldquo;{confirmDeleteFeature.namaMenu}&rdquo;?
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Menu ini beserta {confirmDeleteFeature.records.length} data di dalamnya akan dihapus permanen.
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteFeature(null)}
                className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteCustomFeature(confirmDeleteFeature.id);
                  setConfirmDeleteFeature(null);
                }}
                className="min-h-[42px] rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700"
              >
                Ya, Hapus Fitur
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

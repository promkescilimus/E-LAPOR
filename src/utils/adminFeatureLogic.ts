import type {
  AppState,
  BuiltinMenuConfig,
  BuiltinMenuKey,
  CustomFeature,
  CustomFeatureField,
  CustomFeatureFieldType,
  CustomFeatureRecord,
  CustomFeatureValue,
  FeatureTargetRole,
  MasterOptions,
  UserAccount,
  UserRole,
} from '../types/posyandu';
import { createAuditEntry } from './adminAuditLogic';
import { sha256Hex } from './authLogic';

export type MasterOptionCategory = keyof MasterOptions;

export const MASTER_OPTION_LABELS: Record<MasterOptionCategory, string> = {
  topikPenyuluhan: 'Topik Penyuluhan',
  sumberDana: 'Sumber Dana Kegiatan',
  tindakLanjut: 'Tindak Lanjut Kunjungan Rumah',
  desaList: 'Daftar Desa / Kelurahan',
};

export const FIELD_TYPE_LABELS: Record<CustomFeatureFieldType, string> = {
  text: 'Teks Singkat',
  number: 'Angka',
  date: 'Tanggal',
  select: 'Pilihan Dropdown',
  textarea: 'Teks Panjang / Catatan',
  checkbox: 'Centang (Ya/Tidak)',
};

export const TARGET_ROLE_LABELS: Record<FeatureTargetRole, string> = {
  admin: 'Admin Promkes saja',
  kader: 'Kader Posyandu saja',
  semua: 'Admin & Kader',
};

// ===== MASTER OPTIONS CRUD =====

export function addMasterOptionAdmin(
  state: AppState,
  category: MasterOptionCategory,
  rawLabel: string,
  actor: string = 'admin'
): { ok: true; state: AppState } | { ok: false; error: string } {
  const label = rawLabel.trim();
  if (!label) {
    return { ok: false, error: 'Nama opsi tidak boleh kosong.' };
  }
  const current = state.masterOptions[category];
  if (current.some((item) => item.toLowerCase() === label.toLowerCase())) {
    return { ok: false, error: `Opsi "${label}" sudah tersedia.` };
  }

  const log = createAuditEntry(
    actor,
    'TAMBAH',
    'Master Opsi',
    category,
    `Menambahkan "${label}" ke menu ${MASTER_OPTION_LABELS[category]}.`
  );

  return {
    ok: true,
    state: {
      ...state,
      masterOptions: {
        ...state.masterOptions,
        [category]: [...current, label],
      },
      auditLogs: [log, ...state.auditLogs],
    },
  };
}

export function updateMasterOptionAdmin(
  state: AppState,
  category: MasterOptionCategory,
  oldLabel: string,
  rawNewLabel: string,
  actor: string = 'admin'
): { ok: true; state: AppState } | { ok: false; error: string } {
  const newLabel = rawNewLabel.trim();
  if (!newLabel) {
    return { ok: false, error: 'Nama opsi tidak boleh kosong.' };
  }
  const current = state.masterOptions[category];
  const idx = current.findIndex((item) => item === oldLabel);
  if (idx < 0) {
    return { ok: false, error: 'Opsi yang akan diubah tidak ditemukan.' };
  }
  if (
    current.some(
      (item, i) => i !== idx && item.toLowerCase() === newLabel.toLowerCase()
    )
  ) {
    return { ok: false, error: `Opsi "${newLabel}" sudah digunakan.` };
  }

  const nextItems = current.map((item, i) => (i === idx ? newLabel : item));
  const log = createAuditEntry(
    actor,
    'UBAH',
    'Master Opsi',
    category,
    `Mengubah "${oldLabel}" menjadi "${newLabel}" pada ${MASTER_OPTION_LABELS[category]}.`
  );

  return {
    ok: true,
    state: {
      ...state,
      masterOptions: {
        ...state.masterOptions,
        [category]: nextItems,
      },
      auditLogs: [log, ...state.auditLogs],
    },
  };
}

export function deleteMasterOptionAdmin(
  state: AppState,
  category: MasterOptionCategory,
  label: string,
  actor: string = 'admin'
): { ok: true; state: AppState } | { ok: false; error: string } {
  const current = state.masterOptions[category];
  if (!current.includes(label)) {
    return { ok: false, error: 'Opsi tidak ditemukan.' };
  }
  if (current.length <= 1) {
    return {
      ok: false,
      error: `Minimal harus tersisa 1 opsi pada ${MASTER_OPTION_LABELS[category]}.`,
    };
  }

  const log = createAuditEntry(
    actor,
    'HAPUS',
    'Master Opsi',
    category,
    `Menghapus opsi "${label}" dari ${MASTER_OPTION_LABELS[category]}.`
  );

  return {
    ok: true,
    state: {
      ...state,
      masterOptions: {
        ...state.masterOptions,
        [category]: current.filter((item) => item !== label),
      },
      auditLogs: [log, ...state.auditLogs],
    },
  };
}

// ===== BUILT-IN MENU CONFIG =====

export function updateBuiltinMenuAdmin(
  state: AppState,
  key: BuiltinMenuKey,
  updates: Partial<Pick<BuiltinMenuConfig, 'label' | 'visible'>>,
  actor: string = 'admin'
): { ok: true; state: AppState } | { ok: false; error: string } {
  const existing = state.builtinMenus.find((m) => m.key === key);
  if (!existing) {
    return { ok: false, error: 'Menu tidak ditemukan.' };
  }

  const nextLabel =
    updates.label !== undefined ? updates.label.trim() : existing.label;
  if (!nextLabel) {
    return { ok: false, error: 'Nama label menu wajib diisi.' };
  }
  if (key === 'audit' && updates.visible === false) {
    return {
      ok: false,
      error: 'Menu Panel Audit & CRUD tidak dapat disembunyikan agar Admin tetap memiliki akses pengaturan.',
    };
  }

  const nextVisible =
    updates.visible !== undefined ? updates.visible : existing.visible;

  const log = createAuditEntry(
    actor,
    'PENGATURAN',
    'Menu & Fitur',
    key,
    `Memperbarui menu bawaan "${nextLabel}" (${nextVisible ? 'Tampil' : 'Disembunyikan'}).`
  );

  return {
    ok: true,
    state: {
      ...state,
      builtinMenus: state.builtinMenus.map((m) =>
        m.key === key ? { ...m, label: nextLabel, visible: nextVisible } : m
      ),
      auditLogs: [log, ...state.auditLogs],
    },
  };
}

export function reorderBuiltinMenuAdmin(
  state: AppState,
  key: BuiltinMenuKey,
  direction: 'up' | 'down',
  actor: string = 'admin'
): AppState {
  const sorted = [...state.builtinMenus].sort((a, b) => a.order - b.order);
  const idx = sorted.findIndex((m) => m.key === key);
  if (idx < 0) return state;
  const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= sorted.length) return state;

  const next = [...sorted];
  const temp = next[idx];
  next[idx] = next[swapIdx];
  next[swapIdx] = temp;

  const reindexed = next.map((item, i) => ({ ...item, order: i + 1 }));
  const log = createAuditEntry(
    actor,
    'PENGATURAN',
    'Menu & Fitur',
    key,
    `Mengubah urutan menu "${temp.label}" ke posisi ${swapIdx + 1}.`
  );

  return {
    ...state,
    builtinMenus: reindexed,
    auditLogs: [log, ...state.auditLogs],
  };
}

// ===== CUSTOM FEATURES (MODULE BUILDER) CRUD =====

export interface CustomFeatureInput {
  namaMenu: string;
  deskripsi: string;
  targetRole: FeatureTargetRole;
  aktif: boolean;
  urutan?: number;
  fields: CustomFeatureField[];
}

function normalizeFeatureFields(
  fields: CustomFeatureField[]
): { ok: true; fields: CustomFeatureField[] } | { ok: false; error: string } {
  if (!Array.isArray(fields) || fields.length === 0) {
    return {
      ok: false,
      error: 'Tambahkan minimal 1 kolom / isian untuk fitur baru ini.',
    };
  }
  const seenIds = new Set<string>();
  const cleaned: CustomFeatureField[] = [];
  for (let i = 0; i < fields.length; i += 1) {
    const f = fields[i];
    const label = f.label.trim();
    if (!label) {
      return {
        ok: false,
        error: `Nama kolom ke-${i + 1} wajib diisi.`,
      };
    }
    const baseId =
      f.id.trim() ||
      label
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '') ||
      `field_${i + 1}`;
    let finalId = baseId;
    let suffix = 2;
    while (seenIds.has(finalId)) {
      finalId = `${baseId}_${suffix}`;
      suffix += 1;
    }
    seenIds.add(finalId);

    const options =
      f.type === 'select'
        ? (f.options ?? []).map((o) => o.trim()).filter(Boolean)
        : undefined;
    if (f.type === 'select' && (!options || options.length === 0)) {
      return {
        ok: false,
        error: `Kolom pilihan dropdown "${label}" wajib memiliki minimal 1 opsi (pisahkan dengan koma).`,
      };
    }

    cleaned.push({
      id: finalId,
      label,
      type: f.type,
      required: Boolean(f.required),
      options,
    });
  }
  return { ok: true, fields: cleaned };
}

export function addCustomFeatureAdmin(
  state: AppState,
  input: CustomFeatureInput,
  actor: string = 'admin'
): { ok: true; state: AppState; feature: CustomFeature } | { ok: false; error: string } {
  const namaMenu = input.namaMenu.trim();
  if (!namaMenu) {
    return { ok: false, error: 'Nama menu / fitur baru wajib diisi.' };
  }
  if (
    state.customFeatures.some(
      (f) => f.namaMenu.toLowerCase() === namaMenu.toLowerCase()
    )
  ) {
    return { ok: false, error: `Fitur dengan nama "${namaMenu}" sudah ada.` };
  }

  const fieldsRes = normalizeFeatureFields(input.fields);
  if (!fieldsRes.ok) {
    return { ok: false, error: fieldsRes.error };
  }

  const now = new Date().toISOString();
  const nextOrder =
    input.urutan && input.urutan > 0
      ? input.urutan
      : state.customFeatures.length + 1;

  const feature: CustomFeature = {
    id: `feat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    namaMenu,
    deskripsi: input.deskripsi.trim() || `Modul pencatatan ${namaMenu}.`,
    targetRole: input.targetRole,
    aktif: input.aktif,
    urutan: nextOrder,
    fields: fieldsRes.fields,
    records: [],
    createdAt: now,
    updatedAt: now,
  };

  const log = createAuditEntry(
    actor,
    'TAMBAH',
    'Menu & Fitur',
    feature.id,
    `Menambahkan fitur baru "${feature.namaMenu}" (${feature.fields.length} kolom, akses: ${TARGET_ROLE_LABELS[feature.targetRole]}).`,
    now
  );

  return {
    ok: true,
    feature,
    state: {
      ...state,
      customFeatures: [...state.customFeatures, feature],
      auditLogs: [log, ...state.auditLogs],
    },
  };
}

export function updateCustomFeatureAdmin(
  state: AppState,
  featureId: string,
  input: CustomFeatureInput,
  actor: string = 'admin'
): { ok: true; state: AppState } | { ok: false; error: string } {
  const existing = state.customFeatures.find((f) => f.id === featureId);
  if (!existing) {
    return { ok: false, error: 'Fitur yang akan diubah tidak ditemukan.' };
  }
  const namaMenu = input.namaMenu.trim();
  if (!namaMenu) {
    return { ok: false, error: 'Nama menu / fitur wajib diisi.' };
  }
  if (
    state.customFeatures.some(
      (f) =>
        f.id !== featureId &&
        f.namaMenu.toLowerCase() === namaMenu.toLowerCase()
    )
  ) {
    return { ok: false, error: `Fitur dengan nama "${namaMenu}" sudah ada.` };
  }

  const fieldsRes = normalizeFeatureFields(input.fields);
  if (!fieldsRes.ok) {
    return { ok: false, error: fieldsRes.error };
  }

  const now = new Date().toISOString();
  const updated: CustomFeature = {
    ...existing,
    namaMenu,
    deskripsi: input.deskripsi.trim() || existing.deskripsi,
    targetRole: input.targetRole,
    aktif: input.aktif,
    urutan:
      input.urutan && input.urutan > 0 ? input.urutan : existing.urutan,
    fields: fieldsRes.fields,
    updatedAt: now,
  };

  const log = createAuditEntry(
    actor,
    'UBAH',
    'Menu & Fitur',
    featureId,
    `Memperbarui fitur "${updated.namaMenu}" (${updated.aktif ? 'Aktif' : 'Nonaktif'}, ${updated.fields.length} kolom).`,
    now
  );

  return {
    ok: true,
    state: {
      ...state,
      customFeatures: state.customFeatures.map((f) =>
        f.id === featureId ? updated : f
      ),
      auditLogs: [log, ...state.auditLogs],
    },
  };
}

export function deleteCustomFeatureAdmin(
  state: AppState,
  featureId: string,
  actor: string = 'admin'
): { ok: true; state: AppState } | { ok: false; error: string } {
  const existing = state.customFeatures.find((f) => f.id === featureId);
  if (!existing) {
    return { ok: false, error: 'Fitur tidak ditemukan.' };
  }

  const log = createAuditEntry(
    actor,
    'HAPUS',
    'Menu & Fitur',
    featureId,
    `Menghapus fitur "${existing.namaMenu}" beserta ${existing.records.length} data di dalamnya.`
  );

  return {
    ok: true,
    state: {
      ...state,
      customFeatures: state.customFeatures.filter((f) => f.id !== featureId),
      auditLogs: [log, ...state.auditLogs],
    },
  };
}

// ===== CUSTOM FEATURE RECORDS CRUD =====

export function upsertCustomFeatureRecordAdmin(
  state: AppState,
  featureId: string,
  recordInput: {
    id?: string;
    posyanduId?: string;
    values: Record<string, CustomFeatureValue>;
    fotoDataUrl?: string;
    fotoLabel?: string;
  },
  mode: 'create' | 'edit',
  actor: string = 'admin'
): { ok: true; state: AppState; record: CustomFeatureRecord } | { ok: false; error: string } {
  const feature = state.customFeatures.find((f) => f.id === featureId);
  if (!feature) {
    return { ok: false, error: 'Fitur tidak ditemukan.' };
  }

  const normalizedValues: Record<string, CustomFeatureValue> = {};
  for (const field of feature.fields) {
    const raw = recordInput.values[field.id];
    if (field.type === 'checkbox') {
      normalizedValues[field.id] = Boolean(raw);
      continue;
    }
    if (field.type === 'number') {
      const hasVal = raw !== undefined && raw !== null && String(raw).trim() !== '';
      if (field.required && !hasVal) {
        return { ok: false, error: `Kolom "${field.label}" wajib diisi.` };
      }
      if (hasVal) {
        const parsed = Number(raw);
        if (!Number.isFinite(parsed)) {
          return { ok: false, error: `Kolom "${field.label}" harus berupa angka.` };
        }
        normalizedValues[field.id] = parsed;
      } else {
        normalizedValues[field.id] = '';
      }
      continue;
    }
    const textVal = raw !== undefined && raw !== null ? String(raw).trim() : '';
    if (field.required && !textVal) {
      return { ok: false, error: `Kolom "${field.label}" wajib diisi.` };
    }
    normalizedValues[field.id] = textVal;
  }

  const now = new Date().toISOString();
  let nextRecords: CustomFeatureRecord[];
  let savedRecord: CustomFeatureRecord;

  if (mode === 'edit') {
    if (!recordInput.id) {
      return { ok: false, error: 'ID data tidak valid untuk diperbarui.' };
    }
    const existing = feature.records.find((r) => r.id === recordInput.id);
    if (!existing) {
      return { ok: false, error: 'Data yang akan diubah tidak ditemukan.' };
    }
    savedRecord = {
      ...existing,
      posyanduId: recordInput.posyanduId || undefined,
      values: normalizedValues,
      fotoDataUrl: recordInput.fotoDataUrl || undefined,
      fotoLabel: recordInput.fotoDataUrl ? recordInput.fotoLabel || 'dokumentasi.jpg' : undefined,
      updatedAt: now,
    };
    nextRecords = feature.records.map((r) =>
      r.id === savedRecord.id ? savedRecord : r
    );
  } else {
    savedRecord = {
      id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      posyanduId: recordInput.posyanduId || undefined,
      values: normalizedValues,
      fotoDataUrl: recordInput.fotoDataUrl || undefined,
      fotoLabel: recordInput.fotoDataUrl ? recordInput.fotoLabel || 'dokumentasi.jpg' : undefined,
      createdAt: now,
      updatedAt: now,
    };
    nextRecords = [savedRecord, ...feature.records];
  }

  const log = createAuditEntry(
    actor,
    mode === 'create' ? 'TAMBAH' : 'UBAH',
    'Data Fitur',
    savedRecord.id,
    `${mode === 'create' ? 'Menambahkan' : 'Memperbarui'} data pada fitur "${feature.namaMenu}".`,
    now
  );

  return {
    ok: true,
    record: savedRecord,
    state: {
      ...state,
      customFeatures: state.customFeatures.map((f) =>
        f.id === featureId ? { ...f, records: nextRecords, updatedAt: now } : f
      ),
      auditLogs: [log, ...state.auditLogs],
    },
  };
}

export function deleteCustomFeatureRecordAdmin(
  state: AppState,
  featureId: string,
  recordId: string,
  actor: string = 'admin'
): { ok: true; state: AppState } | { ok: false; error: string } {
  const feature = state.customFeatures.find((f) => f.id === featureId);
  if (!feature) {
    return { ok: false, error: 'Fitur tidak ditemukan.' };
  }
  const existing = feature.records.find((r) => r.id === recordId);
  if (!existing) {
    return { ok: false, error: 'Data tidak ditemukan.' };
  }

  const now = new Date().toISOString();
  const log = createAuditEntry(
    actor,
    'HAPUS',
    'Data Fitur',
    recordId,
    `Menghapus 1 data dari fitur "${feature.namaMenu}".`,
    now
  );

  return {
    ok: true,
    state: {
      ...state,
      customFeatures: state.customFeatures.map((f) =>
        f.id === featureId
          ? {
              ...f,
              records: f.records.filter((r) => r.id !== recordId),
              updatedAt: now,
            }
          : f
      ),
      auditLogs: [log, ...state.auditLogs],
    },
  };
}

// ===== USER ACCOUNTS CRUD =====

export interface AccountFormInput {
  username: string;
  displayName: string;
  accountType: UserRole;
  password: string; // required on create, optional (leave empty to keep) on edit
  aktif: boolean;
}

export async function addAccountAdmin(
  state: AppState,
  input: AccountFormInput,
  actor: string = 'admin'
): Promise<
  { ok: true; state: AppState; account: UserAccount } | { ok: false; error: string }
> {
  const username = input.username.trim().toLowerCase();
  const displayName = input.displayName.trim();
  if (!username || !/^[a-z0-9._-]+$/.test(username)) {
    return {
      ok: false,
      error: 'Username hanya boleh berisi huruf kecil, angka, titik, garis bawah, atau strip.',
    };
  }
  if (!displayName) {
    return { ok: false, error: 'Nama tampilan pengguna wajib diisi.' };
  }
  if (input.password.length < 4) {
    return { ok: false, error: 'Password minimal 4 karakter.' };
  }
  if (state.accounts.some((a) => a.username.toLowerCase() === username)) {
    return { ok: false, error: `Username "${username}" sudah terdaftar.` };
  }

  const passwordSha256 = await sha256Hex(input.password);
  const now = new Date().toISOString();
  const account: UserAccount = {
    id: `acc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    username,
    displayName,
    accountType: input.accountType,
    passwordSha256,
    aktif: input.aktif,
    createdAt: now,
  };

  const log = createAuditEntry(
    actor,
    'TAMBAH',
    'Akun',
    account.id,
    `Menambahkan akun "${account.username}" (${account.accountType === 'admin' ? 'Admin' : 'Kader'}).`,
    now
  );

  return {
    ok: true,
    account,
    state: {
      ...state,
      accounts: [...state.accounts, account],
      auditLogs: [log, ...state.auditLogs],
    },
  };
}

export async function updateAccountAdmin(
  state: AppState,
  accountId: string,
  input: AccountFormInput,
  actor: string = 'admin'
): Promise<{ ok: true; state: AppState } | { ok: false; error: string }> {
  const existing = state.accounts.find((a) => a.id === accountId);
  if (!existing) {
    return { ok: false, error: 'Akun tidak ditemukan.' };
  }
  const username = input.username.trim().toLowerCase();
  const displayName = input.displayName.trim();
  if (!username || !/^[a-z0-9._-]+$/.test(username)) {
    return {
      ok: false,
      error: 'Username hanya boleh berisi huruf kecil, angka, titik, garis bawah, atau strip.',
    };
  }
  if (!displayName) {
    return { ok: false, error: 'Nama tampilan pengguna wajib diisi.' };
  }
  if (
    state.accounts.some(
      (a) => a.id !== accountId && a.username.toLowerCase() === username
    )
  ) {
    return { ok: false, error: `Username "${username}" sudah digunakan akun lain.` };
  }
  if (input.password && input.password.length < 4) {
    return { ok: false, error: 'Password baru minimal 4 karakter.' };
  }

  // Prevent disabling/demoting the last active admin
  const remainingActiveAdmins = state.accounts.filter(
    (a) => a.id !== accountId && a.accountType === 'admin' && a.aktif
  );
  if (
    existing.accountType === 'admin' &&
    (input.accountType !== 'admin' || !input.aktif) &&
    remainingActiveAdmins.length === 0
  ) {
    return {
      ok: false,
      error: 'Minimal harus ada 1 akun Admin yang aktif.',
    };
  }

  const passwordSha256 = input.password
    ? await sha256Hex(input.password)
    : existing.passwordSha256;

  const updated: UserAccount = {
    ...existing,
    username,
    displayName,
    accountType: input.accountType,
    passwordSha256,
    aktif: input.aktif,
  };

  const log = createAuditEntry(
    actor,
    'UBAH',
    'Akun',
    accountId,
    `Memperbarui akun "${updated.username}" (${updated.accountType === 'admin' ? 'Admin' : 'Kader'}, ${updated.aktif ? 'Aktif' : 'Nonaktif'}${input.password ? ', password direset' : ''}).`
  );

  return {
    ok: true,
    state: {
      ...state,
      accounts: state.accounts.map((a) => (a.id === accountId ? updated : a)),
      auditLogs: [log, ...state.auditLogs],
    },
  };
}

export function deleteAccountAdmin(
  state: AppState,
  accountId: string,
  currentUsername: string,
  actor: string = 'admin'
): { ok: true; state: AppState } | { ok: false; error: string } {
  const existing = state.accounts.find((a) => a.id === accountId);
  if (!existing) {
    return { ok: false, error: 'Akun tidak ditemukan.' };
  }
  if (existing.username.toLowerCase() === currentUsername.toLowerCase()) {
    return {
      ok: false,
      error: 'Tidak dapat menghapus akun yang sedang digunakan saat ini.',
    };
  }
  const remainingActiveAdmins = state.accounts.filter(
    (a) => a.id !== accountId && a.accountType === 'admin' && a.aktif
  );
  if (existing.accountType === 'admin' && remainingActiveAdmins.length === 0) {
    return {
      ok: false,
      error: 'Minimal harus ada 1 akun Admin aktif tersisa.',
    };
  }

  const log = createAuditEntry(
    actor,
    'HAPUS',
    'Akun',
    accountId,
    `Menghapus akun "${existing.username}" (${existing.accountType === 'admin' ? 'Admin' : 'Kader'}).`
  );

  return {
    ok: true,
    state: {
      ...state,
      accounts: state.accounts.filter((a) => a.id !== accountId),
      auditLogs: [log, ...state.auditLogs],
    },
  };
}

export const PDG_FEATURE_ID = 'feat-penyuluhan-dalam-gedung';
export const PDG_DEFAULT_DESCRIPTION =
  'Pencatatan kegiatan penyuluhan dan edukasi kesehatan di dalam gedung Puskesmas yang lokasinya terbagi atas Klaster 2 dan Klaster 3 (khusus Admin Promkes).';
export const PDG_LOCATION_LABEL = 'Lokasi (Dalam Gedung Puskesmas)';
export const PDG_LOCATION_OPTIONS = ['Klaster 2', 'Klaster 3'] as const;

export function mapLegacyPdgLocation(value: unknown): 'Klaster 2' | 'Klaster 3' {
  if (value === 'Klaster 3') return 'Klaster 3';
  if (value === 'Klaster 2') return 'Klaster 2';
  const normalized = String(value ?? '').toLowerCase();
  if (
    normalized.includes('klaster 3') ||
    normalized.includes('umum') ||
    normalized.includes('lansia') ||
    normalized.includes('dewasa') ||
    normalized.includes('produktif')
  ) {
    return 'Klaster 3';
  }
  return 'Klaster 2';
}

export function normalizePenyuluhanDalamGedungFeature(
  feature: CustomFeature
): CustomFeature {
  if (feature.id !== PDG_FEATURE_ID) return feature;

  const updatedFields = feature.fields.map((field) =>
    field.id === 'unit_lokasi'
      ? {
          ...field,
          label: PDG_LOCATION_LABEL,
          type: 'select' as const,
          required: true,
          options: [...PDG_LOCATION_OPTIONS],
        }
      : field
  );

  const hasUnitLokasi = updatedFields.some((f) => f.id === 'unit_lokasi');
  const finalFields = hasUnitLokasi
    ? updatedFields
    : [
        ...updatedFields,
        {
          id: 'unit_lokasi',
          label: PDG_LOCATION_LABEL,
          type: 'select' as const,
          required: true,
          options: [...PDG_LOCATION_OPTIONS],
        },
      ];

  const updatedRecords = feature.records.map((rec) => ({
    ...rec,
    values: {
      ...rec.values,
      unit_lokasi: mapLegacyPdgLocation(rec.values.unit_lokasi),
    },
  }));

  return {
    ...feature,
    deskripsi: PDG_DEFAULT_DESCRIPTION,
    fields: finalFields,
    records: updatedRecords,
  };
}


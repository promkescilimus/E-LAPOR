import type {
  AppState,
  AuditActionType,
  AuditEntityType,
  AuditLogEntry,
  ClusterKey,
  HariBukaReport,
  KaderMember,
  KaderTingkatan,
  KunjunganRumahReport,
  Posyandu,
  PosyanduStrata,
  PuskesmasSettings,
  ReportStatus,
} from '../types/posyandu';
import { validateAllClusters } from './posyanduLogic';

export interface PosyanduFormInput {
  nomorUrut?: number;
  nama: string;
  desa: string;
  kecamatan: string;
  kabupaten: string;
  provinsi: string;
  puskesmas: string;
  noRegPuskesmas: string;
  statusKriteria: 'MEMENUHI' | 'BELUM MEMENUHI';
  strata: PosyanduStrata;
  jumlahKaderTerdaftar: number;
  namaKetuaKader: string;
  defaultSasaran: Record<ClusterKey, number>;
}

export function createAuditEntry(
  actor: string,
  action: AuditActionType,
  entity: AuditEntityType,
  targetId: string,
  summary: string,
  timestamp: string = new Date().toISOString()
): AuditLogEntry {
  return {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp,
    actor,
    action,
    entity,
    targetId,
    summary,
  };
}

export function getNextPosyanduNumber(posyandus: Posyandu[]): number {
  if (posyandus.length === 0) return 1;
  return Math.max(...posyandus.map((p) => p.nomorUrut)) + 1;
}

export function addPosyanduAdmin(
  state: AppState,
  input: PosyanduFormInput,
  actor: string = 'admin'
): { ok: true; state: AppState; posyandu: Posyandu } | { ok: false; error: string } {
  const nama = input.nama.trim();
  const desa = input.desa.trim();
  const namaKetuaKader = input.namaKetuaKader.trim();
  if (!nama || !desa) {
    return {
      ok: false,
      error: 'Nama Posyandu dan Desa/Kelurahan wajib diisi.',
    };
  }
  if (input.jumlahKaderTerdaftar < 1) {
    return {
      ok: false,
      error: 'Jumlah kader terdaftar minimal 1 orang.',
    };
  }

  const nextNo =
    input.nomorUrut && input.nomorUrut > 0
      ? input.nomorUrut
      : getNextPosyanduNumber(state.posyandus);

  const posyandu: Posyandu = {
    id: `pyd-${Date.now()}`,
    nomorUrut: nextNo,
    nama,
    desa,
    kecamatan: input.kecamatan.trim() || state.puskesmasSettings.kecamatan,
    kabupaten: input.kabupaten.trim() || state.puskesmasSettings.kabupaten,
    provinsi: input.provinsi.trim() || state.puskesmasSettings.provinsi,
    puskesmas: input.puskesmas.trim() || state.puskesmasSettings.puskesmas,
    noRegPuskesmas:
      input.noRegPuskesmas.trim() || state.puskesmasSettings.noRegistrasi,
    statusKriteria: input.statusKriteria,
    strata: input.strata,
    jumlahKaderTerdaftar: input.jumlahKaderTerdaftar,
    namaKetuaKader: namaKetuaKader || 'Belum Diisi',
    defaultSasaran: { ...input.defaultSasaran },
  };

  const log = createAuditEntry(
    actor,
    'TAMBAH',
    'Posyandu',
    posyandu.id,
    `Menambahkan Posyandu #${posyandu.nomorUrut} ${posyandu.nama} (${posyandu.desa}, Strata ${posyandu.strata}).`
  );

  return {
    ok: true,
    posyandu,
    state: {
      ...state,
      posyandus: [...state.posyandus, posyandu],
      auditLogs: [log, ...state.auditLogs],
    },
  };
}

export function updatePosyanduAdmin(
  state: AppState,
  posyanduId: string,
  input: PosyanduFormInput,
  actor: string = 'admin'
): { ok: true; state: AppState } | { ok: false; error: string } {
  const existing = state.posyandus.find((p) => p.id === posyanduId);
  if (!existing) {
    return { ok: false, error: 'Data Posyandu tidak ditemukan.' };
  }
  const nama = input.nama.trim();
  const desa = input.desa.trim();
  if (!nama || !desa) {
    return {
      ok: false,
      error: 'Nama Posyandu dan Desa/Kelurahan wajib diisi.',
    };
  }
  if (input.jumlahKaderTerdaftar < 1) {
    return {
      ok: false,
      error: 'Jumlah kader terdaftar minimal 1 orang.',
    };
  }

  const updated: Posyandu = {
    ...existing,
    nomorUrut:
      input.nomorUrut && input.nomorUrut > 0
        ? input.nomorUrut
        : existing.nomorUrut,
    nama,
    desa,
    kecamatan: input.kecamatan.trim() || existing.kecamatan,
    kabupaten: input.kabupaten.trim() || existing.kabupaten,
    provinsi: input.provinsi.trim() || existing.provinsi,
    puskesmas: input.puskesmas.trim() || existing.puskesmas,
    noRegPuskesmas: input.noRegPuskesmas.trim() || existing.noRegPuskesmas,
    statusKriteria: input.statusKriteria,
    strata: input.strata,
    jumlahKaderTerdaftar: input.jumlahKaderTerdaftar,
    namaKetuaKader: input.namaKetuaKader.trim() || existing.namaKetuaKader,
    defaultSasaran: { ...input.defaultSasaran },
  };

  const log = createAuditEntry(
    actor,
    'UBAH',
    'Posyandu',
    posyanduId,
    `Memperbarui data Posyandu #${updated.nomorUrut} ${updated.nama} (${updated.desa}, Strata ${updated.strata}, ${updated.jumlahKaderTerdaftar} kader).`
  );

  return {
    ok: true,
    state: {
      ...state,
      posyandus: state.posyandus.map((p) => (p.id === posyanduId ? updated : p)),
      auditLogs: [log, ...state.auditLogs],
    },
  };
}

export function deletePosyanduAdmin(
  state: AppState,
  posyanduId: string,
  actor: string = 'admin'
): { ok: true; state: AppState } | { ok: false; error: string } {
  const existing = state.posyandus.find((p) => p.id === posyanduId);
  if (!existing) {
    return { ok: false, error: 'Data Posyandu tidak ditemukan.' };
  }
  if (state.posyandus.length <= 1) {
    return {
      ok: false,
      error: 'Minimal harus ada 1 Posyandu tersisa dalam sistem.',
    };
  }

  const nextPosyandus = state.posyandus.filter((p) => p.id !== posyanduId);
  const nextDrafts = { ...state.draftHariBuka };
  delete nextDrafts[posyanduId];

  const nextActivePosyanduId =
    state.activePosyanduId === posyanduId
      ? nextPosyandus[0].id
      : state.activePosyanduId;

  const log = createAuditEntry(
    actor,
    'HAPUS',
    'Posyandu',
    posyanduId,
    `Menghapus Posyandu #${existing.nomorUrut} ${existing.nama} (${existing.desa}) beserta laporan terkait.`
  );

  return {
    ok: true,
    state: {
      ...state,
      activePosyanduId: nextActivePosyanduId,
      posyandus: nextPosyandus,
      kaders: state.kaders.filter((k) => k.posyanduId !== posyanduId),
      hariBukaReports: state.hariBukaReports.filter(
        (r) => r.posyanduId !== posyanduId
      ),
      kunjunganRumahReports: state.kunjunganRumahReports.filter(
        (v) => v.posyanduId !== posyanduId
      ),
      draftHariBuka: nextDrafts,
      auditLogs: [log, ...state.auditLogs],
    },
  };
}

export function verifyHariBukaReportAdmin(
  state: AppState,
  reportId: string,
  status: ReportStatus,
  catatanAdmin: string,
  actor: string = 'admin'
): AppState {
  const target = state.hariBukaReports.find((r) => r.id === reportId);
  const posyandu = target
    ? state.posyandus.find((p) => p.id === target.posyanduId)
    : undefined;
  const now = new Date().toISOString();
  const verifikatorName = `${state.puskesmasSettings.petugasPromkes} (Admin Promkes)`;

  const log = createAuditEntry(
    actor,
    'VERIFIKASI',
    'Laporan Hari Buka',
    reportId,
    `${
      status === 'Sudah Diverifikasi'
        ? 'Menyetujui'
        : status === 'Perlu Revisi'
          ? 'Mengembalikan untuk revisi'
          : 'Memperbarui status'
    } laporan ${posyandu?.nama ?? target?.posyanduId ?? reportId} periode ${target?.bulanKey ?? '-'}.`,
    now
  );

  return {
    ...state,
    hariBukaReports: state.hariBukaReports.map((r) =>
      r.id === reportId
        ? {
            ...r,
            status,
            catatanAdmin,
            namaVerifikator: verifikatorName,
            verifiedAt: now,
            updatedAt: now,
          }
        : r
    ),
    auditLogs: [log, ...state.auditLogs],
  };
}

export function upsertHariBukaReportAdmin(
  state: AppState,
  report: HariBukaReport,
  mode: 'create' | 'edit',
  actor: string = 'admin'
): { ok: true; state: AppState } | { ok: false; error: string } {
  if (!report.posyanduId || !report.bulanKey || !report.tanggalKegiatan) {
    return {
      ok: false,
      error: 'Posyandu, periode bulan, dan tanggal kegiatan wajib diisi.',
    };
  }
  if (!validateAllClusters(report.clusters)) {
    return {
      ok: false,
      error:
        'Periksa angka klaster: hadir tidak boleh melebihi sasaran dan dirujuk tidak boleh melebihi hadir.',
    };
  }

  const posyandu = state.posyandus.find((p) => p.id === report.posyanduId);
  const now = new Date().toISOString();
  const normalized: HariBukaReport = {
    ...report,
    updatedAt: now,
    createdAt: report.createdAt || now,
    namaVerifikator:
      report.status !== 'Menunggu Verifikasi'
        ? report.namaVerifikator ||
          `${state.puskesmasSettings.petugasPromkes} (Admin Promkes)`
        : report.namaVerifikator,
    verifiedAt:
      report.status !== 'Menunggu Verifikasi'
        ? report.verifiedAt || now
        : undefined,
  };

  let nextReports: HariBukaReport[];
  if (mode === 'edit') {
    const idx = state.hariBukaReports.findIndex((r) => r.id === normalized.id);
    if (idx < 0) {
      return { ok: false, error: 'Laporan yang akan diubah tidak ditemukan.' };
    }
    nextReports = state.hariBukaReports.map((r) =>
      r.id === normalized.id ? normalized : r
    );
  } else {
    const existingSameMonth = state.hariBukaReports.findIndex(
      (r) =>
        r.posyanduId === normalized.posyanduId &&
        r.bulanKey === normalized.bulanKey
    );
    if (existingSameMonth >= 0) {
      return {
        ok: false,
        error: `Laporan ${posyandu?.nama ?? normalized.posyanduId} untuk bulan ${normalized.bulanKey} sudah ada. Gunakan tombol Ubah untuk mengeditnya.`,
      };
    }
    nextReports = [normalized, ...state.hariBukaReports];
  }

  const log = createAuditEntry(
    actor,
    mode === 'create' ? 'TAMBAH' : 'UBAH',
    'Laporan Hari Buka',
    normalized.id,
    `${mode === 'create' ? 'Menambahkan' : 'Mengubah'} laporan Hari Buka ${posyandu?.nama ?? normalized.posyanduId} periode ${normalized.bulanKey} (${normalized.status}).`,
    now
  );

  return {
    ok: true,
    state: {
      ...state,
      hariBukaReports: nextReports,
      auditLogs: [log, ...state.auditLogs],
    },
  };
}

export function deleteHariBukaReportAdmin(
  state: AppState,
  reportId: string,
  actor: string = 'admin'
): { ok: true; state: AppState } | { ok: false; error: string } {
  const existing = state.hariBukaReports.find((r) => r.id === reportId);
  if (!existing) {
    return { ok: false, error: 'Laporan Hari Buka tidak ditemukan.' };
  }
  const posyandu = state.posyandus.find((p) => p.id === existing.posyanduId);

  const log = createAuditEntry(
    actor,
    'HAPUS',
    'Laporan Hari Buka',
    reportId,
    `Menghapus laporan Hari Buka ${posyandu?.nama ?? existing.posyanduId} periode ${existing.bulanKey}.`
  );

  return {
    ok: true,
    state: {
      ...state,
      hariBukaReports: state.hariBukaReports.filter((r) => r.id !== reportId),
      auditLogs: [log, ...state.auditLogs],
    },
  };
}

export function upsertKunjunganRumahAdmin(
  state: AppState,
  visit: KunjunganRumahReport,
  mode: 'create' | 'edit',
  actor: string = 'admin'
): { ok: true; state: AppState } | { ok: false; error: string } {
  if (!visit.posyanduId || !visit.tanggalKunjungan || visit.jumlahRumah < 1) {
    return {
      ok: false,
      error: 'Posyandu, tanggal kunjungan, dan jumlah rumah (minimal 1) wajib diisi.',
    };
  }
  const posyandu = state.posyandus.find((p) => p.id === visit.posyanduId);

  const nextVisits =
    mode === 'edit'
      ? state.kunjunganRumahReports.map((v) => (v.id === visit.id ? visit : v))
      : [visit, ...state.kunjunganRumahReports];

  const log = createAuditEntry(
    actor,
    mode === 'create' ? 'TAMBAH' : 'UBAH',
    'Kunjungan Rumah',
    visit.id,
    `${mode === 'create' ? 'Menambahkan' : 'Mengubah'} kunjungan rumah ${posyandu?.nama ?? visit.posyanduId} (${visit.jumlahRumah} rumah, ${visit.tanggalKunjungan}).`
  );

  return {
    ok: true,
    state: {
      ...state,
      kunjunganRumahReports: nextVisits,
      auditLogs: [log, ...state.auditLogs],
    },
  };
}

export function deleteKunjunganRumahAdmin(
  state: AppState,
  visitId: string,
  actor: string = 'admin'
): { ok: true; state: AppState } | { ok: false; error: string } {
  const existing = state.kunjunganRumahReports.find((v) => v.id === visitId);
  if (!existing) {
    return { ok: false, error: 'Catatan kunjungan rumah tidak ditemukan.' };
  }
  const posyandu = state.posyandus.find((p) => p.id === existing.posyanduId);

  const log = createAuditEntry(
    actor,
    'HAPUS',
    'Kunjungan Rumah',
    visitId,
    `Menghapus catatan kunjungan rumah ${posyandu?.nama ?? existing.posyanduId} (${existing.tanggalKunjungan}).`
  );

  return {
    ok: true,
    state: {
      ...state,
      kunjunganRumahReports: state.kunjunganRumahReports.filter(
        (v) => v.id !== visitId
      ),
      auditLogs: [log, ...state.auditLogs],
    },
  };
}

export function deleteDraftAdmin(
  state: AppState,
  posyanduId: string,
  actor: string = 'admin'
): AppState {
  const posyandu = state.posyandus.find((p) => p.id === posyanduId);
  const nextDrafts = { ...state.draftHariBuka };
  delete nextDrafts[posyanduId];

  const log = createAuditEntry(
    actor,
    'HAPUS',
    'Draft',
    posyanduId,
    `Menghapus draft laporan sementara milik ${posyandu?.nama ?? posyanduId}.`
  );

  return {
    ...state,
    draftHariBuka: nextDrafts,
    auditLogs: [log, ...state.auditLogs],
  };
}

export function updatePuskesmasSettingsAdmin(
  state: AppState,
  settings: PuskesmasSettings,
  actor: string = 'admin'
): { ok: true; state: AppState } | { ok: false; error: string } {
  if (!settings.puskesmas.trim() || !settings.noRegistrasi.trim()) {
    return {
      ok: false,
      error: 'Nama Puskesmas dan Nomor Registrasi wajib diisi.',
    };
  }
  if (!/^\d{4}-\d{2}$/.test(settings.activeBulanKey)) {
    return {
      ok: false,
      error: 'Format periode bulan aktif harus YYYY-MM (contoh: 2026-12).',
    };
  }

  const normalized: PuskesmasSettings = {
    provinsi: settings.provinsi.trim(),
    kabupaten: settings.kabupaten.trim(),
    kecamatan: settings.kecamatan.trim(),
    puskesmas: settings.puskesmas.trim(),
    noRegistrasi: settings.noRegistrasi.trim(),
    kepalaPuskesmas: settings.kepalaPuskesmas.trim(),
    nipKepala: settings.nipKepala.trim(),
    petugasPromkes: settings.petugasPromkes.trim(),
    nipPromkes: settings.nipPromkes.trim(),
    activeBulanKey: settings.activeBulanKey.trim(),
  };

  const log = createAuditEntry(
    actor,
    'PENGATURAN',
    'Pengaturan Sistem',
    normalized.noRegistrasi,
    `Memperbarui pengaturan Puskesmas (${normalized.puskesmas}) & periode aktif ${normalized.activeBulanKey}.`
  );

  return {
    ok: true,
    state: {
      ...state,
      puskesmasSettings: normalized,
      auditLogs: [log, ...state.auditLogs],
    },
  };
}

export function clearAuditLogsAdmin(state: AppState): AppState {
  return {
    ...state,
    auditLogs: [],
  };
}

export interface KaderFormInput {
  nomorUrut?: number;
  nama: string;
  usia: number | null;
  jenisKelamin: 'P' | 'L';
  posyanduId: string;
  tingkatan: KaderTingkatan;
  pelatihan25Keterampilan: boolean;
}

export function getNextKaderNumber(kaders: KaderMember[]): number {
  if (kaders.length === 0) return 1;
  return Math.max(...kaders.map((k) => k.nomorUrut)) + 1;
}

function syncPosyanduCountForIds(
  posyandus: Posyandu[],
  kaders: KaderMember[],
  affectedIds: string[]
): Posyandu[] {
  const affectedSet = new Set(affectedIds);
  const countMap = new Map<string, number>();
  for (const k of kaders) {
    if (affectedSet.has(k.posyanduId)) {
      countMap.set(k.posyanduId, (countMap.get(k.posyanduId) ?? 0) + 1);
    }
  }
  return posyandus.map((p) =>
    affectedSet.has(p.id)
      ? { ...p, jumlahKaderTerdaftar: countMap.get(p.id) ?? 0 }
      : p
  );
}

export function addKaderAdmin(
  state: AppState,
  input: KaderFormInput,
  actor: string = 'admin'
): { ok: true; state: AppState; kader: KaderMember } | { ok: false; error: string } {
  const nama = input.nama.trim();
  if (!nama) {
    return { ok: false, error: 'Nama Kader wajib diisi.' };
  }
  const posyandu = state.posyandus.find((p) => p.id === input.posyanduId);
  if (!posyandu) {
    return { ok: false, error: 'Posyandu penugasan wajib dipilih.' };
  }
  if (input.usia !== null && (!Number.isFinite(input.usia) || input.usia < 15 || input.usia > 99)) {
    return { ok: false, error: 'Usia kader harus antara 15 hingga 99 tahun (atau kosongkan).' };
  }

  const nextNo =
    input.nomorUrut && input.nomorUrut > 0
      ? input.nomorUrut
      : getNextKaderNumber(state.kaders);

  const kader: KaderMember = {
    id: `kdr-${Date.now()}`,
    nomorUrut: nextNo,
    nama,
    usia: input.usia,
    jenisKelamin: input.jenisKelamin,
    posyanduId: posyandu.id,
    desa: posyandu.desa,
    tingkatan: input.tingkatan,
    pelatihan25Keterampilan: input.pelatihan25Keterampilan,
  };

  const nextKaders = [...state.kaders, kader];
  const nextPosyandus = syncPosyanduCountForIds(
    state.posyandus,
    nextKaders,
    [posyandu.id]
  );

  const log = createAuditEntry(
    actor,
    'TAMBAH',
    'Kader',
    kader.id,
    `Menambahkan kader #${kader.nomorUrut} ${kader.nama} (${kader.tingkatan}) ke ${posyandu.nama}.`
  );

  return {
    ok: true,
    kader,
    state: {
      ...state,
      posyandus: nextPosyandus,
      kaders: nextKaders,
      auditLogs: [log, ...state.auditLogs],
    },
  };
}

export function updateKaderAdmin(
  state: AppState,
  kaderId: string,
  input: KaderFormInput,
  actor: string = 'admin'
): { ok: true; state: AppState } | { ok: false; error: string } {
  const existing = state.kaders.find((k) => k.id === kaderId);
  if (!existing) {
    return { ok: false, error: 'Data Kader tidak ditemukan.' };
  }
  const nama = input.nama.trim();
  if (!nama) {
    return { ok: false, error: 'Nama Kader wajib diisi.' };
  }
  const posyandu = state.posyandus.find((p) => p.id === input.posyanduId);
  if (!posyandu) {
    return { ok: false, error: 'Posyandu penugasan wajib dipilih.' };
  }
  if (input.usia !== null && (!Number.isFinite(input.usia) || input.usia < 15 || input.usia > 99)) {
    return { ok: false, error: 'Usia kader harus antara 15 hingga 99 tahun (atau kosongkan).' };
  }

  const updated: KaderMember = {
    ...existing,
    nomorUrut:
      input.nomorUrut && input.nomorUrut > 0
        ? input.nomorUrut
        : existing.nomorUrut,
    nama,
    usia: input.usia,
    jenisKelamin: input.jenisKelamin,
    posyanduId: posyandu.id,
    desa: posyandu.desa,
    tingkatan: input.tingkatan,
    pelatihan25Keterampilan: input.pelatihan25Keterampilan,
  };

  const nextKaders = state.kaders.map((k) => (k.id === kaderId ? updated : k));
  const nextPosyandus = syncPosyanduCountForIds(state.posyandus, nextKaders, [
    existing.posyanduId,
    posyandu.id,
  ]);

  const log = createAuditEntry(
    actor,
    'UBAH',
    'Kader',
    kaderId,
    `Memperbarui data kader #${updated.nomorUrut} ${updated.nama} (${updated.tingkatan}, ${posyandu.nama}).`
  );

  return {
    ok: true,
    state: {
      ...state,
      posyandus: nextPosyandus,
      kaders: nextKaders,
      auditLogs: [log, ...state.auditLogs],
    },
  };
}

export function deleteKaderAdmin(
  state: AppState,
  kaderId: string,
  actor: string = 'admin'
): { ok: true; state: AppState } | { ok: false; error: string } {
  const existing = state.kaders.find((k) => k.id === kaderId);
  if (!existing) {
    return { ok: false, error: 'Data Kader tidak ditemukan.' };
  }

  const posyandu = state.posyandus.find((p) => p.id === existing.posyanduId);
  const nextKaders = state.kaders.filter((k) => k.id !== kaderId);
  const nextPosyandus = syncPosyanduCountForIds(state.posyandus, nextKaders, [
    existing.posyanduId,
  ]);

  const log = createAuditEntry(
    actor,
    'HAPUS',
    'Kader',
    kaderId,
    `Menghapus kader #${existing.nomorUrut} ${existing.nama} dari ${posyandu?.nama ?? existing.posyanduId}.`
  );

  return {
    ok: true,
    state: {
      ...state,
      posyandus: nextPosyandus,
      kaders: nextKaders,
      auditLogs: [log, ...state.auditLogs],
    },
  };
}


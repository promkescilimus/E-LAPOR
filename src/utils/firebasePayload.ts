import type {
  AppState,
  AuditLogEntry,
  CustomFeature,
  CustomFeatureRecord,
  HariBukaDraft,
  HariBukaReport,
  KaderMember,
  KunjunganRumahReport,
  LoginPageConfig,
  PhsFamilyRecord,
  Posyandu,
  UserAccount,
} from '../types/posyandu';

export const MAX_PHOTO_DATA_URL_LEN = 350000;

export function sanitizeDocId(rawId: string, fallbackPrefix = 'doc'): string {
  const cleaned = rawId
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 128);
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

export function clampStr(val: string | undefined | null, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

export function clampOptionalPhoto(
  dataUrl?: string,
  label?: string
): { fotoDataUrl?: string; fotoLabel?: string } {
  if (
    typeof dataUrl !== 'string' ||
    !dataUrl.trim() ||
    dataUrl.length > MAX_PHOTO_DATA_URL_LEN
  ) {
    return {};
  }
  return {
    fotoDataUrl: dataUrl,
    fotoLabel: clampStr(label || 'dokumentasi.jpg', 200),
  };
}

export function isValidBulanKey(val: string): boolean {
  return /^\d{4}-\d{2}$/.test(val);
}

export function buildAppSettingsPayload(state: AppState) {
  return {
    activePosyanduId: sanitizeDocId(
      state.activePosyanduId || state.posyandus[0]?.id || 'pyd-1',
      'pyd'
    ),
    puskesmasSettings: {
      provinsi: clampStr(state.puskesmasSettings.provinsi, 100),
      kabupaten: clampStr(state.puskesmasSettings.kabupaten, 100),
      kecamatan: clampStr(state.puskesmasSettings.kecamatan, 100),
      puskesmas: clampStr(state.puskesmasSettings.puskesmas, 150),
      noRegistrasi: clampStr(state.puskesmasSettings.noRegistrasi, 40),
      kepalaPuskesmas: clampStr(state.puskesmasSettings.kepalaPuskesmas, 150),
      nipKepala: clampStr(state.puskesmasSettings.nipKepala, 60),
      petugasPromkes: clampStr(state.puskesmasSettings.petugasPromkes, 150),
      nipPromkes: clampStr(state.puskesmasSettings.nipPromkes, 60),
      activeBulanKey: isValidBulanKey(state.puskesmasSettings.activeBulanKey)
        ? state.puskesmasSettings.activeBulanKey
        : '2026-12',
    },
    masterOptions: {
      topikPenyuluhan: state.masterOptions.topikPenyuluhan.slice(0, 100),
      sumberDana: state.masterOptions.sumberDana.slice(0, 100),
      tindakLanjut: state.masterOptions.tindakLanjut.slice(0, 100),
      desaList: state.masterOptions.desaList.slice(0, 100),
    },
    builtinMenus: state.builtinMenus.slice(0, 20).map((m) => ({
      key: m.key,
      label: clampStr(m.label, 80) || m.key,
      visible: Boolean(m.visible),
      order: Number.isFinite(m.order) ? m.order : 1,
    })),
  };
}

export function buildPublicLoginConfigPayload(cfg: LoginPageConfig) {
  const safeHero =
    typeof cfg.gambarInfoDataUrl === 'string' &&
    cfg.gambarInfoDataUrl.length <= MAX_PHOTO_DATA_URL_LEN
      ? cfg.gambarInfoDataUrl.trim()
      : '/src/assets/images/posyandu_kegiatan_melati2_1797429352238.jpg';

  return {
    namaAplikasi: clampStr(cfg.namaAplikasi, 120) || 'E-Lapor Posyandu Digital',
    teksTombolMasuk: clampStr(cfg.teksTombolMasuk, 60) || 'Masuk Aplikasi',
    tampilkanGrafikCapaian: Boolean(cfg.tampilkanGrafikCapaian),
    defaultPeriodeGrafik: cfg.defaultPeriodeGrafik,
    labelBagianGrafik:
      clampStr(cfg.labelBagianGrafik, 160) ||
      'Grafik Capaian & Dokumentasi per Kegiatan',
    tampilkanKpiPublik: Boolean(cfg.tampilkanKpiPublik),
    tampilkanGaleriDokumentasi: Boolean(cfg.tampilkanGaleriDokumentasi),
    hiddenActivityIds: cfg.hiddenActivityIds
      .filter((id) => typeof id === 'string' && id.trim().length > 0)
      .slice(0, 50),
    tampilkanPengumuman: Boolean(cfg.tampilkanPengumuman),
    pengumumanList: cfg.pengumumanList.slice(0, 50).map((item) => ({
      id: sanitizeDocId(item.id, 'info'),
      judul: clampStr(item.judul, 140),
      isi: clampStr(item.isi, 600),
      tanggal: clampStr(item.tanggal, 20) || '2026-12-15',
      aktif: Boolean(item.aktif),
    })),
    judulFormLogin: clampStr(cfg.judulFormLogin, 120) || 'Masuk ke Aplikasi',
    subjudulFormLogin: clampStr(cfg.subjudulFormLogin, 300),
    teksTombolSubmit: clampStr(cfg.teksTombolSubmit, 60) || 'Masuk',
    tampilkanPanelInfo: Boolean(cfg.tampilkanPanelInfo),
    labelKickerInfo: clampStr(cfg.labelKickerInfo, 120),
    judulPanelInfo:
      clampStr(cfg.judulPanelInfo, 160) ||
      'Pelaporan Posyandu & Promkes Lebih Mudah & Cepat',
    deskripsiPanelInfo: clampStr(cfg.deskripsiPanelInfo, 600),
    gambarInfoDataUrl: safeHero,
    gambarInfoLabel: clampStr(cfg.gambarInfoLabel, 200) || 'kegiatan_posyandu_ilp.jpg',
    captionGambarInfo: clampStr(cfg.captionGambarInfo, 200),
  };
}

export function buildPosyanduPayload(p: Posyandu) {
  const id = sanitizeDocId(p.id, 'pyd');
  return {
    id,
    nomorUrut: Math.max(1, Math.min(10000, Number(p.nomorUrut) || 1)),
    nama: clampStr(p.nama, 150) || 'Posyandu',
    desa: clampStr(p.desa, 120) || 'CILIMUS',
    kecamatan: clampStr(p.kecamatan, 100),
    kabupaten: clampStr(p.kabupaten, 100),
    provinsi: clampStr(p.provinsi, 100),
    puskesmas: clampStr(p.puskesmas, 150),
    noRegPuskesmas: clampStr(p.noRegPuskesmas, 40),
    statusKriteria: p.statusKriteria,
    strata: p.strata,
    jumlahKaderTerdaftar: Math.max(
      0,
      Math.min(500, Number(p.jumlahKaderTerdaftar) || 0)
    ),
    namaKetuaKader: clampStr(p.namaKetuaKader, 120),
    defaultSasaran: { ...p.defaultSasaran },
  };
}

export function buildKaderPayload(k: KaderMember) {
  const id = sanitizeDocId(k.id, 'kdr');
  return {
    id,
    nomorUrut: Math.max(1, Math.min(50000, Number(k.nomorUrut) || 1)),
    nama: clampStr(k.nama, 150) || 'Kader',
    usia:
      k.usia === null || k.usia === undefined
        ? null
        : Math.max(0, Math.min(130, Number(k.usia))),
    jenisKelamin: k.jenisKelamin,
    posyanduId: sanitizeDocId(k.posyanduId, 'pyd'),
    desa: clampStr(k.desa, 120) || 'CILIMUS',
    tingkatan: k.tingkatan,
    pelatihan25Keterampilan: Boolean(k.pelatihan25Keterampilan),
  };
}

export function buildHariBukaReportPayload(r: HariBukaReport) {
  const id = sanitizeDocId(r.id, 'rep');
  const photo = clampOptionalPhoto(r.fotoDataUrl, r.fotoLabel);
  return {
    id,
    posyanduId: sanitizeDocId(r.posyanduId, 'pyd'),
    bulanKey: isValidBulanKey(r.bulanKey) ? r.bulanKey : '2026-12',
    tanggalKegiatan: clampStr(r.tanggalKegiatan, 20),
    melayaniSemuaUsia: Boolean(r.melayaniSemuaUsia),
    kaderHadir: Math.max(0, Math.min(200, Number(r.kaderHadir) || 0)),
    clusters: { ...r.clusters },
    topikPenyuluhan: r.topikPenyuluhan.slice(0, 30),
    statusPmt: r.statusPmt,
    sumberDana: r.sumberDana.slice(0, 20),
    catatanKendala: clampStr(r.catatanKendala, 1000),
    ...(photo.fotoDataUrl ? photo : {}),
    status: r.status,
    catatanAdmin: clampStr(r.catatanAdmin, 1000),
    ...(r.namaVerifikator
      ? { namaVerifikator: clampStr(r.namaVerifikator, 150) }
      : {}),
    ...(r.verifiedAt ? { verifiedAt: clampStr(r.verifiedAt, 40) } : {}),
    ...(r.submittedByUid
      ? { submittedByUid: clampStr(r.submittedByUid, 128) }
      : {}),
    ...(r.submittedByName
      ? { submittedByName: clampStr(r.submittedByName, 120) }
      : {}),
    createdAt: clampStr(r.createdAt, 40) || new Date().toISOString(),
  };
}

export function buildKunjunganPayload(v: KunjunganRumahReport) {
  const id = sanitizeDocId(v.id, 'kr');
  const photo = clampOptionalPhoto(v.fotoDataUrl, v.fotoLabel);
  return {
    id,
    posyanduId: sanitizeDocId(v.posyanduId, 'pyd'),
    bulanKey: isValidBulanKey(v.bulanKey) ? v.bulanKey : '2026-12',
    tanggalKunjungan: clampStr(v.tanggalKunjungan, 20),
    jumlahRumah: Math.max(0, Math.min(10000, Number(v.jumlahRumah) || 0)),
    sasaranDikunjungi: { ...v.sasaranDikunjungi },
    tindakLanjut: v.tindakLanjut.slice(0, 30),
    ...(v.catatan !== undefined ? { catatan: clampStr(v.catatan, 1000) } : {}),
    ...(photo.fotoDataUrl ? photo : {}),
    ...(v.submittedByUid
      ? { submittedByUid: clampStr(v.submittedByUid, 128) }
      : {}),
    ...(v.submittedByName
      ? { submittedByName: clampStr(v.submittedByName, 120) }
      : {}),
    createdAt: clampStr(v.createdAt, 40) || new Date().toISOString(),
  };
}

export function buildPhsRecordPayload(p: PhsFamilyRecord) {
  const id = sanitizeDocId(p.id, 'phs');
  const photo = clampOptionalPhoto(p.fotoDataUrl, p.fotoLabel);
  return {
    id,
    posyanduId: sanitizeDocId(p.posyanduId, 'pyd'),
    bulanKey: isValidBulanKey(p.bulanKey) ? p.bulanKey : '2026-12',
    tanggalPendataan: clampStr(p.tanggalPendataan, 20),
    rt: clampStr(p.rt, 10),
    rw: clampStr(p.rw, 10),
    namaPosyandu: clampStr(p.namaPosyandu, 150),
    desa: clampStr(p.desa, 120),
    kecamatan: clampStr(p.kecamatan, 100),
    puskesmas: clampStr(p.puskesmas, 150),
    nomorUrutKk: clampStr(p.nomorUrutKk, 30),
    namaKepalaKeluarga: clampStr(p.namaKepalaKeluarga, 150) || 'Keluarga',
    anggotaRumahTangga: p.anggotaRumahTangga.slice(0, 30),
    ...(photo.fotoDataUrl ? photo : {}),
    ...(p.submittedByUid
      ? { submittedByUid: clampStr(p.submittedByUid, 128) }
      : {}),
    ...(p.submittedByName
      ? { submittedByName: clampStr(p.submittedByName, 120) }
      : {}),
    createdAt: clampStr(p.createdAt, 40) || new Date().toISOString(),
  };
}

export function buildCustomFeaturePayload(f: CustomFeature) {
  const id = sanitizeDocId(f.id, 'feat');
  return {
    id,
    namaMenu: clampStr(f.namaMenu, 120) || 'Menu',
    deskripsi: clampStr(f.deskripsi, 500),
    targetRole: f.targetRole,
    aktif: Boolean(f.aktif),
    urutan: Math.max(0, Math.min(500, Number(f.urutan) || 0)),
    fields: f.fields.slice(0, 40).map((fld) => ({
      id: sanitizeDocId(fld.id, 'field'),
      label: clampStr(fld.label, 120) || fld.id,
      type: fld.type,
      required: Boolean(fld.required),
      ...(Array.isArray(fld.options) && fld.options.length > 0
        ? { options: fld.options.slice(0, 40) }
        : {}),
    })),
    createdAt: clampStr(f.createdAt, 40) || new Date().toISOString(),
  };
}

export function buildCustomFeatureRecordPayload(rec: CustomFeatureRecord) {
  const id = sanitizeDocId(rec.id, 'rec');
  const photo = clampOptionalPhoto(rec.fotoDataUrl, rec.fotoLabel);
  return {
    id,
    ...(rec.posyanduId
      ? { posyanduId: sanitizeDocId(rec.posyanduId, 'pyd') }
      : {}),
    values: { ...rec.values },
    ...(photo.fotoDataUrl ? photo : {}),
    ...(rec.submittedByUid
      ? { submittedByUid: clampStr(rec.submittedByUid, 128) }
      : {}),
    ...(rec.submittedByName
      ? { submittedByName: clampStr(rec.submittedByName, 120) }
      : {}),
    createdAt: clampStr(rec.createdAt, 40) || new Date().toISOString(),
  };
}

export function buildKaderDraftDocId(
  posyanduId: string,
  submitterUid?: string
): string {
  const safePyd = sanitizeDocId(posyanduId, 'pyd');
  if (!submitterUid) {
    return sanitizeDocId(`draft-${safePyd}`, 'draft');
  }
  const shortUid = sanitizeDocId(submitterUid, 'usr').slice(0, 16);
  return sanitizeDocId(`draft-${safePyd}-${shortUid}`, 'draft');
}

export function buildKaderDraftPayload(
  draft: HariBukaDraft,
  draftId?: string
) {
  const id = sanitizeDocId(
    draftId ?? buildKaderDraftDocId(draft.posyanduId, draft.submittedByUid),
    'draft'
  );
  const photo = clampOptionalPhoto(draft.fotoDataUrl, draft.fotoLabel);
  return {
    id,
    posyanduId: sanitizeDocId(draft.posyanduId, 'pyd'),
    step: Math.max(1, Math.min(4, Number(draft.step) || 1)),
    tanggalKegiatan: clampStr(draft.tanggalKegiatan, 20),
    melayaniSemuaUsia:
      typeof draft.melayaniSemuaUsia === 'boolean'
        ? draft.melayaniSemuaUsia
        : null,
    kaderHadir: Math.max(0, Math.min(200, Number(draft.kaderHadir) || 0)),
    clusters: { ...draft.clusters },
    topikPenyuluhan: draft.topikPenyuluhan.slice(0, 30),
    statusPmt: draft.statusPmt ?? null,
    sumberDana: draft.sumberDana.slice(0, 20),
    catatanKendala: clampStr(draft.catatanKendala, 1000),
    ...(photo.fotoDataUrl ? photo : {}),
    ...(draft.editingReportId
      ? { editingReportId: sanitizeDocId(draft.editingReportId, 'rep') }
      : {}),
    ...(draft.submittedByUid
      ? { submittedByUid: clampStr(draft.submittedByUid, 128) }
      : {}),
    ...(draft.submittedByName
      ? { submittedByName: clampStr(draft.submittedByName, 120) }
      : {}),
    savedAt: clampStr(draft.savedAt, 40) || new Date().toISOString(),
  };
}

export function buildAuditLogPayload(entry: AuditLogEntry) {
  const id = sanitizeDocId(entry.id, 'log');
  return {
    id,
    timestamp: clampStr(entry.timestamp, 40) || new Date().toISOString(),
    actor: clampStr(entry.actor, 100) || 'admin',
    action: entry.action,
    entity: clampStr(entry.entity, 60) || 'Pengaturan Sistem',
    targetId: clampStr(entry.targetId, 128),
    summary: clampStr(entry.summary, 500) || '-',
  };
}

export function buildUserAccountPayload(acc: UserAccount) {
  const id = sanitizeDocId(acc.id, 'acc');
  return {
    id,
    username: clampStr(acc.username, 60),
    displayName: clampStr(acc.displayName, 120) || acc.username,
    accountType: acc.accountType,
    passwordSha256: clampStr(acc.passwordSha256, 128),
    aktif: Boolean(acc.aktif),
    createdAt: clampStr(acc.createdAt, 40) || new Date().toISOString(),
  };
}

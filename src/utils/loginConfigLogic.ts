import type {
  AppState,
  AuditActionType,
  AuditLogEntry,
  LoginPageConfig,
  PublicAnnouncementItem,
} from '../types/posyandu';

export const DEFAULT_LOGIN_HERO_IMAGE =
  '/src/assets/images/posyandu_kegiatan_melati2_1797429352238.jpg';

export const DEFAULT_LOGIN_PAGE_CONFIG: LoginPageConfig = {
  namaAplikasi: 'E-Lapor Posyandu Digital',
  teksTombolMasuk: 'Masuk Aplikasi',
  tampilkanGrafikCapaian: true,
  defaultPeriodeGrafik: 'bulan',
  labelBagianGrafik: 'Grafik Capaian & Dokumentasi per Kegiatan',
  tampilkanKpiPublik: true,
  tampilkanGaleriDokumentasi: true,
  hiddenActivityIds: [],
  tampilkanPengumuman: true,
  pengumumanList: [
    {
      id: 'info-seed-1',
      judul: 'Pelaporan Bulanan Posyandu ILP & Promkes',
      isi: 'Kader diharapkan mengunggah foto dokumentasi pada setiap laporan kegiatan agar otomatis tampil pada halaman utama.',
      tanggal: '2026-12-15',
      aktif: true,
    },
  ],
  judulFormLogin: 'Masuk ke Aplikasi',
  subjudulFormLogin:
    'Silakan masuk menggunakan akun Kader Posyandu atau Admin Puskesmas.',
  teksTombolSubmit: 'Masuk',
  tampilkanPanelInfo: true,
  labelKickerInfo: 'Integrasi Layanan Primer (ILP)',
  judulPanelInfo: 'Pelaporan Posyandu & Promkes Lebih Mudah & Cepat',
  deskripsiPanelInfo:
    'Mendukung kader melaporkan kegiatan hari buka, kunjungan rumah, pendataan PHS, dan penyuluhan luar gedung, hingga verifikasi dan rekap Microsite Promkes Kemenkes oleh Admin.',
  gambarInfoDataUrl: DEFAULT_LOGIN_HERO_IMAGE,
  gambarInfoLabel: 'kegiatan_posyandu_ilp.jpg',
  captionGambarInfo: 'Posyandu Integrasi Layanan Primer · UPTD Puskesmas Cilimus',
};

function appendLoginAuditLog(
  logs: AuditLogEntry[],
  actor: string,
  action: AuditActionType,
  targetId: string,
  summary: string
): AuditLogEntry[] {
  const entry: AuditLogEntry = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    actor: actor || 'admin',
    action,
    entity: 'Tampilan Awal',
    targetId,
    summary,
  };
  return [entry, ...logs].slice(0, 250);
}

export function cloneDefaultLoginPageConfig(): LoginPageConfig {
  return {
    ...DEFAULT_LOGIN_PAGE_CONFIG,
    hiddenActivityIds: [...DEFAULT_LOGIN_PAGE_CONFIG.hiddenActivityIds],
    pengumumanList: DEFAULT_LOGIN_PAGE_CONFIG.pengumumanList.map((item) => ({
      ...item,
    })),
  };
}

export function mergeLoginPageConfig(
  saved?: Partial<LoginPageConfig> | null
): LoginPageConfig {
  const fallback = cloneDefaultLoginPageConfig();
  if (!saved || typeof saved !== 'object') return fallback;

  const validMode =
    saved.defaultPeriodeGrafik === 'bulan' ||
    saved.defaultPeriodeGrafik === 'triwulan' ||
    saved.defaultPeriodeGrafik === 'semester' ||
    saved.defaultPeriodeGrafik === 'tahun'
      ? saved.defaultPeriodeGrafik
      : fallback.defaultPeriodeGrafik;

  return {
    namaAplikasi:
      typeof saved.namaAplikasi === 'string' && saved.namaAplikasi.trim()
        ? saved.namaAplikasi
        : fallback.namaAplikasi,
    teksTombolMasuk:
      typeof saved.teksTombolMasuk === 'string' && saved.teksTombolMasuk.trim()
        ? saved.teksTombolMasuk
        : fallback.teksTombolMasuk,
    tampilkanGrafikCapaian:
      typeof saved.tampilkanGrafikCapaian === 'boolean'
        ? saved.tampilkanGrafikCapaian
        : fallback.tampilkanGrafikCapaian,
    defaultPeriodeGrafik: validMode,
    labelBagianGrafik:
      typeof saved.labelBagianGrafik === 'string' &&
      saved.labelBagianGrafik.trim()
        ? saved.labelBagianGrafik
        : fallback.labelBagianGrafik,
    tampilkanKpiPublik:
      typeof saved.tampilkanKpiPublik === 'boolean'
        ? saved.tampilkanKpiPublik
        : fallback.tampilkanKpiPublik,
    tampilkanGaleriDokumentasi:
      typeof saved.tampilkanGaleriDokumentasi === 'boolean'
        ? saved.tampilkanGaleriDokumentasi
        : fallback.tampilkanGaleriDokumentasi,
    hiddenActivityIds: Array.isArray(saved.hiddenActivityIds)
      ? saved.hiddenActivityIds.filter((id): id is string => typeof id === 'string')
      : fallback.hiddenActivityIds,
    tampilkanPengumuman:
      typeof saved.tampilkanPengumuman === 'boolean'
        ? saved.tampilkanPengumuman
        : fallback.tampilkanPengumuman,
    pengumumanList: Array.isArray(saved.pengumumanList)
      ? saved.pengumumanList
          .filter(
            (item): item is PublicAnnouncementItem =>
              Boolean(item) &&
              typeof item.id === 'string' &&
              typeof item.judul === 'string' &&
              typeof item.isi === 'string'
          )
          .map((item) => ({
            id: item.id,
            judul: item.judul,
            isi: item.isi,
            tanggal:
              typeof item.tanggal === 'string' && item.tanggal.trim()
                ? item.tanggal
                : '2026-12-15',
            aktif: typeof item.aktif === 'boolean' ? item.aktif : true,
          }))
      : fallback.pengumumanList,
    judulFormLogin:
      typeof saved.judulFormLogin === 'string' && saved.judulFormLogin.trim()
        ? saved.judulFormLogin
        : fallback.judulFormLogin,
    subjudulFormLogin:
      typeof saved.subjudulFormLogin === 'string'
        ? saved.subjudulFormLogin
        : fallback.subjudulFormLogin,
    teksTombolSubmit:
      typeof saved.teksTombolSubmit === 'string' &&
      saved.teksTombolSubmit.trim()
        ? saved.teksTombolSubmit
        : fallback.teksTombolSubmit,
    tampilkanPanelInfo:
      typeof saved.tampilkanPanelInfo === 'boolean'
        ? saved.tampilkanPanelInfo
        : fallback.tampilkanPanelInfo,
    labelKickerInfo:
      typeof saved.labelKickerInfo === 'string'
        ? saved.labelKickerInfo
        : fallback.labelKickerInfo,
    judulPanelInfo:
      typeof saved.judulPanelInfo === 'string' && saved.judulPanelInfo.trim()
        ? saved.judulPanelInfo
        : fallback.judulPanelInfo,
    deskripsiPanelInfo:
      typeof saved.deskripsiPanelInfo === 'string'
        ? saved.deskripsiPanelInfo
        : fallback.deskripsiPanelInfo,
    gambarInfoDataUrl:
      typeof saved.gambarInfoDataUrl === 'string' &&
      saved.gambarInfoDataUrl.trim()
        ? saved.gambarInfoDataUrl
        : fallback.gambarInfoDataUrl,
    gambarInfoLabel:
      typeof saved.gambarInfoLabel === 'string' && saved.gambarInfoLabel.trim()
        ? saved.gambarInfoLabel
        : fallback.gambarInfoLabel,
    captionGambarInfo:
      typeof saved.captionGambarInfo === 'string'
        ? saved.captionGambarInfo
        : fallback.captionGambarInfo,
  };
}

export type LoginConfigResult =
  | { ok: true; state: AppState }
  | { ok: false; error: string };

export function updateLoginPageConfigAdmin(
  state: AppState,
  input: LoginPageConfig,
  actor = 'admin'
): LoginConfigResult {
  const namaAplikasi = input.namaAplikasi.trim();
  const teksTombolMasuk = input.teksTombolMasuk.trim();
  const judulFormLogin = input.judulFormLogin.trim();
  const teksTombolSubmit = input.teksTombolSubmit.trim();
  const labelBagianGrafik = input.labelBagianGrafik.trim();
  const judulPanelInfo = input.judulPanelInfo.trim();

  if (!namaAplikasi) {
    return { ok: false, error: 'Nama aplikasi pada header wajib diisi.' };
  }
  if (!teksTombolMasuk) {
    return { ok: false, error: 'Teks tombol masuk di header wajib diisi.' };
  }
  if (!judulFormLogin) {
    return { ok: false, error: 'Judul formulir login wajib diisi.' };
  }
  if (!teksTombolSubmit) {
    return { ok: false, error: 'Teks tombol submit login wajib diisi.' };
  }
  if (!labelBagianGrafik) {
    return { ok: false, error: 'Label bagian grafik capaian wajib diisi.' };
  }
  if (!judulPanelInfo) {
    return { ok: false, error: 'Judul panel informasi wajib diisi.' };
  }

  const nextConfig: LoginPageConfig = {
    ...input,
    namaAplikasi,
    teksTombolMasuk,
    labelBagianGrafik,
    judulFormLogin,
    subjudulFormLogin: input.subjudulFormLogin.trim(),
    teksTombolSubmit,
    labelKickerInfo: input.labelKickerInfo.trim(),
    judulPanelInfo,
    deskripsiPanelInfo: input.deskripsiPanelInfo.trim(),
    gambarInfoDataUrl: input.gambarInfoDataUrl.trim() || DEFAULT_LOGIN_HERO_IMAGE,
    gambarInfoLabel: input.gambarInfoLabel.trim() || 'kegiatan_posyandu_ilp.jpg',
    captionGambarInfo: input.captionGambarInfo.trim(),
    hiddenActivityIds: Array.from(new Set(input.hiddenActivityIds)),
    pengumumanList: input.pengumumanList,
  };

  return {
    ok: true,
    state: {
      ...state,
      loginPageConfig: nextConfig,
      auditLogs: appendLoginAuditLog(
        state.auditLogs,
        actor,
        'PENGATURAN',
        'login-page-config',
        `Memperbarui tampilan halaman awal ("${namaAplikasi}", ${nextConfig.hiddenActivityIds.length} kegiatan disembunyikan).`
      ),
    },
  };
}

export function resetLoginPageConfigAdmin(
  state: AppState,
  actor = 'admin'
): AppState {
  const restored = cloneDefaultLoginPageConfig();
  return {
    ...state,
    loginPageConfig: restored,
    auditLogs: appendLoginAuditLog(
      state.auditLogs,
      actor,
      'PENGATURAN',
      'login-page-config',
      'Mengembalikan pengaturan tampilan halaman awal ke bawaan default.'
    ),
  };
}

export interface PublicAnnouncementInput {
  id?: string;
  judul: string;
  isi: string;
  tanggal: string;
  aktif: boolean;
}

export function upsertPublicAnnouncementAdmin(
  state: AppState,
  input: PublicAnnouncementInput,
  mode: 'create' | 'edit',
  actor = 'admin'
): LoginConfigResult {
  const judul = input.judul.trim();
  const isi = input.isi.trim();
  const tanggal = input.tanggal.trim();

  if (!judul) {
    return { ok: false, error: 'Judul informasi/pengumuman wajib diisi.' };
  }
  if (!isi) {
    return { ok: false, error: 'Isi informasi/pengumuman wajib diisi.' };
  }
  if (!tanggal) {
    return { ok: false, error: 'Tanggal informasi wajib diisi.' };
  }

  const currentList = state.loginPageConfig.pengumumanList;
  let nextList: PublicAnnouncementItem[];
  let targetId = input.id ?? `info-${Date.now()}`;

  if (mode === 'edit') {
    const idx = currentList.findIndex((item) => item.id === input.id);
    if (idx < 0) {
      return { ok: false, error: 'Data informasi tidak ditemukan.' };
    }
    targetId = currentList[idx].id;
    nextList = [...currentList];
    nextList[idx] = {
      id: targetId,
      judul,
      isi,
      tanggal,
      aktif: input.aktif,
    };
  } else {
    nextList = [
      {
        id: targetId,
        judul,
        isi,
        tanggal,
        aktif: input.aktif,
      },
      ...currentList,
    ];
  }

  return {
    ok: true,
    state: {
      ...state,
      loginPageConfig: {
        ...state.loginPageConfig,
        pengumumanList: nextList,
      },
      auditLogs: appendLoginAuditLog(
        state.auditLogs,
        actor,
        mode === 'create' ? 'TAMBAH' : 'UBAH',
        targetId,
        mode === 'create'
          ? `Menambahkan info halaman awal: "${judul}".`
          : `Memperbarui info halaman awal: "${judul}".`
      ),
    },
  };
}

export function togglePublicAnnouncementAdmin(
  state: AppState,
  id: string,
  actor = 'admin'
): LoginConfigResult {
  const idx = state.loginPageConfig.pengumumanList.findIndex(
    (item) => item.id === id
  );
  if (idx < 0) {
    return { ok: false, error: 'Data informasi tidak ditemukan.' };
  }
  const nextList = [...state.loginPageConfig.pengumumanList];
  const updated: PublicAnnouncementItem = {
    ...nextList[idx],
    aktif: !nextList[idx].aktif,
  };
  nextList[idx] = updated;

  return {
    ok: true,
    state: {
      ...state,
      loginPageConfig: {
        ...state.loginPageConfig,
        pengumumanList: nextList,
      },
      auditLogs: appendLoginAuditLog(
        state.auditLogs,
        actor,
        'UBAH',
        id,
        `${updated.aktif ? 'Mengaktifkan' : 'Menonaktifkan'} info halaman awal: "${updated.judul}".`
      ),
    },
  };
}

export function deletePublicAnnouncementAdmin(
  state: AppState,
  id: string,
  actor = 'admin'
): LoginConfigResult {
  const target = state.loginPageConfig.pengumumanList.find(
    (item) => item.id === id
  );
  if (!target) {
    return { ok: false, error: 'Data informasi tidak ditemukan.' };
  }

  return {
    ok: true,
    state: {
      ...state,
      loginPageConfig: {
        ...state.loginPageConfig,
        pengumumanList: state.loginPageConfig.pengumumanList.filter(
          (item) => item.id !== id
        ),
      },
      auditLogs: appendLoginAuditLog(
        state.auditLogs,
        actor,
        'HAPUS',
        id,
        `Menghapus info halaman awal: "${target.judul}".`
      ),
    },
  };
}

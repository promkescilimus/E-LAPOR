export type UserRole = 'kader' | 'admin';

export type PosyanduStrata = 'Purwa' | 'Madya' | 'Utama';

export type ClusterKey =
  | 'bayi_balita'
  | 'ibu_hamil'
  | 'remaja'
  | 'usia_produktif'
  | 'lansia';

export interface ClusterMetrics {
  sasaran: number;
  hadir: number;
  dirujuk: number;
}

export type PmtStatus =
  | 'sesuai_standar'
  | 'belum_standar'
  | 'tidak_ada';

export type ReportStatus =
  | 'Menunggu Verifikasi'
  | 'Sudah Diverifikasi'
  | 'Perlu Revisi';

export type PosyanduMonthStatus =
  | 'Belum Lapor'
  | 'Draft Tersimpan'
  | ReportStatus;

export interface Posyandu {
  id: string;
  nomorUrut: number;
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

export interface HariBukaReport {
  id: string;
  posyanduId: string;
  bulanKey: string; // e.g. '2026-12'
  tanggalKegiatan: string; // YYYY-MM-DD
  melayaniSemuaUsia: boolean;
  kaderHadir: number;
  clusters: Record<ClusterKey, ClusterMetrics>;
  topikPenyuluhan: string[];
  statusPmt: PmtStatus;
  sumberDana: string[];
  catatanKendala: string;
  fotoDataUrl?: string;
  fotoLabel?: string;
  status: ReportStatus;
  catatanAdmin: string;
  namaVerifikator?: string;
  verifiedAt?: string;
  submittedByUid?: string;
  submittedByName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface HariBukaDraft {
  posyanduId: string;
  step: 1 | 2 | 3 | 4;
  tanggalKegiatan: string;
  melayaniSemuaUsia: boolean | null;
  kaderHadir: number;
  clusters: Record<ClusterKey, ClusterMetrics>;
  topikPenyuluhan: string[];
  statusPmt: PmtStatus | null;
  sumberDana: string[];
  catatanKendala: string;
  fotoDataUrl?: string;
  fotoLabel?: string;
  editingReportId?: string;
  submittedByUid?: string;
  submittedByName?: string;
  savedAt: string;
}

export interface KunjunganRumahReport {
  id: string;
  posyanduId: string;
  bulanKey: string;
  tanggalKunjungan: string;
  jumlahRumah: number;
  sasaranDikunjungi: Record<ClusterKey, number>;
  tindakLanjut: string[];
  catatan?: string;
  fotoDataUrl?: string;
  fotoLabel?: string;
  submittedByUid?: string;
  submittedByName?: string;
  createdAt: string;
}

export interface PuskesmasSettings {
  provinsi: string;
  kabupaten: string;
  kecamatan: string;
  puskesmas: string;
  noRegistrasi: string;
  kepalaPuskesmas: string;
  nipKepala: string;
  petugasPromkes: string;
  nipPromkes: string;
  activeBulanKey: string;
}

export type KaderTingkatan =
  | 'UTAMA'
  | 'MADYA'
  | 'PURWA'
  | 'BELUM ADA STATUS';

export interface KaderMember {
  id: string;
  nomorUrut: number;
  nama: string;
  usia: number | null;
  jenisKelamin: 'P' | 'L';
  posyanduId: string;
  desa: string;
  tingkatan: KaderTingkatan;
  pelatihan25Keterampilan: boolean;
}

export type AuditActionType =
  | 'TAMBAH'
  | 'UBAH'
  | 'HAPUS'
  | 'VERIFIKASI'
  | 'PENGATURAN';

export type AuditEntityType =
  | 'Posyandu'
  | 'Kader'
  | 'Laporan Hari Buka'
  | 'Kunjungan Rumah'
  | 'Draft'
  | 'Pengaturan Sistem'
  | 'Menu & Fitur'
  | 'Data Fitur'
  | 'Master Opsi'
  | 'Akun'
  | 'Pendataan PHS'
  | 'Tampilan Awal';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: AuditActionType;
  entity: AuditEntityType;
  targetId: string;
  summary: string;
}

export interface MasterOptions {
  topikPenyuluhan: string[];
  sumberDana: string[];
  tindakLanjut: string[];
  desaList: string[];
}

export type BuiltinMenuKey =
  | 'ringkasan'
  | 'verifikasi'
  | 'audit'
  | 'phs'
  | 'microsite';

export interface BuiltinMenuConfig {
  key: BuiltinMenuKey;
  label: string;
  visible: boolean;
  order: number;
}

export type CustomFeatureFieldType =
  | 'text'
  | 'number'
  | 'date'
  | 'select'
  | 'textarea'
  | 'checkbox';

export interface CustomFeatureField {
  id: string;
  label: string;
  type: CustomFeatureFieldType;
  required: boolean;
  options?: string[];
}

export type CustomFeatureValue = string | number | boolean;

export interface CustomFeatureRecord {
  id: string;
  posyanduId?: string;
  values: Record<string, CustomFeatureValue>;
  fotoDataUrl?: string;
  fotoLabel?: string;
  submittedByUid?: string;
  submittedByName?: string;
  createdAt: string;
  updatedAt: string;
}

export type FeatureTargetRole = 'admin' | 'kader' | 'semua';

export interface CustomFeature {
  id: string;
  namaMenu: string;
  deskripsi: string;
  targetRole: FeatureTargetRole;
  aktif: boolean;
  urutan: number;
  fields: CustomFeatureField[];
  records: CustomFeatureRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface UserAccount {
  id: string;
  username: string;
  displayName: string;
  accountType: UserRole;
  passwordSha256: string;
  aktif: boolean;
  createdAt: string;
}

export type PhsAnswer = 1 | 0 | null;

export type PhsIndicatorKey =
  | 'aktivitasFisik'
  | 'cuciTangan'
  | 'buahSayur'
  | 'tidakMerokok'
  | 'cekTekananDarah'
  | 'cekGulaDarah';

export type PhsIndividualStatus =
  | 'Ber-PHS'
  | 'Belum Ber-PHS'
  | 'Belum Lengkap'
  | 'Di Bawah Batas Usia (<5 th)';

export interface PhsArtMember {
  id: string;
  nama: string;
  umurTahun: number;
  jenisKelamin: 'L' | 'P';
  punyaFaktorRisiko: boolean;
  answers: Record<PhsIndicatorKey, PhsAnswer>;
  statusIndividu: PhsIndividualStatus;
}

export interface PhsFamilyRecord {
  id: string;
  posyanduId: string;
  bulanKey: string;
  tanggalPendataan: string;
  rt: string;
  rw: string;
  namaPosyandu: string;
  desa: string;
  kecamatan: string;
  puskesmas: string;
  nomorUrutKk: string;
  namaKepalaKeluarga: string;
  anggotaRumahTangga: PhsArtMember[];
  fotoDataUrl?: string;
  fotoLabel?: string;
  submittedByUid?: string;
  submittedByName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MicrositeRow {
  namaPosyandu: string;
  desa: string;
  strata: PosyanduStrata;
  bulanLapor: string;
  melayaniSemuaUsiaIlp: 'Ya' | 'Belum';
  kaderHadir: number;
  bayiBalitaSasaran: number;
  bayiBalitaHadir: number;
  ibuHamilSasaran: number;
  ibuHamilHadir: number;
  remajaSasaran: number;
  remajaHadir: number;
  produktifSasaran: number;
  produktifHadir: number;
  lansiaSasaran: number;
  lansiaHadir: number;
  cakupanIlpPersen: number;
  totalDirujuk: number;
  topikPenyuluhan: string;
  statusPmt: string;
  sumberDana: string;
  totalRumahDikunjungi: number;
  statusVerifikasi: PosyanduMonthStatus;
}

export interface PublicAnnouncementItem {
  id: string;
  judul: string;
  isi: string;
  tanggal: string;
  aktif: boolean;
}

export interface LoginPageConfig {
  namaAplikasi: string;
  teksTombolMasuk: string;
  tampilkanGrafikCapaian: boolean;
  defaultPeriodeGrafik: 'bulan' | 'triwulan' | 'semester' | 'tahun';
  labelBagianGrafik: string;
  tampilkanKpiPublik: boolean;
  tampilkanGaleriDokumentasi: boolean;
  hiddenActivityIds: string[];
  tampilkanPengumuman: boolean;
  pengumumanList: PublicAnnouncementItem[];
  judulFormLogin: string;
  subjudulFormLogin: string;
  teksTombolSubmit: string;
  tampilkanPanelInfo: boolean;
  labelKickerInfo: string;
  judulPanelInfo: string;
  deskripsiPanelInfo: string;
  gambarInfoDataUrl: string;
  gambarInfoLabel: string;
  captionGambarInfo: string;
}

export interface AppState {
  activeRole: UserRole;
  activePosyanduId: string;
  puskesmasSettings: PuskesmasSettings;
  posyandus: Posyandu[];
  kaders: KaderMember[];
  hariBukaReports: HariBukaReport[];
  kunjunganRumahReports: KunjunganRumahReport[];
  draftHariBuka: Record<string, HariBukaDraft>;
  auditLogs: AuditLogEntry[];
  masterOptions: MasterOptions;
  builtinMenus: BuiltinMenuConfig[];
  customFeatures: CustomFeature[];
  accounts: UserAccount[];
  phsRecords: PhsFamilyRecord[];
  loginPageConfig: LoginPageConfig;
}

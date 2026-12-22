import { useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Cloud,
  Database,
  Edit3,
  FilePlus2,
  FileSpreadsheet,
  HeartPulse,
  Home,
  Layers,
  LayoutTemplate,
  ListChecks,
  Plus,
  Save,
  Search,
  Settings,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AppState,
  AuditActionType,
  BuiltinMenuConfig,
  BuiltinMenuKey,
  ClusterKey,
  ClusterMetrics,
  CustomFeatureValue,
  HariBukaReport,
  KaderMember,
  KaderTingkatan,
  KunjunganRumahReport,
  LoginPageConfig,
  PhsFamilyRecord,
  PmtStatus,
  Posyandu,
  PosyanduStrata,
  PuskesmasSettings,
  ReportStatus,
} from '../types/posyandu';
import type { KaderFormInput, PosyanduFormInput } from '../utils/adminAuditLogic';
import { getNextKaderNumber, getNextPosyanduNumber } from '../utils/adminAuditLogic';
import type { PublicAnnouncementInput } from '../utils/loginConfigLogic';
import type { UploadProgress } from '../utils/firebaseSync';
import { DocumentationPhotoInput } from './DocumentationPhotoInput';
import type {
  AccountFormInput,
  CustomFeatureInput,
  MasterOptionCategory,
} from '../utils/adminFeatureLogic';
import {
  CLUSTER_KEYS,
  CLUSTER_META,
  PMT_OPTIONS,
  computeAdminSummary,
  computeReportIlpCoverage,
  formatBulanLabel,
  getInitialSasaranForPosyandu,
  sumClusterMetrics,
} from '../utils/posyanduLogic';
import { AdminFeatureManager } from './AdminFeatureManager';
import type { AutoSyncStatus } from './AdminFirebaseSyncPanel';
import { AdminFirebaseSyncPanel } from './AdminFirebaseSyncPanel';
import { AdminLoginDisplayEditor } from './AdminLoginDisplayEditor';
import { AdminMasterOptionsPanel } from './AdminMasterOptionsPanel';
import { AdminMicrositePanel } from './AdminMicrositePanel';
import { AdminRingkasanPanel } from './AdminRingkasanPanel';
import { AdminVerifyPanel } from './AdminVerifyPanel';
import { CustomFeatureView } from './CustomFeatureView';
import { PhsManagerView } from './PhsManagerView';
import { StatusBadge } from './StatusBadge';

export type AuditSection =
  | 'posyandu'
  | 'kader'
  | 'laporan'
  | 'kunjungan'
  | 'ringkasan'
  | 'verifikasi'
  | 'phs'
  | 'microsite'
  | `feature:${string}`
  | 'fitur'
  | 'master'
  | 'tampilan_awal'
  | 'firebase'
  | 'pengaturan';

interface AdminAuditPanelProps {
  appState: AppState;
  currentUsername: string;
  initialSection?: AuditSection;
  onVerifyReport: (
    reportId: string,
    status: ReportStatus,
    catatanAdmin: string
  ) => void;
  onUpsertPhsRecord: (
    record: PhsFamilyRecord,
    mode: 'create' | 'edit'
  ) => { ok: boolean; error?: string };
  onDeletePhsRecord: (recordId: string) => { ok: boolean; error?: string };
  onUpsertFeatureRecord: (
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
  onDeleteFeatureRecord: (
    featureId: string,
    recordId: string
  ) => { ok: boolean; error?: string };
  onAddPosyandu: (input: PosyanduFormInput) => { ok: boolean; error?: string };
  onUpdatePosyandu: (
    id: string,
    input: PosyanduFormInput
  ) => { ok: boolean; error?: string };
  onDeletePosyandu: (id: string) => { ok: boolean; error?: string };
  onAddKader: (input: KaderFormInput) => { ok: boolean; error?: string };
  onUpdateKader: (
    id: string,
    input: KaderFormInput
  ) => { ok: boolean; error?: string };
  onDeleteKader: (id: string) => { ok: boolean; error?: string };
  onUpsertReport: (
    report: HariBukaReport,
    mode: 'create' | 'edit'
  ) => { ok: boolean; error?: string };
  onDeleteReport: (id: string) => { ok: boolean; error?: string };
  onUpsertVisit: (
    visit: KunjunganRumahReport,
    mode: 'create' | 'edit'
  ) => { ok: boolean; error?: string };
  onDeleteVisit: (id: string) => { ok: boolean; error?: string };
  onDeleteDraft: (posyanduId: string) => void;
  onUpdateSettings: (settings: PuskesmasSettings) => {
    ok: boolean;
    error?: string;
  };
  onClearAuditLogs: () => void;
  onAddMasterOption: (
    category: MasterOptionCategory,
    label: string
  ) => { ok: boolean; error?: string };
  onUpdateMasterOption: (
    category: MasterOptionCategory,
    oldLabel: string,
    newLabel: string
  ) => { ok: boolean; error?: string };
  onDeleteMasterOption: (
    category: MasterOptionCategory,
    label: string
  ) => { ok: boolean; error?: string };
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
  onAddAccount: (
    input: AccountFormInput
  ) => Promise<{ ok: boolean; error?: string }>;
  onUpdateAccount: (
    accountId: string,
    input: AccountFormInput
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteAccount: (accountId: string) => { ok: boolean; error?: string };
  onUpdateLoginPageConfig: (config: LoginPageConfig) => {
    ok: boolean;
    error?: string;
  };
  onResetLoginPageConfig: () => void;
  onUpsertAnnouncement: (
    input: PublicAnnouncementInput,
    mode: 'create' | 'edit'
  ) => { ok: boolean; error?: string };
  onToggleAnnouncement: (id: string) => { ok: boolean; error?: string };
  onDeleteAnnouncement: (id: string) => { ok: boolean; error?: string };
  firebaseUser: User | null;
  firebaseAuthReady: boolean;
  isFirebaseSyncing: boolean;
  firebaseSyncProgress: UploadProgress | null;
  firebaseLastSyncedAt: string | null;
  firebaseCloudError: string;
  autoSyncEnabled: boolean;
  autoSyncStatus: AutoSyncStatus;
  autoSyncLastCount: number;
  onToggleAutoSync: (enabled: boolean) => void;
  onGoogleSignIn: () => Promise<void>;
  onGoogleSignOut: () => Promise<void>;
  onPushAllToFirebase: () => Promise<void>;
  onPullFromFirebase: () => Promise<void>;
}

interface ConfirmDeleteState {
  entity: 'Posyandu' | 'Kader' | 'Laporan Hari Buka' | 'Kunjungan Rumah' | 'Draft';
  id: string;
  label: string;
  detail: string;
}

const KADER_TINGKATAN_OPTIONS: KaderTingkatan[] = [
  'UTAMA',
  'MADYA',
  'PURWA',
  'BELUM ADA STATUS',
];

const REPORT_STATUS_OPTIONS: ReportStatus[] = [
  'Menunggu Verifikasi',
  'Sudah Diverifikasi',
  'Perlu Revisi',
];

const AUDIT_FILTER_OPTIONS: ('Semua' | AuditActionType)[] = [
  'Semua',
  'TAMBAH',
  'UBAH',
  'HAPUS',
  'VERIFIKASI',
  'PENGATURAN',
];

function createEmptyPosyanduInput(
  appState: AppState
): PosyanduFormInput {
  return {
    nomorUrut: getNextPosyanduNumber(appState.posyandus),
    nama: '',
    desa: 'CILIMUS',
    kecamatan: appState.puskesmasSettings.kecamatan,
    kabupaten: appState.puskesmasSettings.kabupaten,
    provinsi: appState.puskesmasSettings.provinsi,
    puskesmas: appState.puskesmasSettings.puskesmas,
    noRegPuskesmas: appState.puskesmasSettings.noRegistrasi,
    statusKriteria: 'MEMENUHI',
    strata: 'Madya',
    jumlahKaderTerdaftar: 5,
    namaKetuaKader: '',
    defaultSasaran: {
      bayi_balita: 0,
      ibu_hamil: 0,
      remaja: 0,
      usia_produktif: 0,
      lansia: 0,
    },
  };
}

function createEmptyKaderInput(appState: AppState): KaderFormInput {
  return {
    nomorUrut: getNextKaderNumber(appState.kaders),
    nama: '',
    usia: 35,
    jenisKelamin: 'P',
    posyanduId: appState.posyandus[0]?.id ?? '',
    tingkatan: 'UTAMA',
    pelatihan25Keterampilan: true,
  };
}

function createEmptyReportDraft(appState: AppState): HariBukaReport {
  const firstPosyandu = appState.posyandus[0];
  const clusters = firstPosyandu
    ? getInitialSasaranForPosyandu(firstPosyandu, appState.hariBukaReports)
    : {
        bayi_balita: { sasaran: 30, hadir: 0, dirujuk: 0 },
        ibu_hamil: { sasaran: 6, hadir: 0, dirujuk: 0 },
        remaja: { sasaran: 22, hadir: 0, dirujuk: 0 },
        usia_produktif: { sasaran: 45, hadir: 0, dirujuk: 0 },
        lansia: { sasaran: 24, hadir: 0, dirujuk: 0 },
      };
  const now = new Date().toISOString();
  return {
    id: `rep-admin-${Date.now()}`,
    posyanduId: firstPosyandu?.id ?? '',
    bulanKey: appState.puskesmasSettings.activeBulanKey,
    tanggalKegiatan: `${appState.puskesmasSettings.activeBulanKey}-15`,
    melayaniSemuaUsia: true,
    kaderHadir: firstPosyandu?.jumlahKaderTerdaftar ?? 5,
    clusters,
    topikPenyuluhan: ['Gizi & Cegah Stunting'],
    statusPmt: 'sesuai_standar',
    sumberDana: ['Dana Desa'],
    catatanKendala: '',
    status: 'Sudah Diverifikasi',
    catatanAdmin: 'Dicatat dan diverifikasi oleh Admin Promkes.',
    namaVerifikator: `${appState.puskesmasSettings.petugasPromkes} (Admin Promkes)`,
    verifiedAt: now,
    createdAt: now,
    updatedAt: now,
  };
}

function createEmptyVisitDraft(appState: AppState): KunjunganRumahReport {
  const firstPosyandu = appState.posyandus[0];
  return {
    id: `kr-admin-${Date.now()}`,
    posyanduId: firstPosyandu?.id ?? '',
    bulanKey: appState.puskesmasSettings.activeBulanKey,
    tanggalKunjungan: `${appState.puskesmasSettings.activeBulanKey}-16`,
    jumlahRumah: 5,
    sasaranDikunjungi: {
      bayi_balita: 2,
      ibu_hamil: 1,
      remaja: 0,
      usia_produktif: 2,
      lansia: 2,
    },
    tindakLanjut: ['Edukasi Kesehatan Keluarga'],
    catatan: '',
    createdAt: new Date().toISOString(),
  };
}

export function AdminAuditPanel({
  appState,
  currentUsername,
  initialSection = 'posyandu',
  onVerifyReport,
  onUpsertPhsRecord,
  onDeletePhsRecord,
  onUpsertFeatureRecord,
  onDeleteFeatureRecord,
  onAddPosyandu,
  onUpdatePosyandu,
  onDeletePosyandu,
  onAddKader,
  onUpdateKader,
  onDeleteKader,
  onUpsertReport,
  onDeleteReport,
  onUpsertVisit,
  onDeleteVisit,
  onDeleteDraft,
  onUpdateSettings,
  onClearAuditLogs,
  onAddMasterOption,
  onUpdateMasterOption,
  onDeleteMasterOption,
  onUpdateBuiltinMenu,
  onReorderBuiltinMenu,
  onAddCustomFeature,
  onUpdateCustomFeature,
  onDeleteCustomFeature,
  onAddAccount,
  onUpdateAccount,
  onDeleteAccount,
  onUpdateLoginPageConfig,
  onResetLoginPageConfig,
  onUpsertAnnouncement,
  onToggleAnnouncement,
  onDeleteAnnouncement,
  firebaseUser,
  firebaseAuthReady,
  isFirebaseSyncing,
  firebaseSyncProgress,
  firebaseLastSyncedAt,
  firebaseCloudError,
  autoSyncEnabled,
  autoSyncStatus,
  autoSyncLastCount,
  onToggleAutoSync,
  onGoogleSignIn,
  onGoogleSignOut,
  onPushAllToFirebase,
  onPullFromFirebase,
}: AdminAuditPanelProps) {
  const [section, setSection] = useState<AuditSection>(initialSection);
  const [searchTerm, setSearchTerm] = useState('');
  const [desaFilter, setDesaFilter] = useState('Semua');
  const [tingkatanFilter, setTingkatanFilter] = useState<'Semua' | KaderTingkatan>('Semua');
  const [auditFilter, setAuditFilter] = useState<'Semua' | AuditActionType>(
    'Semua'
  );

  const adminSummary = computeAdminSummary(
    appState.posyandus,
    appState.hariBukaReports,
    appState.kunjunganRumahReports,
    appState.puskesmasSettings.activeBulanKey
  );
  const sortedCustomFeatures = [...appState.customFeatures].sort(
    (a, b) => a.urutan - b.urutan
  );
  const showSharedFilterBar =
    section === 'posyandu' ||
    section === 'kader' ||
    section === 'laporan' ||
    section === 'kunjungan';

  // Modal state: Posyandu Create / Edit
  const [posyanduModal, setPosyanduModal] = useState<{
    mode: 'create' | 'edit';
    editId?: string;
    form: PosyanduFormInput;
  } | null>(null);

  // Modal state: Kader Create / Edit
  const [kaderModal, setKaderModal] = useState<{
    mode: 'create' | 'edit';
    editId?: string;
    form: KaderFormInput;
  } | null>(null);

  // Modal state: Hari Buka Report Create / Edit
  const [reportModal, setReportModal] = useState<{
    mode: 'create' | 'edit';
    form: HariBukaReport;
  } | null>(null);

  // Modal state: Kunjungan Rumah Create / Edit
  const [visitModal, setVisitModal] = useState<{
    mode: 'create' | 'edit';
    form: KunjunganRumahReport;
  } | null>(null);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<PuskesmasSettings>(
    appState.puskesmasSettings
  );
  const [settingsError, setSettingsError] = useState('');
  const [modalError, setModalError] = useState('');

  // Confirm delete modal
  const [confirmDelete, setConfirmDelete] = useState<ConfirmDeleteState | null>(
    null
  );

  const posyanduMap = new Map(appState.posyandus.map((p) => [p.id, p]));
  const desaOptions = Array.from(new Set(appState.posyandus.map((p) => p.desa)));
  const q = searchTerm.trim().toLowerCase();

  const filteredPosyandus = appState.posyandus.filter((p) => {
    const matchDesa = desaFilter === 'Semua' || p.desa === desaFilter;
    const matchQ =
      !q ||
      p.nama.toLowerCase().includes(q) ||
      p.desa.toLowerCase().includes(q) ||
      p.namaKetuaKader.toLowerCase().includes(q);
    return matchDesa && matchQ;
  });

  const filteredKaders = [...appState.kaders]
    .sort((a, b) => a.nomorUrut - b.nomorUrut)
    .filter((k) => {
      const p = posyanduMap.get(k.posyanduId);
      const matchDesa = desaFilter === 'Semua' || k.desa === desaFilter || p?.desa === desaFilter;
      const matchTingkatan =
        tingkatanFilter === 'Semua' || k.tingkatan === tingkatanFilter;
      const matchQ =
        !q ||
        k.nama.toLowerCase().includes(q) ||
        k.desa.toLowerCase().includes(q) ||
        k.tingkatan.toLowerCase().includes(q) ||
        (p?.nama.toLowerCase().includes(q) ?? false);
      return matchDesa && matchTingkatan && matchQ;
    });

  const filteredReports = [...appState.hariBukaReports]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .filter((r) => {
      const p = posyanduMap.get(r.posyanduId);
      const matchDesa = desaFilter === 'Semua' || p?.desa === desaFilter;
      const matchQ =
        !q ||
        (p?.nama.toLowerCase().includes(q) ?? false) ||
        (p?.desa.toLowerCase().includes(q) ?? false) ||
        r.bulanKey.includes(q) ||
        r.status.toLowerCase().includes(q);
      return matchDesa && matchQ;
    });

  const filteredVisits = [...appState.kunjunganRumahReports]
    .sort((a, b) => b.tanggalKunjungan.localeCompare(a.tanggalKunjungan))
    .filter((v) => {
      const p = posyanduMap.get(v.posyanduId);
      const matchDesa = desaFilter === 'Semua' || p?.desa === desaFilter;
      const matchQ =
        !q ||
        (p?.nama.toLowerCase().includes(q) ?? false) ||
        (p?.desa.toLowerCase().includes(q) ?? false) ||
        v.tanggalKunjungan.includes(q);
      return matchDesa && matchQ;
    });

  const draftEntries = Object.values(appState.draftHariBuka);

  const filteredAuditLogs =
    auditFilter === 'Semua'
      ? appState.auditLogs
      : appState.auditLogs.filter((l) => l.action === auditFilter);

  const openCreatePosyandu = () => {
    setModalError('');
    setPosyanduModal({
      mode: 'create',
      form: createEmptyPosyanduInput(appState),
    });
  };

  const openEditPosyandu = (p: Posyandu) => {
    setModalError('');
    setPosyanduModal({
      mode: 'edit',
      editId: p.id,
      form: {
        nomorUrut: p.nomorUrut,
        nama: p.nama,
        desa: p.desa,
        kecamatan: p.kecamatan,
        kabupaten: p.kabupaten,
        provinsi: p.provinsi,
        puskesmas: p.puskesmas,
        noRegPuskesmas: p.noRegPuskesmas,
        statusKriteria: p.statusKriteria,
        strata: p.strata,
        jumlahKaderTerdaftar: p.jumlahKaderTerdaftar,
        namaKetuaKader: p.namaKetuaKader,
        defaultSasaran: { ...p.defaultSasaran },
      },
    });
  };

  const handleSavePosyanduModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!posyanduModal) return;
    const res =
      posyanduModal.mode === 'create'
        ? onAddPosyandu(posyanduModal.form)
        : onUpdatePosyandu(posyanduModal.editId!, posyanduModal.form);
    if (!res.ok) {
      setModalError(res.error ?? 'Gagal menyimpan data Posyandu.');
      return;
    }
    setPosyanduModal(null);
    setModalError('');
  };

  const openCreateKader = () => {
    setModalError('');
    setKaderModal({
      mode: 'create',
      form: createEmptyKaderInput(appState),
    });
  };

  const openEditKader = (k: KaderMember) => {
    setModalError('');
    setKaderModal({
      mode: 'edit',
      editId: k.id,
      form: {
        nomorUrut: k.nomorUrut,
        nama: k.nama,
        usia: k.usia,
        jenisKelamin: k.jenisKelamin,
        posyanduId: k.posyanduId,
        tingkatan: k.tingkatan,
        pelatihan25Keterampilan: k.pelatihan25Keterampilan,
      },
    });
  };

  const handleSaveKaderModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!kaderModal) return;
    const res =
      kaderModal.mode === 'create'
        ? onAddKader(kaderModal.form)
        : onUpdateKader(kaderModal.editId!, kaderModal.form);
    if (!res.ok) {
      setModalError(res.error ?? 'Gagal menyimpan data Kader.');
      return;
    }
    setKaderModal(null);
    setModalError('');
  };

  const openCreateReport = () => {
    setModalError('');
    setReportModal({
      mode: 'create',
      form: createEmptyReportDraft(appState),
    });
  };

  const openEditReport = (report: HariBukaReport) => {
    setModalError('');
    setReportModal({
      mode: 'edit',
      form: {
        ...report,
        clusters: {
          bayi_balita: { ...report.clusters.bayi_balita },
          ibu_hamil: { ...report.clusters.ibu_hamil },
          remaja: { ...report.clusters.remaja },
          usia_produktif: { ...report.clusters.usia_produktif },
          lansia: { ...report.clusters.lansia },
        },
        topikPenyuluhan: [...report.topikPenyuluhan],
        sumberDana: [...report.sumberDana],
      },
    });
  };

  const handleSaveReportModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportModal) return;
    const derivedBulanKey =
      reportModal.form.tanggalKegiatan.slice(0, 7) ||
      reportModal.form.bulanKey;
    const res = onUpsertReport(
      { ...reportModal.form, bulanKey: derivedBulanKey },
      reportModal.mode
    );
    if (!res.ok) {
      setModalError(res.error ?? 'Gagal menyimpan laporan Hari Buka.');
      return;
    }
    setReportModal(null);
    setModalError('');
  };

  const openCreateVisit = () => {
    setModalError('');
    setVisitModal({
      mode: 'create',
      form: createEmptyVisitDraft(appState),
    });
  };

  const openEditVisit = (visit: KunjunganRumahReport) => {
    setModalError('');
    setVisitModal({
      mode: 'edit',
      form: {
        ...visit,
        sasaranDikunjungi: { ...visit.sasaranDikunjungi },
        tindakLanjut: [...visit.tindakLanjut],
      },
    });
  };

  const handleSaveVisitModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitModal) return;
    const derivedBulanKey =
      visitModal.form.tanggalKunjungan.slice(0, 7) || visitModal.form.bulanKey;
    const res = onUpsertVisit(
      { ...visitModal.form, bulanKey: derivedBulanKey },
      visitModal.mode
    );
    if (!res.ok) {
      setModalError(res.error ?? 'Gagal menyimpan data kunjungan rumah.');
      return;
    }
    setVisitModal(null);
    setModalError('');
  };

  const handleExecuteConfirmDelete = () => {
    if (!confirmDelete) return;
    if (confirmDelete.entity === 'Posyandu') {
      const res = onDeletePosyandu(confirmDelete.id);
      if (!res.ok) {
        setModalError(res.error ?? 'Gagal menghapus Posyandu.');
        return;
      }
    } else if (confirmDelete.entity === 'Kader') {
      const res = onDeleteKader(confirmDelete.id);
      if (!res.ok) {
        setModalError(res.error ?? 'Gagal menghapus data Kader.');
        return;
      }
    } else if (confirmDelete.entity === 'Laporan Hari Buka') {
      onDeleteReport(confirmDelete.id);
    } else if (confirmDelete.entity === 'Kunjungan Rumah') {
      onDeleteVisit(confirmDelete.id);
    } else if (confirmDelete.entity === 'Draft') {
      onDeleteDraft(confirmDelete.id);
    }
    setConfirmDelete(null);
    setModalError('');
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError('');
    const res = onUpdateSettings(settingsForm);
    if (!res.ok) {
      setSettingsError(res.error ?? 'Gagal menyimpan pengaturan.');
    }
  };

  return (
    <section aria-label="Panel Audit dan Pengaturan Admin" className="space-y-5">
      {/* Audit Sub-Navigation */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
              Panel Audit &amp; Manajemen Data Admin
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Baca, tambah, ubah, dan hapus seluruh data Posyandu, database kader, laporan kegiatan, kunjungan rumah, serta pengaturan sistem.
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Data Inti &amp; Pengaturan Sistem
              </p>
              <div
                role="tablist"
                aria-label="Bagian Panel Audit Admin"
                className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={section === 'posyandu'}
                  onClick={() => setSection('posyandu')}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    section === 'posyandu'
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  <Database className="h-4 w-4" aria-hidden="true" />
                  Posyandu ({appState.posyandus.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={section === 'kader'}
                  onClick={() => setSection('kader')}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    section === 'kader'
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  <Users className="h-4 w-4" aria-hidden="true" />
                  Kader ({appState.kaders.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={section === 'laporan'}
                  onClick={() => setSection('laporan')}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    section === 'laporan'
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                  Laporan ({appState.hariBukaReports.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={section === 'kunjungan'}
                  onClick={() => setSection('kunjungan')}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    section === 'kunjungan'
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  <Home className="h-4 w-4" aria-hidden="true" />
                  Kunjungan ({appState.kunjunganRumahReports.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={section === 'fitur'}
                  onClick={() => setSection('fitur')}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    section === 'fitur'
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  <Layers className="h-4 w-4" aria-hidden="true" />
                  Menu &amp; Fitur ({appState.customFeatures.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={section === 'master'}
                  onClick={() => setSection('master')}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    section === 'master'
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  <ListChecks className="h-4 w-4" aria-hidden="true" />
                  Master &amp; Akun
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={section === 'tampilan_awal'}
                  onClick={() => setSection('tampilan_awal')}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    section === 'tampilan_awal'
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  <LayoutTemplate className="h-4 w-4" aria-hidden="true" />
                  Tampilan Awal
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={section === 'firebase'}
                  onClick={() => setSection('firebase')}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    section === 'firebase'
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  <Cloud className="h-4 w-4" aria-hidden="true" />
                  Firebase Cloud
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={section === 'pengaturan'}
                  onClick={() => {
                    setSettingsForm(appState.puskesmasSettings);
                    setSection('pengaturan');
                  }}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    section === 'pengaturan'
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  <Settings className="h-4 w-4" aria-hidden="true" />
                  Pengaturan &amp; Audit
                </button>
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Capaian, Verifikasi &amp; Program Promkes
              </p>
              <div
                role="tablist"
                aria-label="Menu Capaian dan Program Promkes di Panel Audit"
                className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={section === 'ringkasan'}
                  onClick={() => setSection('ringkasan')}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    section === 'ringkasan'
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  <BarChart3 className="h-4 w-4" aria-hidden="true" />
                  Ringkasan Capaian
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={section === 'verifikasi'}
                  onClick={() => setSection('verifikasi')}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    section === 'verifikasi'
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Verifikasi Laporan ({adminSummary.menungguVerifikasi})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={section === 'phs'}
                  onClick={() => setSection('phs')}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    section === 'phs'
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  <HeartPulse className="h-4 w-4" aria-hidden="true" />
                  Pendataan PHS ({appState.phsRecords.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={section === 'microsite'}
                  onClick={() => setSection('microsite')}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    section === 'microsite'
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                  Rekap Siap Microsite Promkes
                </button>
                {sortedCustomFeatures.map((feat) => {
                  const tabKey: AuditSection = `feature:${feat.id}`;
                  return (
                    <button
                      key={feat.id}
                      type="button"
                      role="tab"
                      aria-selected={section === tabKey}
                      onClick={() => setSection(tabKey)}
                      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                        section === tabKey
                          ? 'bg-teal-600 text-white'
                          : 'text-slate-700 hover:bg-white'
                      }`}
                    >
                      <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        {feat.namaMenu} ({feat.records.length})
                        {!feat.aktif ? ' · Nonaktif' : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Shared Filter Bar for Data Tables */}
        {showSharedFilterBar && (
          <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Cari di panel audit"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={
                    section === 'kader'
                      ? 'Cari nama kader / Posyandu / desa...'
                      : 'Cari Posyandu / desa...'
                  }
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none sm:w-72"
                />
              </div>
              <select
                aria-label="Filter desa panel audit"
                value={desaFilter}
                onChange={(e) => setDesaFilter(e.target.value)}
                className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                <option value="Semua">Semua Desa ({appState.posyandus.length})</option>
                {desaOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              {section === 'kader' && (
                <select
                  aria-label="Filter tingkatan kader"
                  value={tingkatanFilter}
                  onChange={(e) =>
                    setTingkatanFilter(e.target.value as 'Semua' | KaderTingkatan)
                  }
                  className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
                >
                  <option value="Semua">
                    Semua Tingkatan ({appState.kaders.length})
                  </option>
                  {KADER_TINGKATAN_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {section === 'posyandu' && (
              <button
                type="button"
                onClick={openCreatePosyandu}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700 whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Tambah Posyandu
              </button>
            )}
            {section === 'kader' && (
              <button
                type="button"
                onClick={openCreateKader}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700 whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Tambah Kader
              </button>
            )}
            {section === 'laporan' && (
              <button
                type="button"
                onClick={openCreateReport}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700 whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Tambah Laporan Hari Buka
              </button>
            )}
            {section === 'kunjungan' && (
              <button
                type="button"
                onClick={openCreateVisit}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700 whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Tambah Kunjungan Rumah
              </button>
            )}
          </div>
        )}

        {/* Section 2: Database Kader Posyandu CRUD */}
        {section === 'kader' && (
          <div className="mt-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-600">
              <span>
                Menampilkan <strong className="text-slate-900 tabular-nums">{filteredKaders.length}</strong> dari{' '}
                <strong className="text-slate-900 tabular-nums">{appState.kaders.length}</strong> kader terdaftar
              </span>
              <span>Sumber: Database Kader Puskesmas Cilimus (43 Posyandu)</span>
            </div>
            <div className="max-h-[540px] overflow-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-slate-700">
                  <tr>
                    <th className="px-3.5 py-3 font-semibold">No</th>
                    <th className="px-3.5 py-3 font-semibold">Nama Kader</th>
                    <th className="px-3.5 py-3 font-semibold">Posyandu &amp; Desa</th>
                    <th className="px-3.5 py-3 font-semibold">Tingkatan</th>
                    <th className="px-3.5 py-3 font-semibold">25 Ket. Dasar</th>
                    <th className="px-3.5 py-3 text-right font-semibold">
                      Aksi Admin
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {filteredKaders.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-base text-slate-500"
                      >
                        Tidak ada Kader yang cocok dengan filter saat ini.
                      </td>
                    </tr>
                  ) : (
                    filteredKaders.map((k) => {
                      const p = posyanduMap.get(k.posyanduId);
                      const tingkatanClass =
                        k.tingkatan === 'UTAMA'
                          ? 'bg-teal-50 text-teal-800 border-teal-200'
                          : k.tingkatan === 'MADYA'
                            ? 'bg-sky-50 text-sky-800 border-sky-200'
                            : k.tingkatan === 'PURWA'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200';
                      return (
                        <tr key={k.id} className="hover:bg-slate-50/70">
                          <td className="px-3.5 py-3 font-medium text-slate-500">
                            {k.nomorUrut}
                          </td>
                          <td className="px-3.5 py-3">
                            <span className="block font-bold text-slate-900">
                              {k.nama}
                            </span>
                            <span className="text-xs text-slate-500">
                              {k.jenisKelamin} ·{' '}
                              {k.usia !== null ? `${k.usia} th` : 'Usia belum terdata'}
                            </span>
                          </td>
                          <td className="px-3.5 py-3">
                            <span className="block font-semibold text-slate-800">
                              {p?.nama ?? k.posyanduId}
                            </span>
                            <span className="text-xs text-slate-500">
                              {k.desa}
                            </span>
                          </td>
                          <td className="px-3.5 py-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-xs font-bold ${tingkatanClass}`}
                            >
                              {k.tingkatan}
                            </span>
                          </td>
                          <td className="px-3.5 py-3 whitespace-nowrap">
                            <span
                              className={`text-xs font-bold ${
                                k.pelatihan25Keterampilan
                                  ? 'text-teal-700'
                                  : 'text-slate-500'
                              }`}
                            >
                              {k.pelatihan25Keterampilan ? 'Ya (Terlatih)' : 'Belum'}
                            </span>
                          </td>
                          <td className="px-3.5 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                aria-label={`Edit Kader ${k.nama}`}
                                onClick={() => openEditKader(k)}
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                                Edit
                              </button>
                              <button
                                type="button"
                                aria-label={`Hapus Kader ${k.nama}`}
                                onClick={() =>
                                  setConfirmDelete({
                                    entity: 'Kader',
                                    id: k.id,
                                    label: `${k.nama} (#${k.nomorUrut})`,
                                    detail: `Menghapus kader ${k.nama} dari ${p?.nama ?? k.posyanduId} akan otomatis memperbarui jumlah kader terdaftar.`,
                                  })
                                }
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
          </div>
        )}

        {/* Section 1: Data Posyandu CRUD */}
        {section === 'posyandu' && (
          <div className="mt-4 max-h-[540px] overflow-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-slate-700">
                <tr>
                  <th className="px-3.5 py-3 font-semibold">No</th>
                  <th className="px-3.5 py-3 font-semibold">Nama Posyandu</th>
                  <th className="px-3.5 py-3 font-semibold">Desa / Kelurahan</th>
                  <th className="px-3.5 py-3 font-semibold">Strata &amp; Kader</th>
                  <th className="px-3.5 py-3 font-semibold">Kriteria</th>
                  <th className="px-3.5 py-3 text-right font-semibold">
                    Aksi Admin
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {filteredPosyandus.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-base text-slate-500"
                    >
                      Tidak ada Posyandu yang cocok dengan filter saat ini.
                    </td>
                  </tr>
                ) : (
                  filteredPosyandus.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-3.5 py-3 font-medium text-slate-500">
                        {p.nomorUrut}
                      </td>
                      <td className="px-3.5 py-3">
                        <span className="block font-bold text-slate-900">
                          {p.nama}
                        </span>
                        <span className="text-xs text-slate-500">
                          Ketua: {p.namaKetuaKader}
                        </span>
                      </td>
                      <td className="px-3.5 py-3 text-slate-700">{p.desa}</td>
                      <td className="px-3.5 py-3 text-slate-700 whitespace-nowrap">
                        Strata {p.strata} · {p.jumlahKaderTerdaftar} kader
                      </td>
                      <td className="px-3.5 py-3 text-xs font-bold text-teal-800 whitespace-nowrap">
                        {p.statusKriteria}
                      </td>
                      <td className="px-3.5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label={`Edit Posyandu ${p.nama}`}
                            onClick={() => openEditPosyandu(p)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus Posyandu ${p.nama}`}
                            onClick={() =>
                              setConfirmDelete({
                                entity: 'Posyandu',
                                id: p.id,
                                label: p.nama,
                                detail: `Menghapus Posyandu #${p.nomorUrut} ${p.nama} (${p.desa}) juga akan menghapus laporan terkait.`,
                              })
                            }
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Section 2: Laporan Hari Buka CRUD */}
        {section === 'laporan' && (
          <div className="mt-4 max-h-[540px] overflow-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-slate-700">
                <tr>
                  <th className="px-3.5 py-3 font-semibold">Posyandu</th>
                  <th className="px-3.5 py-3 font-semibold">Periode &amp; Tgl</th>
                  <th className="px-3.5 py-3 text-right font-semibold">
                    Kehadiran ILP
                  </th>
                  <th className="px-3.5 py-3 font-semibold">Status</th>
                  <th className="px-3.5 py-3 text-right font-semibold">
                    Aksi Admin
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {filteredReports.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-base text-slate-500"
                    >
                      Belum ada laporan Hari Buka yang sesuai filter.
                    </td>
                  </tr>
                ) : (
                  filteredReports.map((rep) => {
                    const p = posyanduMap.get(rep.posyanduId);
                    const sums = sumClusterMetrics(rep.clusters);
                    const cov = computeReportIlpCoverage(rep);
                    return (
                      <tr key={rep.id} className="hover:bg-slate-50/70">
                        <td className="px-3.5 py-3">
                          <span className="block font-bold text-slate-900">
                            {p?.nama ?? rep.posyanduId}
                          </span>
                          <span className="text-xs text-slate-500">
                            {p?.desa ?? '-'} · {rep.kaderHadir} kader hadir
                          </span>
                        </td>
                        <td className="px-3.5 py-3 text-slate-700 whitespace-nowrap">
                          <span className="block font-semibold text-slate-900">
                            {formatBulanLabel(rep.bulanKey)}
                          </span>
                          <span className="text-xs text-slate-500">
                            {rep.tanggalKegiatan}
                          </span>
                        </td>
                        <td className="px-3.5 py-3 text-right font-semibold text-teal-800 whitespace-nowrap">
                          {cov}% ({sums.totalHadir}/{sums.totalSasaran})
                        </td>
                        <td className="px-3.5 py-3 whitespace-nowrap">
                          <StatusBadge status={rep.status} />
                        </td>
                        <td className="px-3.5 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              aria-label={`Edit Laporan ${p?.nama ?? rep.id} ${rep.bulanKey}`}
                              onClick={() => openEditReport(rep)}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                              Edit
                            </button>
                            <button
                              type="button"
                              aria-label={`Hapus Laporan ${p?.nama ?? rep.id} ${rep.bulanKey}`}
                              onClick={() =>
                                setConfirmDelete({
                                  entity: 'Laporan Hari Buka',
                                  id: rep.id,
                                  label: `${p?.nama ?? rep.posyanduId} (${formatBulanLabel(rep.bulanKey)})`,
                                  detail:
                                    'Laporan kegiatan Hari Buka ini akan dihapus permanen dari rekap Puskesmas.',
                                })
                              }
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
        )}

        {/* Section 3: Kunjungan Rumah CRUD */}
        {section === 'kunjungan' && (
          <div className="mt-4 max-h-[540px] overflow-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-slate-700">
                <tr>
                  <th className="px-3.5 py-3 font-semibold">Posyandu</th>
                  <th className="px-3.5 py-3 font-semibold">Tanggal</th>
                  <th className="px-3.5 py-3 text-right font-semibold">
                    Rumah &amp; Sasaran
                  </th>
                  <th className="px-3.5 py-3 font-semibold">Tindak Lanjut</th>
                  <th className="px-3.5 py-3 text-right font-semibold">
                    Aksi Admin
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {filteredVisits.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-base text-slate-500"
                    >
                      Belum ada data kunjungan rumah yang sesuai filter.
                    </td>
                  </tr>
                ) : (
                  filteredVisits.map((v) => {
                    const p = posyanduMap.get(v.posyanduId);
                    const totalSasaran = Object.values(
                      v.sasaranDikunjungi
                    ).reduce((a, b) => a + b, 0);
                    return (
                      <tr key={v.id} className="hover:bg-slate-50/70">
                        <td className="px-3.5 py-3">
                          <span className="block font-bold text-slate-900">
                            {p?.nama ?? v.posyanduId}
                          </span>
                          <span className="text-xs text-slate-500">
                            {p?.desa ?? '-'}
                          </span>
                        </td>
                        <td className="px-3.5 py-3 text-slate-700 whitespace-nowrap">
                          {v.tanggalKunjungan}
                        </td>
                        <td className="px-3.5 py-3 text-right font-semibold text-slate-900 whitespace-nowrap">
                          {v.jumlahRumah} rumah ({totalSasaran} jiwa)
                        </td>
                        <td className="px-3.5 py-3 text-slate-700">
                          {v.tindakLanjut.join(', ') || '-'}
                        </td>
                        <td className="px-3.5 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              aria-label={`Edit Kunjungan ${p?.nama ?? v.id} ${v.tanggalKunjungan}`}
                              onClick={() => openEditVisit(v)}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                              Edit
                            </button>
                            <button
                              type="button"
                              aria-label={`Hapus Kunjungan ${p?.nama ?? v.id} ${v.tanggalKunjungan}`}
                              onClick={() =>
                                setConfirmDelete({
                                  entity: 'Kunjungan Rumah',
                                  id: v.id,
                                  label: `${p?.nama ?? v.posyanduId} (${v.tanggalKunjungan})`,
                                  detail:
                                    'Catatan kunjungan rumah ini akan dihapus permanen.',
                                })
                              }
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
        )}

        {/* Section 4: Pengaturan Wilayah & Log Audit */}
        {section === 'pengaturan' && (
          <div className="mt-5 grid grid-cols-1 gap-6 border-t border-slate-100 pt-5 lg:grid-cols-12">
            {/* Pengaturan Puskesmas & Periode */}
            <form
              onSubmit={handleSaveSettings}
              className="space-y-4 lg:col-span-5"
            >
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Pengaturan Wilayah, Pejabat &amp; Periode Aktif
                </h3>
                <p className="text-sm text-slate-600">
                  Perubahan otomatis diterapkan ke header laporan, beranda kader, dan rekap Microsite.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="set-puskesmas"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Nama Puskesmas
                  </label>
                  <input
                    id="set-puskesmas"
                    type="text"
                    value={settingsForm.puskesmas}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({
                        ...prev,
                        puskesmas: e.target.value,
                      }))
                    }
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="set-noreg"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    No. Registrasi Puskesmas
                  </label>
                  <input
                    id="set-noreg"
                    type="text"
                    value={settingsForm.noRegistrasi}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({
                        ...prev,
                        noRegistrasi: e.target.value,
                      }))
                    }
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="set-periode"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Periode Bulan Aktif (YYYY-MM)
                  </label>
                  <input
                    id="set-periode"
                    type="month"
                    value={settingsForm.activeBulanKey}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({
                        ...prev,
                        activeBulanKey: e.target.value,
                      }))
                    }
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="set-kabupaten"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Kabupaten / Kota
                  </label>
                  <input
                    id="set-kabupaten"
                    type="text"
                    value={settingsForm.kabupaten}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({
                        ...prev,
                        kabupaten: e.target.value,
                      }))
                    }
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="set-kepala"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Kepala UPTD Puskesmas
                  </label>
                  <input
                    id="set-kepala"
                    type="text"
                    value={settingsForm.kepalaPuskesmas}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({
                        ...prev,
                        kepalaPuskesmas: e.target.value,
                      }))
                    }
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="set-promkes"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Petugas Promkes / Verifikator
                  </label>
                  <input
                    id="set-promkes"
                    type="text"
                    value={settingsForm.petugasPromkes}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({
                        ...prev,
                        petugasPromkes: e.target.value,
                      }))
                    }
                    className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              {settingsError && (
                <p role="alert" className="text-sm font-semibold text-rose-700">
                  {settingsError}
                </p>
              )}

              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                Simpan Pengaturan Sistem
              </button>

              {/* Draft Management */}
              <div className="border-t border-slate-200 pt-4">
                <h4 className="text-sm font-bold text-slate-900">
                  Draft Laporan Kader Belum Terkirim ({draftEntries.length})
                </h4>
                {draftEntries.length === 0 ? (
                  <p className="mt-1 text-sm text-slate-500">
                    Tidak ada draft kader yang tersimpan saat ini.
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {draftEntries.map((d) => {
                      const p = posyanduMap.get(d.posyanduId);
                      return (
                        <li
                          key={d.posyanduId}
                          className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm"
                        >
                          <div>
                            <span className="font-semibold text-slate-900">
                              {p?.nama ?? d.posyanduId}
                            </span>
                            <span className="block text-xs text-slate-500">
                              Langkah {d.step}/4 · {d.tanggalKegiatan}
                            </span>
                          </div>
                          <button
                            type="button"
                            aria-label={`Hapus Draft ${p?.nama ?? d.posyanduId}`}
                            onClick={() =>
                              setConfirmDelete({
                                entity: 'Draft',
                                id: d.posyanduId,
                                label: p?.nama ?? d.posyanduId,
                                detail:
                                  'Draft laporan sementara milik kader untuk Posyandu ini akan dihapus.',
                              })
                            }
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Hapus
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </form>

            {/* Audit Trail Log */}
            <div className="space-y-3 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <ClipboardList
                      className="h-4 w-4 text-teal-700"
                      aria-hidden="true"
                    />
                    Log Aktivitas Audit ({filteredAuditLogs.length})
                  </h3>
                  <p className="text-sm text-slate-600">
                    Riwayat perubahan data, penambahan, penghapusan, dan verifikasi Admin.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Filter aksi log audit"
                    value={auditFilter}
                    onChange={(e) =>
                      setAuditFilter(
                        e.target.value as 'Semua' | AuditActionType
                      )
                    }
                    className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-800"
                  >
                    {AUDIT_FILTER_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt === 'Semua' ? 'Semua Aksi' : opt}
                      </option>
                    ))}
                  </select>
                  {appState.auditLogs.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearAuditLogs}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Bersihkan Log
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-[440px] overflow-auto rounded-xl border border-slate-200">
                {filteredAuditLogs.length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm text-slate-500">
                    Belum ada catatan aktivitas audit.
                  </p>
                ) : (
                  <table className="w-full text-left text-sm">
                    <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-slate-700">
                      <tr>
                        <th className="px-3 py-2.5 font-semibold">Waktu</th>
                        <th className="px-3 py-2.5 font-semibold">Aksi</th>
                        <th className="px-3 py-2.5 font-semibold">Entitas</th>
                        <th className="px-3 py-2.5 font-semibold">Ringkasan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {filteredAuditLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-50/70">
                          <td className="px-3 py-2.5 text-xs text-slate-500 whitespace-nowrap">
                            {log.timestamp.slice(0, 16).replace('T', ' ')}
                          </td>
                          <td className="px-3 py-2.5 text-xs font-bold text-teal-800 whitespace-nowrap">
                            {log.action}
                          </td>
                          <td className="px-3 py-2.5 text-xs font-semibold text-slate-700 whitespace-nowrap">
                            {log.entity}
                          </td>
                          <td className="px-3 py-2.5 text-sm text-slate-800">
                            {log.summary}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Section: Menu & Fitur Kustom Builder */}
        {section === 'fitur' && (
          <AdminFeatureManager
            builtinMenus={appState.builtinMenus}
            customFeatures={appState.customFeatures}
            onUpdateBuiltinMenu={onUpdateBuiltinMenu}
            onReorderBuiltinMenu={onReorderBuiltinMenu}
            onAddCustomFeature={onAddCustomFeature}
            onUpdateCustomFeature={onUpdateCustomFeature}
            onDeleteCustomFeature={onDeleteCustomFeature}
          />
        )}

        {/* Section: Master Options & Akun Login CRUD */}
        {section === 'master' && (
          <AdminMasterOptionsPanel
            masterOptions={appState.masterOptions}
            accounts={appState.accounts}
            currentUsername={currentUsername}
            onAddMasterOption={onAddMasterOption}
            onUpdateMasterOption={onUpdateMasterOption}
            onDeleteMasterOption={onDeleteMasterOption}
            onAddAccount={onAddAccount}
            onUpdateAccount={onUpdateAccount}
            onDeleteAccount={onDeleteAccount}
          />
        )}

        {/* Section: Tampilan Awal (Pre-Login Page CRUD) */}
        {section === 'tampilan_awal' && (
          <AdminLoginDisplayEditor
            appState={appState}
            onUpdateLoginPageConfig={onUpdateLoginPageConfig}
            onResetLoginPageConfig={onResetLoginPageConfig}
            onUpsertAnnouncement={onUpsertAnnouncement}
            onToggleAnnouncement={onToggleAnnouncement}
            onDeleteAnnouncement={onDeleteAnnouncement}
          />
        )}

        {/* Section: Firebase Firestore Cloud Sync */}
        {section === 'firebase' && (
          <AdminFirebaseSyncPanel
            appState={appState}
            firebaseUser={firebaseUser}
            firebaseAuthReady={firebaseAuthReady}
            isSyncing={isFirebaseSyncing}
            syncProgress={firebaseSyncProgress}
            lastSyncedAt={firebaseLastSyncedAt}
            cloudError={firebaseCloudError}
            autoSyncEnabled={autoSyncEnabled}
            autoSyncStatus={autoSyncStatus}
            autoSyncLastCount={autoSyncLastCount}
            onToggleAutoSync={onToggleAutoSync}
            onGoogleSignIn={onGoogleSignIn}
            onGoogleSignOut={onGoogleSignOut}
            onPushAllToFirebase={onPushAllToFirebase}
            onPullFromFirebase={onPullFromFirebase}
          />
        )}
      </div>

      {/* Section: Ringkasan Capaian */}
      {section === 'ringkasan' && (
        <AdminRingkasanPanel
          posyandus={appState.posyandus}
          kaders={appState.kaders}
          hariBukaReports={appState.hariBukaReports}
          kunjunganRumahReports={appState.kunjunganRumahReports}
          draftHariBuka={appState.draftHariBuka}
          puskesmasSettings={appState.puskesmasSettings}
        />
      )}

      {/* Section: Verifikasi Laporan */}
      {section === 'verifikasi' && (
        <AdminVerifyPanel
          posyandus={appState.posyandus}
          reports={appState.hariBukaReports}
          verifikatorName={appState.puskesmasSettings.petugasPromkes}
          onVerifyReport={onVerifyReport}
        />
      )}

      {/* Section: Pendataan PHS */}
      {section === 'phs' && (
        <PhsManagerView
          isAdmin
          records={appState.phsRecords}
          posyandus={appState.posyandus}
          desaOptions={appState.masterOptions.desaList}
          puskesmasSettings={appState.puskesmasSettings}
          onUpsertRecord={onUpsertPhsRecord}
          onDeleteRecord={onDeletePhsRecord}
        />
      )}

      {/* Section: Rekap Siap Microsite Promkes */}
      {section === 'microsite' && (
        <AdminMicrositePanel
          posyandus={appState.posyandus}
          hariBukaReports={appState.hariBukaReports}
          kunjunganRumahReports={appState.kunjunganRumahReports}
          draftHariBuka={appState.draftHariBuka}
          activeBulanKey={appState.puskesmasSettings.activeBulanKey}
        />
      )}

      {/* Section: Program Promkes & Custom Features CRUD (Jadwal Posyandu, Penyuluhan Dalam/Luar Gedung, SMD/MMD, GERMAS, dst.) */}
      {section.startsWith('feature:') && (() => {
        const featId = section.slice('feature:'.length);
        const feat = appState.customFeatures.find((f) => f.id === featId);
        if (!feat) {
          return (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
              Menu fitur ini telah dihapus atau tidak tersedia.
            </div>
          );
        }
        return (
          <CustomFeatureView
            feature={feat}
            posyandus={appState.posyandus}
            onUpsertRecord={onUpsertFeatureRecord}
            onDeleteRecord={onDeleteFeatureRecord}
            onManageFeature={() => setSection('fitur')}
          />
        );
      })()}

      {/* Modal: Add / Edit Posyandu */}
      {posyanduModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-posyandu-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 sm:items-center sm:p-4"
        >
          <form
            onSubmit={handleSavePosyanduModal}
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3
                id="modal-posyandu-title"
                className="text-lg font-bold text-slate-900"
              >
                {posyanduModal.mode === 'create'
                  ? 'Tambah Posyandu Baru'
                  : `Edit Posyandu: ${posyanduModal.form.nama}`}
              </h3>
              <button
                type="button"
                aria-label="Tutup form Posyandu"
                onClick={() => setPosyanduModal(null)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="pyd-no"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Nomor Urut
                </label>
                <input
                  id="pyd-no"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={posyanduModal.form.nomorUrut ?? 1}
                  onChange={(e) =>
                    setPosyanduModal({
                      ...posyanduModal,
                      form: {
                        ...posyanduModal.form,
                        nomorUrut: parseInt(e.target.value || '1', 10),
                      },
                    })
                  }
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="pyd-nama"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Nama Posyandu
                </label>
                <input
                  id="pyd-nama"
                  type="text"
                  required
                  value={posyanduModal.form.nama}
                  onChange={(e) =>
                    setPosyanduModal({
                      ...posyanduModal,
                      form: { ...posyanduModal.form, nama: e.target.value },
                    })
                  }
                  placeholder="Contoh: PYD Mawar 4"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="pyd-desa"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Desa / Kelurahan
                </label>
                <input
                  id="pyd-desa"
                  type="text"
                  required
                  value={posyanduModal.form.desa}
                  onChange={(e) =>
                    setPosyanduModal({
                      ...posyanduModal,
                      form: { ...posyanduModal.form, desa: e.target.value },
                    })
                  }
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="pyd-ketua"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Nama Ketua Kader
                </label>
                <input
                  id="pyd-ketua"
                  type="text"
                  value={posyanduModal.form.namaKetuaKader}
                  onChange={(e) =>
                    setPosyanduModal({
                      ...posyanduModal,
                      form: {
                        ...posyanduModal.form,
                        namaKetuaKader: e.target.value,
                      },
                    })
                  }
                  placeholder="Contoh: Ibu Siti Aminah"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="pyd-strata"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Strata Posyandu
                </label>
                <select
                  id="pyd-strata"
                  value={posyanduModal.form.strata}
                  onChange={(e) =>
                    setPosyanduModal({
                      ...posyanduModal,
                      form: {
                        ...posyanduModal.form,
                        strata: e.target.value as PosyanduStrata,
                      },
                    })
                  }
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                >
                  <option value="Purwa">Purwa</option>
                  <option value="Madya">Madya</option>
                  <option value="Utama">Utama</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="pyd-kader"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Jumlah Kader Terdaftar
                </label>
                <input
                  id="pyd-kader"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={posyanduModal.form.jumlahKaderTerdaftar}
                  onChange={(e) =>
                    setPosyanduModal({
                      ...posyanduModal,
                      form: {
                        ...posyanduModal.form,
                        jumlahKaderTerdaftar: parseInt(e.target.value || '1', 10),
                      },
                    })
                  }
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="pyd-kriteria"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Status Kriteria Aktif &amp; Siklus Hidup
                </label>
                <select
                  id="pyd-kriteria"
                  value={posyanduModal.form.statusKriteria}
                  onChange={(e) =>
                    setPosyanduModal({
                      ...posyanduModal,
                      form: {
                        ...posyanduModal.form,
                        statusKriteria: e.target.value as
                          | 'MEMENUHI'
                          | 'BELUM MEMENUHI',
                      },
                    })
                  }
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                >
                  <option value="MEMENUHI">MEMENUHI</option>
                  <option value="BELUM MEMENUHI">BELUM MEMENUHI</option>
                </select>
              </div>

              <div className="sm:col-span-2 border-t border-slate-200 pt-3">
                <p className="text-sm font-bold text-slate-900">
                  Target Sasaran Default (5 Klaster Usia)
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                  {CLUSTER_KEYS.map((key) => (
                    <div key={key}>
                      <label
                        htmlFor={`pyd-sas-${key}`}
                        className="block text-xs font-semibold text-slate-700"
                      >
                        {CLUSTER_META[key].shortLabel}
                      </label>
                      <input
                        id={`pyd-sas-${key}`}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        value={posyanduModal.form.defaultSasaran[key]}
                        onChange={(e) =>
                          setPosyanduModal({
                            ...posyanduModal,
                            form: {
                              ...posyanduModal.form,
                              defaultSasaran: {
                                ...posyanduModal.form.defaultSasaran,
                                [key]: Math.max(
                                  0,
                                  parseInt(e.target.value || '0', 10)
                                ),
                              },
                            },
                          })
                        }
                        className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-2.5 text-sm text-slate-900 tabular-nums"
                      />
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
                onClick={() => setPosyanduModal(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-teal-600 px-5 py-2 text-sm font-bold text-white hover:bg-teal-700"
              >
                Simpan Posyandu
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Add / Edit Hari Buka Report */}
      {reportModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-report-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 sm:items-center sm:p-4"
        >
          <form
            onSubmit={handleSaveReportModal}
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3
                id="modal-report-title"
                className="text-lg font-bold text-slate-900"
              >
                {reportModal.mode === 'create'
                  ? 'Tambah Laporan Hari Buka'
                  : 'Edit Laporan Hari Buka'}
              </h3>
              <button
                type="button"
                aria-label="Tutup form laporan"
                onClick={() => setReportModal(null)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="rep-posyandu"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Posyandu
                  </label>
                  <select
                    id="rep-posyandu"
                    disabled={reportModal.mode === 'edit'}
                    value={reportModal.form.posyanduId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      const p = posyanduMap.get(nextId);
                      setReportModal({
                        ...reportModal,
                        form: {
                          ...reportModal.form,
                          posyanduId: nextId,
                          kaderHadir:
                            p?.jumlahKaderTerdaftar ??
                            reportModal.form.kaderHadir,
                          clusters: p
                            ? getInitialSasaranForPosyandu(
                                p,
                                appState.hariBukaReports
                              )
                            : reportModal.form.clusters,
                        },
                      });
                    }}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900 disabled:bg-slate-100"
                  >
                    {appState.posyandus.map((p) => (
                      <option key={p.id} value={p.id}>
                        #{p.nomorUrut} {p.nama} ({p.desa})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="rep-tgl"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Tanggal Kegiatan
                  </label>
                  <input
                    id="rep-tgl"
                    type="date"
                    required
                    value={reportModal.form.tanggalKegiatan}
                    onChange={(e) =>
                      setReportModal({
                        ...reportModal,
                        form: {
                          ...reportModal.form,
                          tanggalKegiatan: e.target.value,
                        },
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label
                    htmlFor="rep-kader"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Jumlah Kader Hadir
                  </label>
                  <input
                    id="rep-kader"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={reportModal.form.kaderHadir}
                    onChange={(e) =>
                      setReportModal({
                        ...reportModal,
                        form: {
                          ...reportModal.form,
                          kaderHadir: Math.max(
                            1,
                            parseInt(e.target.value || '1', 10)
                          ),
                        },
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label
                    htmlFor="rep-status"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Status Verifikasi
                  </label>
                  <select
                    id="rep-status"
                    value={reportModal.form.status}
                    onChange={(e) =>
                      setReportModal({
                        ...reportModal,
                        form: {
                          ...reportModal.form,
                          status: e.target.value as ReportStatus,
                        },
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                  >
                    {REPORT_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="rep-ilp"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Layanan Semua Usia (ILP)
                  </label>
                  <select
                    id="rep-ilp"
                    value={reportModal.form.melayaniSemuaUsia ? 'ya' : 'belum'}
                    onChange={(e) =>
                      setReportModal({
                        ...reportModal,
                        form: {
                          ...reportModal.form,
                          melayaniSemuaUsia: e.target.value === 'ya',
                        },
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                  >
                    <option value="ya">Ya, Melayani Semua Usia</option>
                    <option value="belum">Belum Semua Usia</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="rep-pmt"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Status PMT
                  </label>
                  <select
                    id="rep-pmt"
                    value={reportModal.form.statusPmt}
                    onChange={(e) =>
                      setReportModal({
                        ...reportModal,
                        form: {
                          ...reportModal.form,
                          statusPmt: e.target.value as PmtStatus,
                        },
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                  >
                    {PMT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 5 Cluster Metrics */}
              <div className="border-t border-slate-200 pt-3">
                <p className="text-sm font-bold text-slate-900">
                  Data Kehadiran 5 Klaster Usia
                </p>
                <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-slate-700">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Klaster</th>
                        <th className="px-3 py-2 font-semibold">Sasaran</th>
                        <th className="px-3 py-2 font-semibold">Hadir</th>
                        <th className="px-3 py-2 font-semibold">Dirujuk</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {CLUSTER_KEYS.map((key: ClusterKey) => {
                        const m: ClusterMetrics = reportModal.form.clusters[key];
                        return (
                          <tr key={key}>
                            <td className="px-3 py-2 font-medium text-slate-800">
                              {CLUSTER_META[key].shortLabel}
                            </td>
                            {(['sasaran', 'hadir', 'dirujuk'] as const).map(
                              (field) => (
                                <td key={field} className="px-3 py-1.5">
                                  <input
                                    type="number"
                                    inputMode="numeric"
                                    min={0}
                                    aria-label={`${CLUSTER_META[key].shortLabel} ${field}`}
                                    value={m[field]}
                                    onChange={(e) => {
                                      const val = Math.max(
                                        0,
                                        parseInt(e.target.value || '0', 10)
                                      );
                                      setReportModal({
                                        ...reportModal,
                                        form: {
                                          ...reportModal.form,
                                          clusters: {
                                            ...reportModal.form.clusters,
                                            [key]: { ...m, [field]: val },
                                          },
                                        },
                                      });
                                    }}
                                    className="min-h-[36px] w-20 rounded-lg border border-slate-300 px-2 text-sm text-slate-900 tabular-nums"
                                  />
                                </td>
                              )
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Topik & Sumber Dana */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    Topik Penyuluhan
                  </p>
                  <div className="mt-1.5 space-y-1.5">
                    {appState.masterOptions.topikPenyuluhan.map((topic) => (
                      <label
                        key={topic}
                        className="flex items-center gap-2 text-sm text-slate-700"
                      >
                        <input
                          type="checkbox"
                          checked={reportModal.form.topikPenyuluhan.includes(
                            topic
                          )}
                          onChange={() => {
                            const exists =
                              reportModal.form.topikPenyuluhan.includes(topic);
                            setReportModal({
                              ...reportModal,
                              form: {
                                ...reportModal.form,
                                topikPenyuluhan: exists
                                  ? reportModal.form.topikPenyuluhan.filter(
                                      (t) => t !== topic
                                    )
                                  : [...reportModal.form.topikPenyuluhan, topic],
                              },
                            });
                          }}
                          className="h-4 w-4 rounded border-slate-300 text-teal-600"
                        />
                        <span>{topic}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    Sumber Dana
                  </p>
                  <div className="mt-1.5 space-y-1.5">
                    {appState.masterOptions.sumberDana.map((dana) => (
                      <label
                        key={dana}
                        className="flex items-center gap-2 text-sm text-slate-700"
                      >
                        <input
                          type="checkbox"
                          checked={reportModal.form.sumberDana.includes(dana)}
                          onChange={() => {
                            const exists =
                              reportModal.form.sumberDana.includes(dana);
                            setReportModal({
                              ...reportModal,
                              form: {
                                ...reportModal.form,
                                sumberDana: exists
                                  ? reportModal.form.sumberDana.filter(
                                      (d) => d !== dana
                                    )
                                  : [...reportModal.form.sumberDana, dana],
                              },
                            });
                          }}
                          className="h-4 w-4 rounded border-slate-300 text-teal-600"
                        />
                        <span>{dana}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="rep-catatan-admin"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Catatan Admin Promkes
                </label>
                <textarea
                  id="rep-catatan-admin"
                  rows={2}
                  value={reportModal.form.catatanAdmin}
                  onChange={(e) =>
                    setReportModal({
                      ...reportModal,
                      form: {
                        ...reportModal.form,
                        catatanAdmin: e.target.value,
                      },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <DocumentationPhotoInput
                inputId="audit-rep-doc-photo"
                fotoDataUrl={reportModal.form.fotoDataUrl}
                fotoLabel={reportModal.form.fotoLabel}
                label="Foto / Dokumentasi Hari Buka (opsional)"
                onChange={(next) =>
                  setReportModal((prev) =>
                    prev
                      ? {
                          ...prev,
                          form: {
                            ...prev.form,
                            fotoDataUrl: next.fotoDataUrl,
                            fotoLabel: next.fotoLabel,
                          },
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
                onClick={() => setReportModal(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-teal-600 px-5 py-2 text-sm font-bold text-white hover:bg-teal-700"
              >
                Simpan Laporan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Add / Edit Kunjungan Rumah */}
      {visitModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-visit-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 sm:items-center sm:p-4"
        >
          <form
            onSubmit={handleSaveVisitModal}
            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3
                id="modal-visit-title"
                className="text-lg font-bold text-slate-900"
              >
                {visitModal.mode === 'create'
                  ? 'Tambah Kunjungan Rumah'
                  : 'Edit Kunjungan Rumah'}
              </h3>
              <button
                type="button"
                aria-label="Tutup form kunjungan"
                onClick={() => setVisitModal(null)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="visit-posyandu"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Posyandu
                  </label>
                  <select
                    id="visit-posyandu"
                    value={visitModal.form.posyanduId}
                    onChange={(e) =>
                      setVisitModal({
                        ...visitModal,
                        form: {
                          ...visitModal.form,
                          posyanduId: e.target.value,
                        },
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                  >
                    {appState.posyandus.map((p) => (
                      <option key={p.id} value={p.id}>
                        #{p.nomorUrut} {p.nama} ({p.desa})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="visit-tgl"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Tanggal Kunjungan
                  </label>
                  <input
                    id="visit-tgl"
                    type="date"
                    required
                    value={visitModal.form.tanggalKunjungan}
                    onChange={(e) =>
                      setVisitModal({
                        ...visitModal,
                        form: {
                          ...visitModal.form,
                          tanggalKunjungan: e.target.value,
                        },
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label
                    htmlFor="visit-rumah"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Jumlah Rumah Dikunjungi
                  </label>
                  <input
                    id="visit-rumah"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={visitModal.form.jumlahRumah}
                    onChange={(e) =>
                      setVisitModal({
                        ...visitModal,
                        form: {
                          ...visitModal.form,
                          jumlahRumah: Math.max(
                            1,
                            parseInt(e.target.value || '1', 10)
                          ),
                        },
                      })
                    }
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Sasaran Dikunjungi per Klaster
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                  {CLUSTER_KEYS.map((key) => (
                    <div key={key}>
                      <label
                        htmlFor={`visit-sas-${key}`}
                        className="block text-xs font-semibold text-slate-700"
                      >
                        {CLUSTER_META[key].shortLabel}
                      </label>
                      <input
                        id={`visit-sas-${key}`}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        value={visitModal.form.sasaranDikunjungi[key]}
                        onChange={(e) =>
                          setVisitModal({
                            ...visitModal,
                            form: {
                              ...visitModal.form,
                              sasaranDikunjungi: {
                                ...visitModal.form.sasaranDikunjungi,
                                [key]: Math.max(
                                  0,
                                  parseInt(e.target.value || '0', 10)
                                ),
                              },
                            },
                          })
                        }
                        className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-2 text-sm text-slate-900 tabular-nums"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Tindak Lanjut
                </p>
                <div className="mt-1.5 space-y-1.5">
                  {appState.masterOptions.tindakLanjut.map((opt) => (
                    <label
                      key={opt}
                      className="flex items-center gap-2 text-sm text-slate-700"
                    >
                      <input
                        type="checkbox"
                        checked={visitModal.form.tindakLanjut.includes(opt)}
                        onChange={() => {
                          const exists =
                            visitModal.form.tindakLanjut.includes(opt);
                          setVisitModal({
                            ...visitModal,
                            form: {
                              ...visitModal.form,
                              tindakLanjut: exists
                                ? visitModal.form.tindakLanjut.filter(
                                    (t) => t !== opt
                                  )
                                : [...visitModal.form.tindakLanjut, opt],
                            },
                          });
                        }}
                        className="h-4 w-4 rounded border-slate-300 text-teal-600"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="visit-catatan"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Catatan Kunjungan
                </label>
                <textarea
                  id="visit-catatan"
                  rows={2}
                  value={visitModal.form.catatan ?? ''}
                  onChange={(e) =>
                    setVisitModal({
                      ...visitModal,
                      form: { ...visitModal.form, catatan: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>

              <DocumentationPhotoInput
                inputId="audit-visit-doc-photo"
                fotoDataUrl={visitModal.form.fotoDataUrl}
                fotoLabel={visitModal.form.fotoLabel}
                label="Foto / Dokumentasi Kunjungan Rumah (opsional)"
                onChange={(next) =>
                  setVisitModal((prev) =>
                    prev
                      ? {
                          ...prev,
                          form: {
                            ...prev.form,
                            fotoDataUrl: next.fotoDataUrl,
                            fotoLabel: next.fotoLabel,
                          },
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
                onClick={() => setVisitModal(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-teal-600 px-5 py-2 text-sm font-bold text-white hover:bg-teal-700"
              >
                Simpan Kunjungan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Add / Edit Kader */}
      {kaderModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-kader-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 sm:items-center sm:p-4"
        >
          <form
            onSubmit={handleSaveKaderModal}
            className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3
                id="modal-kader-title"
                className="text-lg font-bold text-slate-900"
              >
                {kaderModal.mode === 'create'
                  ? 'Tambah Kader Baru'
                  : `Edit Kader: ${kaderModal.form.nama}`}
              </h3>
              <button
                type="button"
                aria-label="Tutup form Kader"
                onClick={() => setKaderModal(null)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="kdr-no"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Nomor Urut Kader
                </label>
                <input
                  id="kdr-no"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={kaderModal.form.nomorUrut ?? 1}
                  onChange={(e) =>
                    setKaderModal({
                      ...kaderModal,
                      form: {
                        ...kaderModal.form,
                        nomorUrut: parseInt(e.target.value || '1', 10),
                      },
                    })
                  }
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="kdr-jk"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Jenis Kelamin
                </label>
                <select
                  id="kdr-jk"
                  value={kaderModal.form.jenisKelamin}
                  onChange={(e) =>
                    setKaderModal({
                      ...kaderModal,
                      form: {
                        ...kaderModal.form,
                        jenisKelamin: e.target.value as 'P' | 'L',
                      },
                    })
                  }
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                >
                  <option value="P">Perempuan (P)</option>
                  <option value="L">Laki-laki (L)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="kdr-nama"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Nama Lengkap Kader
                </label>
                <input
                  id="kdr-nama"
                  type="text"
                  required
                  value={kaderModal.form.nama}
                  onChange={(e) =>
                    setKaderModal({
                      ...kaderModal,
                      form: { ...kaderModal.form, nama: e.target.value },
                    })
                  }
                  placeholder="Contoh: Ibu Siti Aminah"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="kdr-usia"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Usia (Tahun, opsional)
                </label>
                <input
                  id="kdr-usia"
                  type="number"
                  inputMode="numeric"
                  min={15}
                  max={99}
                  value={kaderModal.form.usia ?? ''}
                  onChange={(e) =>
                    setKaderModal({
                      ...kaderModal,
                      form: {
                        ...kaderModal.form,
                        usia: e.target.value.trim()
                          ? parseInt(e.target.value, 10)
                          : null,
                      },
                    })
                  }
                  placeholder="Kosongkan jika belum ada"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="kdr-tingkatan"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Tingkatan Kader
                </label>
                <select
                  id="kdr-tingkatan"
                  value={kaderModal.form.tingkatan}
                  onChange={(e) => {
                    const nextTingkatan = e.target.value as KaderTingkatan;
                    setKaderModal({
                      ...kaderModal,
                      form: {
                        ...kaderModal.form,
                        tingkatan: nextTingkatan,
                      },
                    });
                  }}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                >
                  {KADER_TINGKATAN_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="kdr-posyandu"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Posyandu Penugasan
                </label>
                <select
                  id="kdr-posyandu"
                  value={kaderModal.form.posyanduId}
                  onChange={(e) =>
                    setKaderModal({
                      ...kaderModal,
                      form: {
                        ...kaderModal.form,
                        posyanduId: e.target.value,
                      },
                    })
                  }
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                >
                  {[...appState.posyandus]
                    .sort((a, b) => a.nomorUrut - b.nomorUrut)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        #{p.nomorUrut} {p.nama} ({p.desa})
                      </option>
                    ))}
                </select>
              </div>

              <div className="sm:col-span-2 pt-1">
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={kaderModal.form.pelatihan25Keterampilan}
                    onChange={(e) =>
                      setKaderModal({
                        ...kaderModal,
                        form: {
                          ...kaderModal.form,
                          pelatihan25Keterampilan: e.target.checked,
                        },
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-teal-600"
                  />
                  <span>Sudah Pelatihan / Penilaian 25 Keterampilan Dasar</span>
                </label>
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
                onClick={() => setKaderModal(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-teal-600 px-5 py-2 text-sm font-bold text-white hover:bg-teal-700"
              >
                Simpan Kader
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3
                  id="confirm-delete-title"
                  className="text-lg font-bold text-slate-900"
                >
                  Hapus {confirmDelete.entity}?
                </h3>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {confirmDelete.label}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  {confirmDelete.detail}
                </p>
              </div>
            </div>

            {modalError && (
              <p role="alert" className="mt-3 text-sm font-semibold text-rose-700">
                {modalError}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(null);
                  setModalError('');
                }}
                className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleExecuteConfirmDelete}
                className="min-h-[42px] rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700"
              >
                Ya, Hapus Data
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

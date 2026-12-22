import { useState } from 'react';
import {
  Award,
  Building2,
  Cloud,
  Home,
  Layers,
  Save,
  TrendingUp,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AppState,
  BuiltinMenuConfig,
  BuiltinMenuKey,
  CustomFeatureValue,
  HariBukaReport,
  KunjunganRumahReport,
  LoginPageConfig,
  PhsFamilyRecord,
  PuskesmasSettings,
  ReportStatus,
} from '../types/posyandu';
import type { KaderFormInput, PosyanduFormInput } from '../utils/adminAuditLogic';
import type {
  AccountFormInput,
  CustomFeatureInput,
  MasterOptionCategory,
} from '../utils/adminFeatureLogic';
import type { PublicAnnouncementInput } from '../utils/loginConfigLogic';
import type { UploadProgress } from '../utils/firebaseSync';
import {
  computeAdminSummary,
  computeKaderCapacitySummary,
  formatBulanLabel,
} from '../utils/posyanduLogic';
import type { AuditSection } from './AdminAuditPanel';
import { AdminAuditPanel } from './AdminAuditPanel';
import type { AutoSyncStatus } from './AdminFirebaseSyncPanel';
import { AdminMicrositePanel } from './AdminMicrositePanel';
import { AdminRingkasanPanel } from './AdminRingkasanPanel';
import { AdminVerifyPanel } from './AdminVerifyPanel';
import { CustomFeatureView } from './CustomFeatureView';
import { PhsManagerView } from './PhsManagerView';

interface AdminPromkesViewProps {
  appState: AppState;
  currentUsername: string;
  onVerifyReport: (
    reportId: string,
    status: ReportStatus,
    catatanAdmin: string
  ) => void;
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
  onSaveAllData: () => void;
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
  onAddAccount: (
    input: AccountFormInput
  ) => Promise<{ ok: boolean; error?: string }>;
  onUpdateAccount: (
    accountId: string,
    input: AccountFormInput
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteAccount: (accountId: string) => { ok: boolean; error?: string };
  onUpsertPhsRecord: (
    record: PhsFamilyRecord,
    mode: 'create' | 'edit'
  ) => { ok: boolean; error?: string };
  onDeletePhsRecord: (recordId: string) => { ok: boolean; error?: string };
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
  isFirebaseAdmin?: boolean;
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

type AdminTab = BuiltinMenuKey | `custom:${string}`;

export function AdminPromkesView({
  appState,
  currentUsername,
  onVerifyReport,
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
  onSaveAllData,
  onAddMasterOption,
  onUpdateMasterOption,
  onDeleteMasterOption,
  onUpdateBuiltinMenu,
  onReorderBuiltinMenu,
  onAddCustomFeature,
  onUpdateCustomFeature,
  onDeleteCustomFeature,
  onUpsertFeatureRecord,
  onDeleteFeatureRecord,
  onAddAccount,
  onUpdateAccount,
  onDeleteAccount,
  onUpsertPhsRecord,
  onDeletePhsRecord,
  onUpdateLoginPageConfig,
  onResetLoginPageConfig,
  onUpsertAnnouncement,
  onToggleAnnouncement,
  onDeleteAnnouncement,
  firebaseUser,
  firebaseAuthReady,
  isFirebaseAdmin = false,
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
}: AdminPromkesViewProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('ringkasan');
  const [auditInitialSection, setAuditInitialSection] =
    useState<AuditSection>('posyandu');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDesa, setSelectedDesa] = useState('Semua');

  const {
    posyandus,
    kaders,
    hariBukaReports,
    kunjunganRumahReports,
    draftHariBuka,
    puskesmasSettings,
  } = appState;
  const activeBulanKey = puskesmasSettings.activeBulanKey;

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredPosyandus = posyandus.filter((p) => {
    const matchDesa = selectedDesa === 'Semua' || p.desa === selectedDesa;
    const matchQuery =
      !normalizedQuery ||
      p.nama.toLowerCase().includes(normalizedQuery) ||
      p.desa.toLowerCase().includes(normalizedQuery) ||
      p.namaKetuaKader.toLowerCase().includes(normalizedQuery);
    return matchDesa && matchQuery;
  });

  const summary = computeAdminSummary(
    posyandus,
    hariBukaReports,
    kunjunganRumahReports,
    activeBulanKey
  );
  const kaderCap = computeKaderCapacitySummary(kaders);
  const draftPosyanduNames = Object.keys(draftHariBuka)
    .map((pydId) => posyandus.find((p) => p.id === pydId)?.nama)
    .filter((name): name is string => Boolean(name));

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Header & Tabs */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl text-balance">
              Dashboard Admin Promkes Puskesmas
            </h1>
            <p className="mt-1 text-base text-slate-600">
              {puskesmasSettings.puskesmas} (Reg. {puskesmasSettings.noRegistrasi}) ·{' '}
              {puskesmasSettings.kabupaten} · Periode{' '}
              {formatBulanLabel(activeBulanKey)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {firebaseUser && isFirebaseAdmin ? (
              <span className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 whitespace-nowrap">
                <Cloud className="h-4 w-4 shrink-0" aria-hidden="true" />
                Live Firebase aktif
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuditInitialSection('firebase');
                  setActiveTab('audit');
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Cloud className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                Hubungkan Live Firebase
              </button>
            )}
            <button
              type="button"
              onClick={onSaveAllData}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700 whitespace-nowrap shrink-0"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Simpan Perubahan Data
            </button>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Menu Admin Promkes"
          className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1"
        >
          {[...appState.builtinMenus]
            .sort((a, b) => a.order - b.order)
            .filter((m) => m.visible || m.key === 'audit')
            .map((menu) => (
              <button
                key={menu.key}
                type="button"
                role="tab"
                aria-selected={activeTab === menu.key}
                onClick={() => {
                  if (menu.key === 'audit') setAuditInitialSection('posyandu');
                  setActiveTab(menu.key);
                }}
                className={`min-h-[44px] rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  activeTab === menu.key
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {menu.key === 'verifikasi'
                  ? `${menu.label} (${summary.menungguVerifikasi})`
                  : menu.key === 'phs'
                    ? `${menu.label} (${appState.phsRecords.length})`
                    : menu.label}
              </button>
            ))}

          {appState.customFeatures
            .filter(
              (f) =>
                f.aktif &&
                (f.targetRole === 'admin' || f.targetRole === 'semua')
            )
            .sort((a, b) => a.urutan - b.urutan)
            .map((feat) => {
              const tabId: AdminTab = `custom:${feat.id}`;
              return (
                <button
                  key={feat.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tabId}
                  onClick={() => setActiveTab(tabId)}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    activeTab === tabId
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {feat.namaMenu} ({feat.records.length})
                  </span>
                </button>
              );
            })}
        </div>
      </div>

      {/* KPI Summary Cards */}
      <section
        aria-label="Ringkasan Indikator Puskesmas"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-sm font-semibold">Posyandu Aktif Lapor</span>
            <Building2 className="h-5 w-5 text-teal-700" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
            {summary.posyanduAktifBulanIni}
            <span className="text-lg font-medium text-slate-500">
              /{summary.totalPosyandu}
            </span>
          </p>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            {summary.posyanduTerverifikasi} terverifikasi ·{' '}
            {summary.menungguVerifikasi} menunggu
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-sm font-semibold">Cakupan Layanan ILP</span>
            <TrendingUp className="h-5 w-5 text-teal-700" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-bold text-teal-700 tabular-nums">
            {summary.rataRataCakupanIlp}%
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Rata-rata kehadiran 5 klaster usia
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-sm font-semibold">Kunjungan Rumah</span>
            <Home className="h-5 w-5 text-teal-700" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
            {summary.totalKunjunganRumah}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Total rumah dikunjungi bulan ini
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-600">
            <span className="text-sm font-semibold">Database Kader Terdaftar</span>
            <Award className="h-5 w-5 text-teal-700" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
            {kaderCap.totalKader}{' '}
            <span className="text-base font-normal text-slate-600">kader</span>
          </p>
          <p className="mt-1 text-sm text-slate-600 tabular-nums">
            Utama {kaderCap.tingkatanCounts.UTAMA} · Madya{' '}
            {kaderCap.tingkatanCounts.MADYA} · Purwa{' '}
            {kaderCap.tingkatanCounts.PURWA}
          </p>
        </div>
      </section>

      {activeTab === 'ringkasan' && (
        <AdminRingkasanPanel
          posyandus={posyandus}
          kaders={kaders}
          hariBukaReports={hariBukaReports}
          kunjunganRumahReports={kunjunganRumahReports}
          draftHariBuka={draftHariBuka}
          puskesmasSettings={puskesmasSettings}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          selectedDesa={selectedDesa}
          onSelectedDesaChange={setSelectedDesa}
        />
      )}

      {activeTab === 'verifikasi' && (
        <AdminVerifyPanel
          posyandus={posyandus}
          reports={hariBukaReports}
          verifikatorName={puskesmasSettings.petugasPromkes}
          draftPosyanduNames={draftPosyanduNames}
          onVerifyReport={onVerifyReport}
        />
      )}

      {activeTab === 'phs' && (
        <PhsManagerView
          isAdmin
          records={appState.phsRecords}
          posyandus={posyandus}
          desaOptions={appState.masterOptions.desaList}
          puskesmasSettings={puskesmasSettings}
          onUpsertRecord={onUpsertPhsRecord}
          onDeleteRecord={onDeletePhsRecord}
        />
      )}

      {activeTab === 'audit' && (
        <AdminAuditPanel
          key={auditInitialSection}
          appState={appState}
          currentUsername={currentUsername}
          initialSection={auditInitialSection}
          onVerifyReport={onVerifyReport}
          onUpsertPhsRecord={onUpsertPhsRecord}
          onDeletePhsRecord={onDeletePhsRecord}
          onUpsertFeatureRecord={onUpsertFeatureRecord}
          onDeleteFeatureRecord={onDeleteFeatureRecord}
          onAddPosyandu={onAddPosyandu}
          onUpdatePosyandu={onUpdatePosyandu}
          onDeletePosyandu={onDeletePosyandu}
          onAddKader={onAddKader}
          onUpdateKader={onUpdateKader}
          onDeleteKader={onDeleteKader}
          onUpsertReport={onUpsertReport}
          onDeleteReport={onDeleteReport}
          onUpsertVisit={onUpsertVisit}
          onDeleteVisit={onDeleteVisit}
          onDeleteDraft={onDeleteDraft}
          onUpdateSettings={onUpdateSettings}
          onClearAuditLogs={onClearAuditLogs}
          onAddMasterOption={onAddMasterOption}
          onUpdateMasterOption={onUpdateMasterOption}
          onDeleteMasterOption={onDeleteMasterOption}
          onUpdateBuiltinMenu={onUpdateBuiltinMenu}
          onReorderBuiltinMenu={onReorderBuiltinMenu}
          onAddCustomFeature={onAddCustomFeature}
          onUpdateCustomFeature={onUpdateCustomFeature}
          onDeleteCustomFeature={onDeleteCustomFeature}
          onAddAccount={onAddAccount}
          onUpdateAccount={onUpdateAccount}
          onDeleteAccount={onDeleteAccount}
          onUpdateLoginPageConfig={onUpdateLoginPageConfig}
          onResetLoginPageConfig={onResetLoginPageConfig}
          onUpsertAnnouncement={onUpsertAnnouncement}
          onToggleAnnouncement={onToggleAnnouncement}
          onDeleteAnnouncement={onDeleteAnnouncement}
          firebaseUser={firebaseUser}
          firebaseAuthReady={firebaseAuthReady}
          isFirebaseSyncing={isFirebaseSyncing}
          firebaseSyncProgress={firebaseSyncProgress}
          firebaseLastSyncedAt={firebaseLastSyncedAt}
          firebaseCloudError={firebaseCloudError}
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

      {activeTab.startsWith('custom:') && (() => {
        const featId = activeTab.slice('custom:'.length);
        const feat = appState.customFeatures.find((f) => f.id === featId);
        if (!feat) {
          return (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
              Fitur ini telah dihapus atau tidak tersedia.
            </div>
          );
        }
        return (
          <CustomFeatureView
            feature={feat}
            posyandus={posyandus}
            onUpsertRecord={onUpsertFeatureRecord}
            onDeleteRecord={onDeleteFeatureRecord}
            onManageFeature={() => {
              setAuditInitialSection('fitur');
              setActiveTab('audit');
            }}
          />
        );
      })()}

      {activeTab === 'microsite' && (
        <AdminMicrositePanel
          posyandus={posyandus}
          filteredPosyandus={filteredPosyandus}
          hariBukaReports={hariBukaReports}
          kunjunganRumahReports={kunjunganRumahReports}
          draftHariBuka={draftHariBuka}
          activeBulanKey={activeBulanKey}
        />
      )}
    </div>
  );
}

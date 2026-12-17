import { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { AdminPromkesView } from './components/AdminPromkesView';
import { HariBukaWizard } from './components/HariBukaWizard';
import { Header } from './components/Header';
import { KaderHome } from './components/KaderHome';
import { KunjunganRumahForm } from './components/KunjunganRumahForm';
import { LoginScreen } from './components/LoginScreen';
import type {
  AppState,
  HariBukaDraft,
  HariBukaReport,
  KunjunganRumahReport,
  PuskesmasSettings,
  ReportStatus,
  UserRole,
} from './types/posyandu';
import type { KaderFormInput, PosyanduFormInput } from './utils/adminAuditLogic';
import {
  addKaderAdmin,
  addPosyanduAdmin,
  clearAuditLogsAdmin,
  deleteDraftAdmin,
  deleteHariBukaReportAdmin,
  deleteKaderAdmin,
  deleteKunjunganRumahAdmin,
  deletePosyanduAdmin,
  updateKaderAdmin,
  updatePosyanduAdmin,
  updatePuskesmasSettingsAdmin,
  upsertHariBukaReportAdmin,
  upsertKunjunganRumahAdmin,
  verifyHariBukaReportAdmin,
} from './utils/adminAuditLogic';
import type { AuthSession } from './utils/authLogic';
import {
  getAvailableRolesForAccount,
  getDefaultRoleForAccount,
} from './utils/authLogic';
import { getPosyanduCurrentMonthReport } from './utils/posyanduLogic';
import {
  clearAuthSession,
  loadAppState,
  loadAuthSession,
  resetAppState,
  saveAppState,
  saveAuthSession,
} from './utils/storage';

type KaderScreen = 'home' | 'hari_buka' | 'kunjungan_rumah';

export default function App() {
  const [session, setSession] = useState<AuthSession | null>(() =>
    loadAuthSession()
  );
  const [appState, setAppState] = useState<AppState>(() => loadAppState());
  const [kaderScreen, setKaderScreen] = useState<KaderScreen>('home');
  const [toastMessage, setToastMessage] = useState<string>('');

  useEffect(() => {
    saveAppState(appState);
  }, [appState]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(''), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const handleLoginSuccess = (newSession: AuthSession) => {
    saveAuthSession(newSession);
    setSession(newSession);
    setAppState((prev) => ({
      ...prev,
      activeRole: getDefaultRoleForAccount(newSession.accountType),
    }));
    setKaderScreen('home');
    showToast(`Selamat datang, ${newSession.displayName}.`);
  };

  const handleLogout = () => {
    clearAuthSession();
    setSession(null);
    setKaderScreen('home');
    setToastMessage('');
  };

  if (!session) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  const availableRoles = getAvailableRolesForAccount(session.accountType);
  const effectiveRole: UserRole = availableRoles.includes(appState.activeRole)
    ? appState.activeRole
    : getDefaultRoleForAccount(session.accountType);

  const activePosyandu =
    appState.posyandus.find((p) => p.id === appState.activePosyanduId) ??
    appState.posyandus[0];

  const handleChangeRole = (role: UserRole) => {
    if (!availableRoles.includes(role)) return;
    setAppState((prev) => ({ ...prev, activeRole: role }));
    setKaderScreen('home');
  };

  const handleSelectPosyandu = (posyanduId: string) => {
    setAppState((prev) => ({ ...prev, activePosyanduId: posyanduId }));
    setKaderScreen('home');
  };

  const handleSaveDraft = (draft: HariBukaDraft) => {
    setAppState((prev) => ({
      ...prev,
      draftHariBuka: {
        ...prev.draftHariBuka,
        [draft.posyanduId]: draft,
      },
    }));
    setKaderScreen('home');
    showToast('Draft laporan berhasil disimpan sementara di perangkat ini.');
  };

  const handleSubmitHariBuka = (report: HariBukaReport) => {
    setAppState((prev) => {
      const existingIndex = prev.hariBukaReports.findIndex(
        (r) =>
          r.id === report.id ||
          (r.posyanduId === report.posyanduId && r.bulanKey === report.bulanKey)
      );
      const nextReports = [...prev.hariBukaReports];
      if (existingIndex >= 0) {
        nextReports[existingIndex] = report;
      } else {
        nextReports.unshift(report);
      }

      const nextDrafts = { ...prev.draftHariBuka };
      delete nextDrafts[report.posyanduId];

      return {
        ...prev,
        hariBukaReports: nextReports,
        draftHariBuka: nextDrafts,
      };
    });
    setKaderScreen('home');
    showToast('Laporan kegiatan Posyandu berhasil dikirim ke Puskesmas.');
  };

  const handleSubmitKunjungan = (visit: KunjunganRumahReport) => {
    setAppState((prev) => ({
      ...prev,
      kunjunganRumahReports: [visit, ...prev.kunjunganRumahReports],
    }));
    setKaderScreen('home');
    showToast('Laporan kunjungan rumah berhasil disimpan.');
  };

  const handleVerifyReport = (
    reportId: string,
    status: ReportStatus,
    catatanAdmin: string
  ) => {
    setAppState((prev) =>
      verifyHariBukaReportAdmin(
        prev,
        reportId,
        status,
        catatanAdmin,
        session.username
      )
    );
    showToast(
      status === 'Sudah Diverifikasi'
        ? 'Laporan disetujui oleh Admin Promkes dan masuk rekap Puskesmas.'
        : 'Laporan dikembalikan ke kader untuk revisi.'
    );
  };

  const handleAddPosyandu = (input: PosyanduFormInput) => {
    const res = addPosyanduAdmin(appState, input, session.username);
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    showToast(`Posyandu "${res.posyandu.nama}" berhasil ditambahkan.`);
    return { ok: true };
  };

  const handleUpdatePosyandu = (id: string, input: PosyanduFormInput) => {
    const res = updatePosyanduAdmin(appState, id, input, session.username);
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    showToast('Data Posyandu berhasil diperbarui.');
    return { ok: true };
  };

  const handleDeletePosyandu = (id: string) => {
    const res = deletePosyanduAdmin(appState, id, session.username);
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    showToast('Data Posyandu telah dihapus.');
    return { ok: true };
  };

  const handleUpsertReport = (
    report: HariBukaReport,
    mode: 'create' | 'edit'
  ) => {
    const res = upsertHariBukaReportAdmin(
      appState,
      report,
      mode,
      session.username
    );
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    showToast(
      mode === 'create'
        ? 'Laporan Hari Buka berhasil ditambahkan.'
        : 'Laporan Hari Buka berhasil diperbarui.'
    );
    return { ok: true };
  };

  const handleDeleteReport = (id: string) => {
    const res = deleteHariBukaReportAdmin(appState, id, session.username);
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    showToast('Laporan Hari Buka telah dihapus.');
    return { ok: true };
  };

  const handleUpsertVisit = (
    visit: KunjunganRumahReport,
    mode: 'create' | 'edit'
  ) => {
    const res = upsertKunjunganRumahAdmin(
      appState,
      visit,
      mode,
      session.username
    );
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    showToast(
      mode === 'create'
        ? 'Catatan kunjungan rumah berhasil ditambahkan.'
        : 'Catatan kunjungan rumah berhasil diperbarui.'
    );
    return { ok: true };
  };

  const handleDeleteVisit = (id: string) => {
    const res = deleteKunjunganRumahAdmin(appState, id, session.username);
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    showToast('Catatan kunjungan rumah telah dihapus.');
    return { ok: true };
  };

  const handleDeleteDraft = (posyanduId: string) => {
    setAppState((prev) => deleteDraftAdmin(prev, posyanduId, session.username));
    showToast('Draft laporan sementara berhasil dihapus.');
  };

  const handleUpdateSettings = (settings: PuskesmasSettings) => {
    const res = updatePuskesmasSettingsAdmin(
      appState,
      settings,
      session.username
    );
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    showToast('Pengaturan wilayah dan pejabat berhasil disimpan.');
    return { ok: true };
  };

  const handleClearAuditLogs = () => {
    setAppState((prev) => clearAuditLogsAdmin(prev));
    showToast('Log aktivitas audit telah dibersihkan.');
  };

  const handleAddKader = (input: KaderFormInput) => {
    const res = addKaderAdmin(appState, input, session.username);
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    showToast(`Kader "${res.kader.nama}" berhasil ditambahkan.`);
    return { ok: true };
  };

  const handleUpdateKader = (id: string, input: KaderFormInput) => {
    const res = updateKaderAdmin(appState, id, input, session.username);
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    showToast('Data Kader berhasil diperbarui.');
    return { ok: true };
  };

  const handleDeleteKader = (id: string) => {
    const res = deleteKaderAdmin(appState, id, session.username);
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    showToast('Data Kader telah dihapus.');
    return { ok: true };
  };

  const handleSaveAllData = () => {
    saveAppState(appState);
    showToast('Seluruh perubahan data Posyandu, Kader, dan Laporan telah tersimpan.');
  };

  const handleResetDemo = () => {
    const fresh = resetAppState();
    setAppState({
      ...fresh,
      activeRole: getDefaultRoleForAccount(session.accountType),
    });
    setKaderScreen('home');
    showToast('Data simulasi awal telah dipulihkan.');
  };

  const currentMonthReport = getPosyanduCurrentMonthReport(
    activePosyandu.id,
    appState.hariBukaReports,
    appState.puskesmasSettings.activeBulanKey
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header
        session={session}
        availableRoles={availableRoles}
        activeRole={effectiveRole}
        onChangeRole={handleChangeRole}
        onResetDemo={handleResetDemo}
        onLogout={handleLogout}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="mx-auto mt-4 max-w-6xl px-4 sm:px-6"
        >
          <div className="flex items-center justify-between gap-3 rounded-xl border border-teal-300 bg-teal-50 px-4 py-3 text-base font-semibold text-teal-900">
            <div className="flex items-center gap-2.5">
              <CheckCircle2
                className="h-5 w-5 shrink-0 text-teal-700"
                aria-hidden="true"
              />
              <span>{toastMessage}</span>
            </div>
            <button
              type="button"
              aria-label="Tutup pemberitahuan"
              onClick={() => setToastMessage('')}
              className="rounded-lg p-1 text-teal-800 hover:bg-teal-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <main className="pb-12">
        {effectiveRole === 'kader' && kaderScreen === 'home' && (
          <KaderHome
            posyandus={appState.posyandus}
            kaders={appState.kaders}
            activePosyanduId={activePosyandu.id}
            activeBulanKey={appState.puskesmasSettings.activeBulanKey}
            onSelectPosyandu={handleSelectPosyandu}
            hariBukaReports={appState.hariBukaReports}
            kunjunganRumahReports={appState.kunjunganRumahReports}
            draftHariBuka={appState.draftHariBuka}
            onStartHariBuka={() => setKaderScreen('hari_buka')}
            onStartKunjunganRumah={() => setKaderScreen('kunjungan_rumah')}
          />
        )}

        {effectiveRole === 'kader' && kaderScreen === 'hari_buka' && (
          <HariBukaWizard
            posyandu={activePosyandu}
            existingReport={currentMonthReport}
            savedDraft={appState.draftHariBuka[activePosyandu.id]}
            allReports={appState.hariBukaReports}
            onSaveDraft={handleSaveDraft}
            onSubmitReport={handleSubmitHariBuka}
            onCancel={() => setKaderScreen('home')}
          />
        )}

        {effectiveRole === 'kader' && kaderScreen === 'kunjungan_rumah' && (
          <KunjunganRumahForm
            posyandu={activePosyandu}
            onSubmitVisit={handleSubmitKunjungan}
            onCancel={() => setKaderScreen('home')}
          />
        )}

        {effectiveRole === 'admin' && (
          <AdminPromkesView
            appState={appState}
            onVerifyReport={handleVerifyReport}
            onAddPosyandu={handleAddPosyandu}
            onUpdatePosyandu={handleUpdatePosyandu}
            onDeletePosyandu={handleDeletePosyandu}
            onAddKader={handleAddKader}
            onUpdateKader={handleUpdateKader}
            onDeleteKader={handleDeleteKader}
            onUpsertReport={handleUpsertReport}
            onDeleteReport={handleDeleteReport}
            onUpsertVisit={handleUpsertVisit}
            onDeleteVisit={handleDeleteVisit}
            onDeleteDraft={handleDeleteDraft}
            onUpdateSettings={handleUpdateSettings}
            onClearAuditLogs={handleClearAuditLogs}
            onSaveAllData={handleSaveAllData}
          />
        )}
      </main>
    </div>
  );
}

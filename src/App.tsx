import { useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { CheckCircle2, X } from 'lucide-react';
import { auth, googleProvider, testConnection } from './lib/firebase';
import type { AutoSyncStatus } from './components/AdminFirebaseSyncPanel';
import { AdminPromkesView } from './components/AdminPromkesView';
import { CustomFeatureView } from './components/CustomFeatureView';
import { HariBukaWizard } from './components/HariBukaWizard';
import { Header } from './components/Header';
import { KaderHome } from './components/KaderHome';
import { KunjunganRumahForm } from './components/KunjunganRumahForm';
import { LoginScreen } from './components/LoginScreen';
import { PhsManagerView } from './components/PhsManagerView';
import type {
  AppState,
  BuiltinMenuConfig,
  BuiltinMenuKey,
  CustomFeatureValue,
  HariBukaDraft,
  HariBukaReport,
  KunjunganRumahReport,
  LoginPageConfig,
  PhsFamilyRecord,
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
import type {
  AccountFormInput,
  CustomFeatureInput,
  MasterOptionCategory,
} from './utils/adminFeatureLogic';
import {
  addAccountAdmin,
  addCustomFeatureAdmin,
  addMasterOptionAdmin,
  deleteAccountAdmin,
  deleteCustomFeatureAdmin,
  deleteCustomFeatureRecordAdmin,
  deleteMasterOptionAdmin,
  reorderBuiltinMenuAdmin,
  updateAccountAdmin,
  updateBuiltinMenuAdmin,
  updateCustomFeatureAdmin,
  updateMasterOptionAdmin,
  upsertCustomFeatureRecordAdmin,
} from './utils/adminFeatureLogic';
import type { AuthSession } from './utils/authLogic';
import {
  getAvailableRolesForAccount,
  getDefaultRoleForAccount,
} from './utils/authLogic';
import type { PublicAnnouncementInput } from './utils/loginConfigLogic';
import {
  deletePublicAnnouncementAdmin,
  resetLoginPageConfigAdmin,
  togglePublicAnnouncementAdmin,
  updateLoginPageConfigAdmin,
  upsertPublicAnnouncementAdmin,
} from './utils/loginConfigLogic';
import { computeStateSyncOps } from './utils/firebaseDiff';
import {
  mergeRemoteDraftsIntoState,
  mergeRemoteFeatureRecordsIntoState,
  mergeRemoteHariBukaIntoState,
  mergeRemoteKunjunganIntoState,
  mergeRemotePhsIntoState,
} from './utils/firebaseLiveMerge';
import type { UploadProgress } from './utils/firebaseSync';
import {
  applyStateDiffToFirestore,
  checkIsFirebaseAdmin,
  deleteFeatureRecordFromFirestore,
  deleteKaderDraftFromFirestore,
  deletePhsRecordFromFirestore,
  downloadAllStateFromFirestore,
  ensureAdminRegistryDoc,
  fetchPublicLoginConfigFromFirestore,
  subscribeAdminLiveSync,
  syncFeatureRecordToFirestore,
  syncHariBukaReportToFirestore,
  syncKaderDraftToFirestore,
  syncKunjunganToFirestore,
  syncPhsRecordToFirestore,
  syncPublicLoginConfigToFirestore,
  uploadAllStateToFirestore,
} from './utils/firebaseSync';
import {
  deletePhsRecordWithAudit,
  upsertPhsRecordWithAudit,
} from './utils/phsLogic';
import { getPosyanduCurrentMonthReport } from './utils/posyanduLogic';
import {
  clearAuthSession,
  loadAppState,
  loadAuthSession,
  resetAppState,
  saveAppState,
  saveAuthSession,
} from './utils/storage';

type KaderScreen =
  | 'home'
  | 'hari_buka'
  | 'kunjungan_rumah'
  | 'phs'
  | `custom:${string}`;

export default function App() {
  const [session, setSession] = useState<AuthSession | null>(() =>
    loadAuthSession()
  );
  const [appState, setAppState] = useState<AppState>(() => loadAppState());
  const [kaderScreen, setKaderScreen] = useState<KaderScreen>('home');
  const [toastMessage, setToastMessage] = useState<string>('');

  // Firebase Auth & Cloud Sync state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [firebaseAuthReady, setFirebaseAuthReady] = useState(false);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState(false);
  const [draftAutoSaveState, setDraftAutoSaveState] = useState<
    'idle' | 'saving' | 'saved' | 'error'
  >('idle');
  const [isFirebaseSyncing, setIsFirebaseSyncing] = useState(false);
  const [firebaseSyncProgress, setFirebaseSyncProgress] =
    useState<UploadProgress | null>(null);
  const [firebaseLastSyncedAt, setFirebaseLastSyncedAt] = useState<
    string | null
  >(() =>
    typeof window !== 'undefined'
      ? window.localStorage.getItem('elapor_firebase_last_synced_v1')
      : null
  );
  const [firebaseCloudError, setFirebaseCloudError] = useState('');
  const [autoSyncEnabled, setAutoSyncEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = window.localStorage.getItem('elapor_firebase_autosync_v1');
    return saved === null ? true : saved === 'true';
  });
  const [autoSyncStatus, setAutoSyncStatus] = useState<AutoSyncStatus>('idle');
  const [autoSyncLastCount, setAutoSyncLastCount] = useState(0);
  const [autoSyncTick, setAutoSyncTick] = useState(0);

  const lastSyncedStateRef = useRef<AppState>(appState);
  const latestAppStateRef = useRef<AppState>(appState);
  const autoSyncBusyRef = useRef(false);
  const trackedRemoteDraftPydIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    latestAppStateRef.current = appState;
    saveAppState(appState);
  }, [appState]);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (!user) {
        setIsFirebaseAdmin(false);
        setFirebaseAuthReady(true);
        return;
      }
      void checkIsFirebaseAdmin(user).then((adminOk) => {
        setIsFirebaseAdmin(adminOk);
        setFirebaseAuthReady(true);
      });
    });
    // Load latest public non-PII pre-login config from Firebase if available
    void fetchPublicLoginConfigFromFirestore().then((remoteCfg) => {
      if (remoteCfg) {
        lastSyncedStateRef.current = {
          ...lastSyncedStateRef.current,
          loginPageConfig: remoteCfg,
        };
        setAppState((prev) => ({
          ...prev,
          loginPageConfig: remoteCfg,
        }));
      }
    });
    return unsub;
  }, []);

  const kaderFeatureIdsKey = appState.customFeatures
    .filter(
      (f) => f.aktif && (f.targetRole === 'kader' || f.targetRole === 'semua')
    )
    .map((f) => f.id)
    .sort()
    .join(',');

  // Real-time Firestore listeners for Admin so incoming kader drafts & reports appear automatically
  useEffect(() => {
    if (!firebaseUser || !isFirebaseAdmin) {
      return;
    }

    let allowToasts = false;
    const toastGateTimer = window.setTimeout(() => {
      allowToasts = true;
    }, 2500);

    const applyRemoteMerge = (
      mergeFn: (base: AppState) => {
        state: AppState;
        changed: number;
        notify?: string;
      }
    ) => {
      const current = latestAppStateRef.current;
      const merged = mergeFn(current);
      if (merged.changed === 0) return;
      const refMerged = mergeFn(lastSyncedStateRef.current);
      latestAppStateRef.current = merged.state;
      lastSyncedStateRef.current = refMerged.state;
      setAppState(merged.state);
      const syncedAt = new Date().toISOString();
      setFirebaseLastSyncedAt(syncedAt);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('elapor_firebase_last_synced_v1', syncedAt);
      }
      if (allowToasts && merged.notify) {
        setToastMessage(merged.notify);
      }
    };

    const kaderFeatureIds = kaderFeatureIdsKey
      ? kaderFeatureIdsKey.split(',')
      : [];

    const unsub = subscribeAdminLiveSync(kaderFeatureIds, {
      onHariBukaReports: (remoteReports) => {
        applyRemoteMerge((base) => {
          const res = mergeRemoteHariBukaIntoState(base, remoteReports);
          return {
            state: res.state,
            changed: res.addedCount + res.updatedCount,
            notify:
              res.addedCount > 0
                ? `${res.addedCount} laporan Hari Buka baru diterima otomatis dari Firebase.`
                : undefined,
          };
        });
      },
      onKunjunganReports: (remoteVisits) => {
        applyRemoteMerge((base) => {
          const res = mergeRemoteKunjunganIntoState(base, remoteVisits);
          return {
            state: res.state,
            changed: res.addedCount + res.updatedCount,
            notify:
              res.addedCount > 0
                ? `${res.addedCount} laporan Kunjungan Rumah baru diterima otomatis dari Firebase.`
                : undefined,
          };
        });
      },
      onPhsRecords: (remoteRecords) => {
        applyRemoteMerge((base) => {
          const res = mergeRemotePhsIntoState(base, remoteRecords);
          return {
            state: res.state,
            changed: res.addedCount + res.updatedCount,
            notify:
              res.addedCount > 0
                ? `${res.addedCount} data PHS baru diterima otomatis dari Firebase.`
                : undefined,
          };
        });
      },
      onDrafts: (remoteDrafts) => {
        applyRemoteMerge((base) => {
          const res = mergeRemoteDraftsIntoState(
            base,
            remoteDrafts,
            trackedRemoteDraftPydIdsRef.current
          );
          trackedRemoteDraftPydIdsRef.current = res.nextTrackedPosyanduIds;
          return {
            state: res.state,
            changed: res.changedCount,
          };
        });
      },
      onFeatureRecords: (featureId, remoteRecords) => {
        applyRemoteMerge((base) => {
          const res = mergeRemoteFeatureRecordsIntoState(
            base,
            featureId,
            remoteRecords
          );
          return {
            state: res.state,
            changed: res.addedCount + res.updatedCount,
            notify:
              res.addedCount > 0
                ? `${res.addedCount} data kegiatan baru diterima otomatis dari Firebase.`
                : undefined,
          };
        });
      },
      onError: (msg) => {
        setFirebaseCloudError(msg);
      },
    });

    return () => {
      window.clearTimeout(toastGateTimer);
      unsub();
    };
  }, [firebaseUser?.uid, isFirebaseAdmin, kaderFeatureIdsKey]);

  // Automatically push minimal incremental diffs to Firestore on every Admin change
  useEffect(() => {
    if (
      !firebaseUser ||
      !isFirebaseAdmin ||
      !autoSyncEnabled ||
      isFirebaseSyncing ||
      autoSyncBusyRef.current
    ) {
      return;
    }

    const ops = computeStateSyncOps(lastSyncedStateRef.current, appState);
    if (ops.length === 0) {
      return;
    }

    setAutoSyncStatus('pending');
    const timer = window.setTimeout(() => {
      if (autoSyncBusyRef.current || isFirebaseSyncing) return;
      const snapshotState = latestAppStateRef.current;
      const pendingOps = computeStateSyncOps(
        lastSyncedStateRef.current,
        snapshotState
      );
      if (pendingOps.length === 0) {
        setAutoSyncStatus('synced');
        return;
      }
      autoSyncBusyRef.current = true;
      setAutoSyncStatus('syncing');
      setFirebaseCloudError('');
      void applyStateDiffToFirestore(pendingOps)
        .then((result) => {
          lastSyncedStateRef.current = snapshotState;
          setAutoSyncLastCount(result.appliedCount);
          setAutoSyncStatus('synced');
          setFirebaseLastSyncedAt(result.syncedAt);
          if (typeof window !== 'undefined') {
            window.localStorage.setItem(
              'elapor_firebase_last_synced_v1',
              result.syncedAt
            );
          }
        })
        .catch((err) => {
          setAutoSyncStatus('error');
          setFirebaseCloudError(
            err instanceof Error
              ? err.message
              : 'Gagal menyimpan pembaruan otomatis ke Firebase.'
          );
        })
        .finally(() => {
          autoSyncBusyRef.current = false;
          if (
            computeStateSyncOps(
              lastSyncedStateRef.current,
              latestAppStateRef.current
            ).length > 0
          ) {
            setAutoSyncTick((n) => n + 1);
          }
        });
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [appState, firebaseUser, isFirebaseAdmin, autoSyncEnabled, isFirebaseSyncing, autoSyncTick]);

  const handleToggleAutoSync = (enabled: boolean) => {
    setAutoSyncEnabled(enabled);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(
        'elapor_firebase_autosync_v1',
        String(enabled)
      );
    }
    if (enabled) {
      setAutoSyncTick((n) => n + 1);
    }
    showToast(
      enabled
        ? 'Sinkronisasi otomatis ke Firebase diaktifkan.'
        : 'Sinkronisasi otomatis ke Firebase dinonaktifkan sementara.'
    );
  };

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
    return (
      <LoginScreen
        appState={appState}
        accounts={appState.accounts}
        onLoginSuccess={handleLoginSuccess}
      />
    );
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
    setDraftAutoSaveState('idle');
    setKaderScreen('home');
  };

  const pushDraftLive = (draft: HariBukaDraft) => {
    if (!firebaseUser) {
      setDraftAutoSaveState('saved');
      return;
    }
    setDraftAutoSaveState('saving');
    setFirebaseCloudError('');
    void syncKaderDraftToFirestore(draft, session.displayName)
      .then((res) => {
        if (res) {
          setDraftAutoSaveState('saved');
          setFirebaseLastSyncedAt(res.syncedAt);
        }
      })
      .catch((err) => {
        setDraftAutoSaveState('error');
        setFirebaseCloudError(
          err instanceof Error
            ? err.message
            : 'Gagal mengirim draft otomatis ke Firebase.'
        );
      });
  };

  const handleAutoSaveDraft = (draft: HariBukaDraft) => {
    const enriched: HariBukaDraft = {
      ...draft,
      ...(firebaseUser
        ? {
            submittedByUid: firebaseUser.uid,
            submittedByName: session.displayName,
          }
        : {}),
    };
    setAppState((prev) => ({
      ...prev,
      draftHariBuka: {
        ...prev.draftHariBuka,
        [enriched.posyanduId]: enriched,
      },
    }));
    pushDraftLive(enriched);
  };

  const handleSaveDraft = (draft: HariBukaDraft) => {
    const enriched: HariBukaDraft = {
      ...draft,
      ...(firebaseUser
        ? {
            submittedByUid: firebaseUser.uid,
            submittedByName: session.displayName,
          }
        : {}),
    };
    setAppState((prev) => ({
      ...prev,
      draftHariBuka: {
        ...prev.draftHariBuka,
        [enriched.posyanduId]: enriched,
      },
    }));
    pushDraftLive(enriched);
    setKaderScreen('home');
    showToast(
      firebaseUser
        ? 'Draft laporan tersimpan otomatis ke Firebase dan terlihat di Admin.'
        : 'Draft laporan disimpan sementara di perangkat ini.'
    );
  };

  const handleSubmitHariBuka = (report: HariBukaReport) => {
    const enrichedReport: HariBukaReport = {
      ...report,
      ...(firebaseUser
        ? {
            submittedByUid: report.submittedByUid || firebaseUser.uid,
            submittedByName: report.submittedByName || session.displayName,
          }
        : {}),
    };

    setAppState((prev) => {
      const existingIndex = prev.hariBukaReports.findIndex(
        (r) =>
          r.id === enrichedReport.id ||
          (r.posyanduId === enrichedReport.posyanduId &&
            r.bulanKey === enrichedReport.bulanKey)
      );
      const nextReports = [...prev.hariBukaReports];
      if (existingIndex >= 0) {
        nextReports[existingIndex] = enrichedReport;
      } else {
        nextReports.unshift(enrichedReport);
      }

      const nextDrafts = { ...prev.draftHariBuka };
      delete nextDrafts[enrichedReport.posyanduId];

      const submittedTotalSasaran =
        enrichedReport.clusters.bayi_balita.sasaran +
        enrichedReport.clusters.ibu_hamil.sasaran +
        enrichedReport.clusters.remaja.sasaran +
        enrichedReport.clusters.usia_produktif.sasaran +
        enrichedReport.clusters.lansia.sasaran;

      const nextPosyandus =
        submittedTotalSasaran > 0
          ? prev.posyandus.map((p) =>
              p.id === enrichedReport.posyanduId
                ? {
                    ...p,
                    defaultSasaran: {
                      bayi_balita: enrichedReport.clusters.bayi_balita.sasaran,
                      ibu_hamil: enrichedReport.clusters.ibu_hamil.sasaran,
                      remaja: enrichedReport.clusters.remaja.sasaran,
                      usia_produktif:
                        enrichedReport.clusters.usia_produktif.sasaran,
                      lansia: enrichedReport.clusters.lansia.sasaran,
                    },
                  }
                : p
            )
          : prev.posyandus;

      return {
        ...prev,
        posyandus: nextPosyandus,
        hariBukaReports: nextReports,
        draftHariBuka: nextDrafts,
      };
    });

    if (firebaseUser) {
      setFirebaseCloudError('');
      void Promise.all([
        syncHariBukaReportToFirestore(enrichedReport, session.displayName),
        deleteKaderDraftFromFirestore(
          enrichedReport.posyanduId,
          firebaseUser.uid
        ),
      ])
        .then(([repRes]) => {
          if (repRes) {
            setFirebaseLastSyncedAt(repRes.syncedAt);
            setDraftAutoSaveState('idle');
          }
        })
        .catch((err) => {
          setFirebaseCloudError(
            err instanceof Error
              ? err.message
              : 'Gagal mengirim laporan ke Firebase.'
          );
        });
    }

    setKaderScreen('home');
    showToast(
      firebaseUser
        ? 'Laporan Posyandu otomatis masuk ke Firebase dan langsung tampil di Admin.'
        : 'Laporan kegiatan Posyandu berhasil dikirim ke Puskesmas.'
    );
  };

  const handleSubmitKunjungan = (visit: KunjunganRumahReport) => {
    const enrichedVisit: KunjunganRumahReport = {
      ...visit,
      ...(firebaseUser
        ? {
            submittedByUid: visit.submittedByUid || firebaseUser.uid,
            submittedByName: visit.submittedByName || session.displayName,
          }
        : {}),
    };
    setAppState((prev) => ({
      ...prev,
      kunjunganRumahReports: [enrichedVisit, ...prev.kunjunganRumahReports],
    }));

    if (firebaseUser) {
      setFirebaseCloudError('');
      void syncKunjunganToFirestore(enrichedVisit, session.displayName)
        .then((res) => {
          if (res) setFirebaseLastSyncedAt(res.syncedAt);
        })
        .catch((err) => {
          setFirebaseCloudError(
            err instanceof Error
              ? err.message
              : 'Gagal mengirim kunjungan rumah ke Firebase.'
          );
        });
    }

    setKaderScreen('home');
    showToast(
      firebaseUser
        ? 'Kunjungan rumah otomatis masuk ke Firebase dan langsung tampil di Admin.'
        : 'Laporan kunjungan rumah berhasil disimpan.'
    );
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

  const handleUpdateLoginPageConfig = (config: LoginPageConfig) => {
    const res = updateLoginPageConfigAdmin(appState, config, session.username);
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    if (firebaseUser && !autoSyncEnabled) {
      void syncPublicLoginConfigToFirestore(res.state.loginPageConfig).catch(
        (err) => {
          setFirebaseCloudError(
            err instanceof Error ? err.message : 'Gagal sinkronisasi tampilan awal.'
          );
        }
      );
    }
    showToast('Pengaturan tampilan sebelum login berhasil disimpan.');
    return { ok: true };
  };

  const handleResetLoginPageConfig = () => {
    setAppState((prev) => {
      const next = resetLoginPageConfigAdmin(prev, session.username);
      if (firebaseUser && !autoSyncEnabled) {
        void syncPublicLoginConfigToFirestore(next.loginPageConfig).catch(
          () => {}
        );
      }
      return next;
    });
    showToast('Tampilan halaman awal dikembalikan ke pengaturan default.');
  };

  const handleUpsertAnnouncement = (
    input: PublicAnnouncementInput,
    mode: 'create' | 'edit'
  ) => {
    const res = upsertPublicAnnouncementAdmin(
      appState,
      input,
      mode,
      session.username
    );
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    if (firebaseUser && !autoSyncEnabled) {
      void syncPublicLoginConfigToFirestore(res.state.loginPageConfig).catch(
        () => {}
      );
    }
    showToast(
      mode === 'create'
        ? 'Info halaman awal berhasil ditambahkan.'
        : 'Info halaman awal berhasil diperbarui.'
    );
    return { ok: true };
  };

  const handleToggleAnnouncement = (id: string) => {
    const res = togglePublicAnnouncementAdmin(appState, id, session.username);
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    if (firebaseUser && !autoSyncEnabled) {
      void syncPublicLoginConfigToFirestore(res.state.loginPageConfig).catch(
        () => {}
      );
    }
    showToast('Status tampilan info halaman awal diperbarui.');
    return { ok: true };
  };

  const handleDeleteAnnouncement = (id: string) => {
    const res = deletePublicAnnouncementAdmin(appState, id, session.username);
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    if (firebaseUser && !autoSyncEnabled) {
      void syncPublicLoginConfigToFirestore(res.state.loginPageConfig).catch(
        () => {}
      );
    }
    showToast('Info halaman awal berhasil dihapus.');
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

  const handleGoogleSignIn = async () => {
    setFirebaseCloudError('');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const adminOk = await checkIsFirebaseAdmin(cred.user);
      setIsFirebaseAdmin(adminOk);
      if (adminOk) {
        if (cred.user.emailVerified) {
          await ensureAdminRegistryDoc();
        }
        lastSyncedStateRef.current = latestAppStateRef.current;
      }
      setAutoSyncStatus('idle');
      showToast(
        adminOk
          ? `Terhubung ke Firebase sebagai Admin (${cred.user.email ?? ''}).`
          : `Terhubung ke Firebase (${cred.user.email ?? ''}). Setiap pengisian otomatis masuk ke Admin.`
      );
    } catch (err) {
      setFirebaseCloudError(
        err instanceof Error
          ? err.message
          : 'Gagal menghubungkan akun Google Firebase.'
      );
    }
  };

  const handleGoogleSignOut = async () => {
    setFirebaseCloudError('');
    await signOut(auth);
    setIsFirebaseAdmin(false);
    setDraftAutoSaveState('idle');
    setAutoSyncStatus('idle');
    showToast('Koneksi akun Google Firebase telah diputus.');
  };

  const handlePushAllToFirebase = async () => {
    setFirebaseCloudError('');
    setIsFirebaseSyncing(true);
    setFirebaseSyncProgress({
      done: 0,
      total: 1,
      stage: 'Menyiapkan seluruh data...',
    });
    const snapshotState = latestAppStateRef.current;
    try {
      const result = await uploadAllStateToFirestore(snapshotState, (prog) => {
        setFirebaseSyncProgress(prog);
      });
      lastSyncedStateRef.current = snapshotState;
      setAutoSyncLastCount(result.totalDocs);
      setAutoSyncStatus('synced');
      setFirebaseLastSyncedAt(result.syncedAt);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(
          'elapor_firebase_last_synced_v1',
          result.syncedAt
        );
      }
      showToast(
        `Berhasil mengirim ${result.totalDocs} dokumen ke Firebase Firestore.`
      );
    } catch (err) {
      setAutoSyncStatus('error');
      setFirebaseCloudError(
        err instanceof Error
          ? err.message
          : 'Gagal mengunggah data ke Firebase Firestore.'
      );
    } finally {
      setIsFirebaseSyncing(false);
      setFirebaseSyncProgress(null);
    }
  };

  const handlePullFromFirebase = async () => {
    setFirebaseCloudError('');
    setIsFirebaseSyncing(true);
    setFirebaseSyncProgress({
      done: 0,
      total: 1,
      stage: 'Mengambil seluruh data dari Firebase...',
    });
    try {
      const nextState = await downloadAllStateFromFirestore(appState);
      lastSyncedStateRef.current = nextState;
      setAppState(nextState);
      setAutoSyncLastCount(0);
      setAutoSyncStatus('synced');
      const syncedAt = new Date().toISOString();
      setFirebaseLastSyncedAt(syncedAt);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(
          'elapor_firebase_last_synced_v1',
          syncedAt
        );
      }
      showToast('Data terbaru berhasil dimuat dari Firebase Firestore.');
    } catch (err) {
      setFirebaseCloudError(
        err instanceof Error
          ? err.message
          : 'Gagal mengambil data dari Firebase Firestore.'
      );
    } finally {
      setIsFirebaseSyncing(false);
      setFirebaseSyncProgress(null);
    }
  };

  const handleSaveAllData = () => {
    saveAppState(appState);
    if (firebaseUser) {
      void handlePushAllToFirebase();
    } else {
      showToast(
        'Seluruh perubahan data tersimpan lokal. Hubungkan Firebase Cloud di Panel Audit untuk sinkronisasi online.'
      );
    }
  };

  const handleAddMasterOption = (
    category: MasterOptionCategory,
    label: string
  ) => {
    const res = addMasterOptionAdmin(appState, category, label, session.username);
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    showToast(`Opsi "${label.trim()}" berhasil ditambahkan.`);
    return { ok: true };
  };

  const handleUpdateMasterOption = (
    category: MasterOptionCategory,
    oldLabel: string,
    newLabel: string
  ) => {
    const res = updateMasterOptionAdmin(
      appState,
      category,
      oldLabel,
      newLabel,
      session.username
    );
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    showToast('Opsi master berhasil diperbarui.');
    return { ok: true };
  };

  const handleDeleteMasterOption = (
    category: MasterOptionCategory,
    label: string
  ) => {
    const res = deleteMasterOptionAdmin(appState, category, label, session.username);
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    showToast(`Opsi "${label}" telah dihapus.`);
    return { ok: true };
  };

  const handleUpdateBuiltinMenu = (
    key: BuiltinMenuKey,
    updates: Partial<Pick<BuiltinMenuConfig, 'label' | 'visible'>>
  ) => {
    const res = updateBuiltinMenuAdmin(appState, key, updates, session.username);
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    showToast('Pengaturan menu utama berhasil diperbarui.');
    return { ok: true };
  };

  const handleReorderBuiltinMenu = (
    key: BuiltinMenuKey,
    direction: 'up' | 'down'
  ) => {
    setAppState((prev) =>
      reorderBuiltinMenuAdmin(prev, key, direction, session.username)
    );
    showToast('Urutan menu utama diperbarui.');
  };

  const handleAddCustomFeature = (input: CustomFeatureInput) => {
    const res = addCustomFeatureAdmin(appState, input, session.username);
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    showToast(`Fitur baru "${res.feature.namaMenu}" berhasil ditambahkan.`);
    return { ok: true };
  };

  const handleUpdateCustomFeature = (
    featureId: string,
    input: CustomFeatureInput
  ) => {
    const res = updateCustomFeatureAdmin(
      appState,
      featureId,
      input,
      session.username
    );
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    showToast('Struktur fitur berhasil diperbarui.');
    return { ok: true };
  };

  const handleDeleteCustomFeature = (featureId: string) => {
    const res = deleteCustomFeatureAdmin(appState, featureId, session.username);
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    showToast('Fitur kustom telah dihapus.');
    return { ok: true };
  };

  const handleUpsertFeatureRecord = (
    featureId: string,
    record: {
      id?: string;
      posyanduId?: string;
      values: Record<string, CustomFeatureValue>;
      fotoDataUrl?: string;
      fotoLabel?: string;
    },
    mode: 'create' | 'edit'
  ) => {
    const res = upsertCustomFeatureRecordAdmin(
      appState,
      featureId,
      record,
      mode,
      session.username
    );
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    if (firebaseUser && !isFirebaseAdmin) {
      const savedFeat = res.state.customFeatures.find((f) => f.id === featureId);
      const savedRec =
        mode === 'create'
          ? savedFeat?.records[0]
          : savedFeat?.records.find((r) => r.id === record.id);
      if (savedRec) {
        void syncFeatureRecordToFirestore(
          featureId,
          savedRec,
          session.displayName
        ).catch((err) => {
          setFirebaseCloudError(
            err instanceof Error ? err.message : 'Gagal sinkron data ke Firebase.'
          );
        });
      }
    }
    showToast(
      mode === 'create'
        ? firebaseUser && !isFirebaseAdmin
          ? 'Data berhasil ditambahkan dan otomatis masuk ke Firebase.'
          : 'Data fitur berhasil ditambahkan.'
        : 'Data fitur berhasil diperbarui.'
    );
    return { ok: true };
  };

  const handleDeleteFeatureRecord = (featureId: string, recordId: string) => {
    const res = deleteCustomFeatureRecordAdmin(
      appState,
      featureId,
      recordId,
      session.username
    );
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    if (firebaseUser && !isFirebaseAdmin) {
      void deleteFeatureRecordFromFirestore(featureId, recordId).catch(() => {});
    }
    showToast('Data fitur telah dihapus.');
    return { ok: true };
  };

  const handleAddAccount = async (input: AccountFormInput) => {
    const res = await addAccountAdmin(appState, input, session.username);
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    showToast(`Akun "${res.account.username}" berhasil ditambahkan.`);
    return { ok: true };
  };

  const handleUpdateAccount = async (
    accountId: string,
    input: AccountFormInput
  ) => {
    const res = await updateAccountAdmin(
      appState,
      accountId,
      input,
      session.username
    );
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    showToast('Data akun pengguna berhasil diperbarui.');
    return { ok: true };
  };

  const handleDeleteAccount = (accountId: string) => {
    const res = deleteAccountAdmin(appState, accountId, session.username, session.username);
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    showToast('Akun pengguna telah dihapus.');
    return { ok: true };
  };

  const handleUpsertPhsRecord = (
    record: PhsFamilyRecord,
    mode: 'create' | 'edit'
  ) => {
    const res = upsertPhsRecordWithAudit(
      appState,
      record,
      mode,
      session.username
    );
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    if (firebaseUser && !isFirebaseAdmin) {
      void syncPhsRecordToFirestore(res.record, session.displayName).catch(
        (err) => {
          setFirebaseCloudError(
            err instanceof Error ? err.message : 'Gagal sinkron PHS ke Firebase.'
          );
        }
      );
    }
    showToast(
      mode === 'create'
        ? `Pendataan PHS KK "${res.record.namaKepalaKeluarga}" berhasil disimpan.`
        : `Pendataan PHS KK "${res.record.namaKepalaKeluarga}" berhasil diperbarui.`
    );
    return { ok: true };
  };

  const handleDeletePhsRecord = (recordId: string) => {
    const res = deletePhsRecordWithAudit(appState, recordId, session.username);
    if (!res.ok) return { ok: false, error: res.error };
    setAppState(res.state);
    if (firebaseUser && !isFirebaseAdmin) {
      void deletePhsRecordFromFirestore(recordId).catch(() => {});
    }
    showToast('Data pendataan PHS telah dihapus.');
    return { ok: true };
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
            customFeatures={appState.customFeatures}
            activePosyanduId={activePosyandu.id}
            activeBulanKey={appState.puskesmasSettings.activeBulanKey}
            onSelectPosyandu={handleSelectPosyandu}
            hariBukaReports={appState.hariBukaReports}
            kunjunganRumahReports={appState.kunjunganRumahReports}
            phsRecords={appState.phsRecords}
            draftHariBuka={appState.draftHariBuka}
            onStartHariBuka={() => {
              setDraftAutoSaveState('idle');
              setKaderScreen('hari_buka');
            }}
            onStartKunjunganRumah={() => setKaderScreen('kunjungan_rumah')}
            onStartPhs={() => setKaderScreen('phs')}
            onOpenCustomFeature={(featId) => setKaderScreen(`custom:${featId}`)}
            firebaseUser={firebaseUser}
            firebaseAuthReady={firebaseAuthReady}
            firebaseCloudError={firebaseCloudError}
            draftAutoSaveState={draftAutoSaveState}
            onGoogleSignIn={handleGoogleSignIn}
            onGoogleSignOut={handleGoogleSignOut}
          />
        )}

        {effectiveRole === 'kader' && kaderScreen === 'hari_buka' && (
          <HariBukaWizard
            posyandu={activePosyandu}
            existingReport={currentMonthReport}
            savedDraft={appState.draftHariBuka[activePosyandu.id]}
            allReports={appState.hariBukaReports}
            topikOptions={appState.masterOptions.topikPenyuluhan}
            sumberDanaOptions={appState.masterOptions.sumberDana}
            onSaveDraft={handleSaveDraft}
            onAutoSaveDraft={handleAutoSaveDraft}
            autoSaveState={draftAutoSaveState}
            onSubmitReport={handleSubmitHariBuka}
            onCancel={() => setKaderScreen('home')}
          />
        )}

        {effectiveRole === 'kader' && kaderScreen === 'kunjungan_rumah' && (
          <KunjunganRumahForm
            posyandu={activePosyandu}
            tindakLanjutOptions={appState.masterOptions.tindakLanjut}
            onSubmitVisit={handleSubmitKunjungan}
            onCancel={() => setKaderScreen('home')}
          />
        )}

        {effectiveRole === 'kader' && kaderScreen === 'phs' && (
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
            <PhsManagerView
              records={appState.phsRecords}
              posyandus={appState.posyandus}
              desaOptions={appState.masterOptions.desaList}
              puskesmasSettings={appState.puskesmasSettings}
              defaultPosyanduId={activePosyandu.id}
              onUpsertRecord={handleUpsertPhsRecord}
              onDeleteRecord={handleDeletePhsRecord}
              onBack={() => setKaderScreen('home')}
            />
          </div>
        )}

        {effectiveRole === 'kader' &&
          kaderScreen.startsWith('custom:') &&
          (() => {
            const featId = kaderScreen.slice('custom:'.length);
            const feat = appState.customFeatures.find(
              (f) =>
                f.id === featId &&
                f.aktif &&
                (f.targetRole === 'kader' || f.targetRole === 'semua')
            );
            if (!feat) return null;
            return (
              <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
                <CustomFeatureView
                  feature={feat}
                  posyandus={appState.posyandus}
                  defaultPosyanduId={activePosyandu.id}
                  onUpsertRecord={handleUpsertFeatureRecord}
                  onDeleteRecord={handleDeleteFeatureRecord}
                  onBack={() => setKaderScreen('home')}
                />
              </div>
            );
          })()}

        {effectiveRole === 'admin' && (
          <AdminPromkesView
            appState={appState}
            currentUsername={session.username}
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
            onAddMasterOption={handleAddMasterOption}
            onUpdateMasterOption={handleUpdateMasterOption}
            onDeleteMasterOption={handleDeleteMasterOption}
            onUpdateBuiltinMenu={handleUpdateBuiltinMenu}
            onReorderBuiltinMenu={handleReorderBuiltinMenu}
            onAddCustomFeature={handleAddCustomFeature}
            onUpdateCustomFeature={handleUpdateCustomFeature}
            onDeleteCustomFeature={handleDeleteCustomFeature}
            onUpsertFeatureRecord={handleUpsertFeatureRecord}
            onDeleteFeatureRecord={handleDeleteFeatureRecord}
            onAddAccount={handleAddAccount}
            onUpdateAccount={handleUpdateAccount}
            onDeleteAccount={handleDeleteAccount}
            onUpsertPhsRecord={handleUpsertPhsRecord}
            onDeletePhsRecord={handleDeletePhsRecord}
            onUpdateLoginPageConfig={handleUpdateLoginPageConfig}
            onResetLoginPageConfig={handleResetLoginPageConfig}
            onUpsertAnnouncement={handleUpsertAnnouncement}
            onToggleAnnouncement={handleToggleAnnouncement}
            onDeleteAnnouncement={handleDeleteAnnouncement}
            firebaseUser={firebaseUser}
            firebaseAuthReady={firebaseAuthReady}
            isFirebaseAdmin={isFirebaseAdmin}
            isFirebaseSyncing={isFirebaseSyncing}
            firebaseSyncProgress={firebaseSyncProgress}
            firebaseLastSyncedAt={firebaseLastSyncedAt}
            firebaseCloudError={firebaseCloudError}
            autoSyncEnabled={autoSyncEnabled}
            autoSyncStatus={autoSyncStatus}
            autoSyncLastCount={autoSyncLastCount}
            onToggleAutoSync={handleToggleAutoSync}
            onGoogleSignIn={handleGoogleSignIn}
            onGoogleSignOut={handleGoogleSignOut}
            onPushAllToFirebase={handlePushAllToFirebase}
            onPullFromFirebase={handlePullFromFirebase}
          />
        )}
      </main>
    </div>
  );
}

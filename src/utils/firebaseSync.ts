import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { BOOTSTRAP_ADMIN_EMAIL, auth, db } from '../lib/firebase';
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
import { OperationType, handleFirestoreError } from './firebaseErrors';
import {
  buildAppSettingsPayload,
  buildAuditLogPayload,
  buildCustomFeaturePayload,
  buildCustomFeatureRecordPayload,
  buildHariBukaReportPayload,
  buildKaderDraftDocId,
  buildKaderDraftPayload,
  buildKaderPayload,
  buildKunjunganPayload,
  buildPhsRecordPayload,
  buildPosyanduPayload,
  buildPublicLoginConfigPayload,
  buildUserAccountPayload,
  sanitizeDocId,
} from './firebasePayload';
import type { RemoteDraftDoc } from './firebaseLiveMerge';
import {
  normalizeRemoteDrafts,
  normalizeRemoteFeatureRecords,
  normalizeRemoteHariBukaReports,
  normalizeRemoteKunjunganReports,
  normalizeRemotePhsRecords,
} from './firebaseLiveMerge';
import type { FirebaseSyncOp } from './firebaseDiff';
import { mergeLoginPageConfig } from './loginConfigLogic';

const BATCH_CHUNK_SIZE = 180;

export interface UploadProgress {
  done: number;
  total: number;
  stage: string;
}

export async function checkIsFirebaseAdmin(
  user: User | null
): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (
    user.email &&
    user.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()
  ) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function ensureAdminRegistryDoc(): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email || !user.emailVerified) return;
  const isAdminUser = await checkIsFirebaseAdmin(user);
  if (!isAdminUser) return;
  const path = `admins/${user.uid}`;
  try {
    await setDoc(doc(db, 'admins', user.uid), {
      uid: user.uid,
      email: user.email,
      displayName: (user.displayName || user.email.split('@')[0] || 'Admin').slice(
        0,
        120
      ),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function checkFirebaseHasData(): Promise<boolean> {
  const path = 'appSettings/puskesmas';
  try {
    const snap = await getDoc(doc(db, 'appSettings', 'puskesmas'));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchPublicLoginConfigFromFirestore(): Promise<LoginPageConfig | null> {
  const path = 'publicConfig/login_display';
  try {
    const snap = await getDoc(doc(db, 'publicConfig', 'login_display'));
    if (!snap.exists()) return null;
    const data = snap.data() as Partial<LoginPageConfig>;
    return mergeLoginPageConfig(data);
  } catch {
    // Unauthenticated pre-login fallback silently uses local state if offline or empty
    return null;
  }
}

export async function syncPublicLoginConfigToFirestore(
  cfg: LoginPageConfig
): Promise<void> {
  if (!auth.currentUser) return;
  const path = 'publicConfig/login_display';
  try {
    await setDoc(doc(db, 'publicConfig', 'login_display'), {
      ...buildPublicLoginConfigPayload(cfg),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function uploadAllStateToFirestore(
  state: AppState,
  onProgress?: (progress: UploadProgress) => void
): Promise<{ totalDocs: number; syncedAt: string }> {
  if (!auth.currentUser) {
    throw new Error('Silakan login dengan akun Google Admin terlebih dahulu.');
  }

  // Ensure admin UID is registered so rules stay consistent
  await ensureAdminRegistryDoc();

  type WriteOp = {
    path: string;
    run: (batch: ReturnType<typeof writeBatch>) => void;
  };

  const ops: WriteOp[] = [];

  // 1. Settings & Public Login Config
  ops.push({
    path: 'appSettings/puskesmas',
    run: (batch) =>
      batch.set(doc(db, 'appSettings', 'puskesmas'), {
        ...buildAppSettingsPayload(state),
        updatedAt: serverTimestamp(),
      }),
  });
  ops.push({
    path: 'publicConfig/login_display',
    run: (batch) =>
      batch.set(doc(db, 'publicConfig', 'login_display'), {
        ...buildPublicLoginConfigPayload(state.loginPageConfig),
        updatedAt: serverTimestamp(),
      }),
  });

  // 2. Posyandu (43)
  for (const p of state.posyandus) {
    const payload = buildPosyanduPayload(p);
    ops.push({
      path: `posyandus/${payload.id}`,
      run: (batch) =>
        batch.set(doc(db, 'posyandus', payload.id), {
          ...payload,
          updatedAt: serverTimestamp(),
        }),
    });
  }

  // 3. Kader (245)
  for (const k of state.kaders) {
    const payload = buildKaderPayload(k);
    ops.push({
      path: `kaders/${payload.id}`,
      run: (batch) =>
        batch.set(doc(db, 'kaders', payload.id), {
          ...payload,
          updatedAt: serverTimestamp(),
        }),
    });
  }

  // 4. Hari Buka Reports
  for (const r of state.hariBukaReports) {
    const payload = buildHariBukaReportPayload(r);
    ops.push({
      path: `hariBukaReports/${payload.id}`,
      run: (batch) =>
        batch.set(doc(db, 'hariBukaReports', payload.id), {
          ...payload,
          updatedAt: serverTimestamp(),
        }),
    });
  }

  // 5. Kunjungan Rumah Reports
  for (const v of state.kunjunganRumahReports) {
    const payload = buildKunjunganPayload(v);
    ops.push({
      path: `kunjunganRumahReports/${payload.id}`,
      run: (batch) =>
        batch.set(doc(db, 'kunjunganRumahReports', payload.id), {
          ...payload,
          updatedAt: serverTimestamp(),
        }),
    });
  }

  // 6. Pendataan PHS Records
  for (const phs of state.phsRecords) {
    const payload = buildPhsRecordPayload(phs);
    ops.push({
      path: `phsRecords/${payload.id}`,
      run: (batch) =>
        batch.set(doc(db, 'phsRecords', payload.id), {
          ...payload,
          updatedAt: serverTimestamp(),
        }),
    });
  }

  // 7. Custom Features + Subcollection Records
  for (const feat of state.customFeatures) {
    const featPayload = buildCustomFeaturePayload(feat);
    ops.push({
      path: `customFeatures/${featPayload.id}`,
      run: (batch) =>
        batch.set(doc(db, 'customFeatures', featPayload.id), {
          ...featPayload,
          updatedAt: serverTimestamp(),
        }),
    });
    for (const rec of feat.records) {
      const recPayload = buildCustomFeatureRecordPayload(rec);
      ops.push({
        path: `customFeatures/${featPayload.id}/records/${recPayload.id}`,
        run: (batch) =>
          batch.set(
            doc(db, 'customFeatures', featPayload.id, 'records', recPayload.id),
            {
              ...recPayload,
              updatedAt: serverTimestamp(),
            }
          ),
      });
    }
  }

  // 8. Internal App Accounts
  for (const acc of state.accounts) {
    const payload = buildUserAccountPayload(acc);
    ops.push({
      path: `appAccounts/${payload.id}`,
      run: (batch) =>
        batch.set(doc(db, 'appAccounts', payload.id), {
          ...payload,
          updatedAt: serverTimestamp(),
        }),
    });
  }

  // 9. Audit Logs (keep latest 100 for efficient batch sync)
  for (const log of state.auditLogs.slice(0, 100)) {
    const payload = buildAuditLogPayload(log);
    ops.push({
      path: `auditLogs/${payload.id}`,
      run: (batch) =>
        batch.set(doc(db, 'auditLogs', payload.id), {
          ...payload,
          updatedAt: serverTimestamp(),
        }),
    });
  }

  const total = ops.length;
  let done = 0;

  for (let i = 0; i < total; i += BATCH_CHUNK_SIZE) {
    const chunk = ops.slice(i, i + BATCH_CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const op of chunk) {
      op.run(batch);
    }
    const stage = `Mengunggah data (${Math.min(done + chunk.length, total)}/${total})...`;
    onProgress?.({ done, total, stage });
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, chunk[0]?.path ?? null);
    }
    done += chunk.length;
    onProgress?.({ done, total, stage });
  }

  return {
    totalDocs: total,
    syncedAt: new Date().toISOString(),
  };
}

export async function downloadAllStateFromFirestore(
  fallbackState: AppState
): Promise<AppState> {
  if (!auth.currentUser) {
    throw new Error('Silakan login dengan akun Google Admin terlebih dahulu.');
  }

  const safeGetDocs = async <T>(path: string, maxDocs: number): Promise<T[]> => {
    try {
      const q = query(collection(db, path), limit(maxDocs));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as T);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  };

  let settingsData: Partial<AppState> | null = null;
  try {
    const snap = await getDoc(doc(db, 'appSettings', 'puskesmas'));
    if (snap.exists()) settingsData = snap.data() as Partial<AppState>;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'appSettings/puskesmas');
  }

  const [
    publicConfig,
    posyandus,
    kaders,
    hariBukaReports,
    kunjunganRumahReports,
    phsRecords,
    rawFeatures,
    accounts,
    auditLogs,
  ] = await Promise.all([
    fetchPublicLoginConfigFromFirestore(),
    safeGetDocs<Posyandu>('posyandus', 200),
    safeGetDocs<KaderMember>('kaders', 600),
    safeGetDocs<HariBukaReport>('hariBukaReports', 500),
    safeGetDocs<KunjunganRumahReport>('kunjunganRumahReports', 500),
    safeGetDocs<PhsFamilyRecord>('phsRecords', 500),
    safeGetDocs<Omit<CustomFeature, 'records'>>('customFeatures', 100),
    safeGetDocs<UserAccount>('appAccounts', 100),
    safeGetDocs<AuditLogEntry>('auditLogs', 150),
  ]);

  const customFeatures: CustomFeature[] = await Promise.all(
    rawFeatures.map(async (feat) => {
      const featId = sanitizeDocId(feat.id, 'feat');
      const rawRecords = await safeGetDocs<Record<string, unknown>>(
        `customFeatures/${featId}/records`,
        500
      );
      const records = normalizeRemoteFeatureRecords(rawRecords);
      return {
        ...feat,
        records: records.sort((a, b) =>
          String(b.createdAt).localeCompare(String(a.createdAt))
        ),
        updatedAt:
          typeof feat.updatedAt === 'string'
            ? feat.updatedAt
            : new Date().toISOString(),
      };
    })
  );

  return {
    ...fallbackState,
    activePosyanduId:
      settingsData?.activePosyanduId ?? fallbackState.activePosyanduId,
    puskesmasSettings: settingsData?.puskesmasSettings
      ? { ...fallbackState.puskesmasSettings, ...settingsData.puskesmasSettings }
      : fallbackState.puskesmasSettings,
    masterOptions: settingsData?.masterOptions ?? fallbackState.masterOptions,
    builtinMenus:
      Array.isArray(settingsData?.builtinMenus) &&
      settingsData.builtinMenus.length > 0
        ? settingsData.builtinMenus
        : fallbackState.builtinMenus,
    loginPageConfig: publicConfig ?? fallbackState.loginPageConfig,
    posyandus:
      posyandus.length > 0
        ? [...posyandus].sort((a, b) => a.nomorUrut - b.nomorUrut)
        : fallbackState.posyandus,
    kaders:
      kaders.length > 0
        ? [...kaders].sort((a, b) => a.nomorUrut - b.nomorUrut)
        : fallbackState.kaders,
    hariBukaReports:
      hariBukaReports.length > 0
        ? normalizeRemoteHariBukaReports(
            hariBukaReports as unknown as Record<string, unknown>[]
          )
        : fallbackState.hariBukaReports,
    kunjunganRumahReports:
      kunjunganRumahReports.length > 0
        ? normalizeRemoteKunjunganReports(
            kunjunganRumahReports as unknown as Record<string, unknown>[]
          )
        : fallbackState.kunjunganRumahReports,
    phsRecords:
      phsRecords.length > 0
        ? normalizeRemotePhsRecords(
            phsRecords as unknown as Record<string, unknown>[]
          )
        : fallbackState.phsRecords,
    customFeatures:
      customFeatures.length > 0
        ? customFeatures.sort((a, b) => a.urutan - b.urutan)
        : fallbackState.customFeatures,
    accounts: accounts.length > 0 ? accounts : fallbackState.accounts,
    auditLogs:
      auditLogs.length > 0
        ? [...auditLogs].sort((a, b) =>
            String(b.timestamp).localeCompare(String(a.timestamp))
          )
        : fallbackState.auditLogs,
  };
}

export async function applyStateDiffToFirestore(
  ops: FirebaseSyncOp[]
): Promise<{ appliedCount: number; syncedAt: string }> {
  if (!auth.currentUser) {
    throw new Error('Silakan login dengan akun Google Admin terlebih dahulu.');
  }
  if (ops.length === 0) {
    return { appliedCount: 0, syncedAt: new Date().toISOString() };
  }

  for (let i = 0; i < ops.length; i += BATCH_CHUNK_SIZE) {
    const chunk = ops.slice(i, i + BATCH_CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const op of chunk) {
      const ref = doc(db, op.path);
      if (op.type === 'set') {
        batch.set(ref, {
          ...op.data,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.delete(ref);
      }
    }
    try {
      await batch.commit();
    } catch (error) {
      const first = chunk[0];
      handleFirestoreError(
        error,
        first?.type === 'delete' ? OperationType.DELETE : OperationType.WRITE,
        first?.path ?? null
      );
    }
  }

  return {
    appliedCount: ops.length,
    syncedAt: new Date().toISOString(),
  };
}

function attachSubmitterMeta<
  T extends { submittedByUid?: string; submittedByName?: string },
>(item: T, fallbackName: string): T {
  const user = auth.currentUser;
  if (!user) return item;
  return {
    ...item,
    submittedByUid: item.submittedByUid || user.uid,
    submittedByName: (
      item.submittedByName ||
      fallbackName ||
      user.displayName ||
      user.email?.split('@')[0] ||
      'Kader'
    ).slice(0, 120),
  };
}

export async function syncKaderDraftToFirestore(
  draft: HariBukaDraft,
  fallbackName: string
): Promise<{ draftId: string; syncedAt: string } | null> {
  const user = auth.currentUser;
  if (!user) return null;
  const enriched = attachSubmitterMeta(draft, fallbackName);
  const draftId = buildKaderDraftDocId(
    enriched.posyanduId,
    enriched.submittedByUid
  );
  const payload = buildKaderDraftPayload(enriched, draftId);
  const path = `kaderDrafts/${payload.id}`;
  try {
    await setDoc(doc(db, 'kaderDrafts', payload.id), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    return { draftId: payload.id, syncedAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteKaderDraftFromFirestore(
  posyanduId: string,
  submitterUid?: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const ids = new Set<string>([
    buildKaderDraftDocId(posyanduId, submitterUid || user.uid),
    buildKaderDraftDocId(posyanduId),
  ]);
  for (const draftId of ids) {
    const path = `kaderDrafts/${draftId}`;
    try {
      await deleteDoc(doc(db, 'kaderDrafts', draftId));
    } catch {
      // Draft doc may not exist or belong to another user; ignore silently on cleanup
    }
  }
}

export async function syncHariBukaReportToFirestore(
  report: HariBukaReport,
  fallbackName: string
): Promise<{ syncedAt: string } | null> {
  if (!auth.currentUser) return null;
  const payload = buildHariBukaReportPayload(
    attachSubmitterMeta(report, fallbackName)
  );
  const path = `hariBukaReports/${payload.id}`;
  try {
    await setDoc(doc(db, 'hariBukaReports', payload.id), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    return { syncedAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncKunjunganToFirestore(
  visit: KunjunganRumahReport,
  fallbackName: string
): Promise<{ syncedAt: string } | null> {
  if (!auth.currentUser) return null;
  const payload = buildKunjunganPayload(
    attachSubmitterMeta(visit, fallbackName)
  );
  const path = `kunjunganRumahReports/${payload.id}`;
  try {
    await setDoc(doc(db, 'kunjunganRumahReports', payload.id), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    return { syncedAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncPhsRecordToFirestore(
  record: PhsFamilyRecord,
  fallbackName: string
): Promise<{ syncedAt: string } | null> {
  if (!auth.currentUser) return null;
  const payload = buildPhsRecordPayload(
    attachSubmitterMeta(record, fallbackName)
  );
  const path = `phsRecords/${payload.id}`;
  try {
    await setDoc(doc(db, 'phsRecords', payload.id), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    return { syncedAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePhsRecordFromFirestore(
  recordId: string
): Promise<void> {
  if (!auth.currentUser) return;
  const safeId = sanitizeDocId(recordId, 'phs');
  const path = `phsRecords/${safeId}`;
  try {
    await deleteDoc(doc(db, 'phsRecords', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncFeatureRecordToFirestore(
  featureId: string,
  record: CustomFeatureRecord,
  fallbackName: string
): Promise<{ syncedAt: string } | null> {
  if (!auth.currentUser) return null;
  const safeFeatId = sanitizeDocId(featureId, 'feat');
  const payload = buildCustomFeatureRecordPayload(
    attachSubmitterMeta(record, fallbackName)
  );
  const path = `customFeatures/${safeFeatId}/records/${payload.id}`;
  try {
    await setDoc(doc(db, 'customFeatures', safeFeatId, 'records', payload.id), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    return { syncedAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteFeatureRecordFromFirestore(
  featureId: string,
  recordId: string
): Promise<void> {
  if (!auth.currentUser) return;
  const safeFeatId = sanitizeDocId(featureId, 'feat');
  const safeRecId = sanitizeDocId(recordId, 'rec');
  const path = `customFeatures/${safeFeatId}/records/${safeRecId}`;
  try {
    await deleteDoc(doc(db, 'customFeatures', safeFeatId, 'records', safeRecId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface AdminLiveSyncHandlers {
  onHariBukaReports: (reports: HariBukaReport[]) => void;
  onKunjunganReports: (visits: KunjunganRumahReport[]) => void;
  onPhsRecords: (records: PhsFamilyRecord[]) => void;
  onDrafts: (drafts: RemoteDraftDoc[]) => void;
  onFeatureRecords: (featureId: string, records: CustomFeatureRecord[]) => void;
  onError: (message: string) => void;
}

export function subscribeAdminLiveSync(
  kaderFeatureIds: string[],
  handlers: AdminLiveSyncHandlers
): () => void {
  const unsubs: (() => void)[] = [];

  const handleErr = (path: string) => (error: unknown) => {
    const msg = error instanceof Error ? error.message : String(error);
    console.error(`Firestore live listener error (${path}):`, msg);
    handlers.onError(msg);
  };

  unsubs.push(
    onSnapshot(
      query(collection(db, 'hariBukaReports'), limit(500)),
      (snap) => {
        const docs = snap.docs.map((d) => d.data() as Record<string, unknown>);
        handlers.onHariBukaReports(normalizeRemoteHariBukaReports(docs));
      },
      handleErr('hariBukaReports')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'kunjunganRumahReports'), limit(500)),
      (snap) => {
        const docs = snap.docs.map((d) => d.data() as Record<string, unknown>);
        handlers.onKunjunganReports(normalizeRemoteKunjunganReports(docs));
      },
      handleErr('kunjunganRumahReports')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'phsRecords'), limit(500)),
      (snap) => {
        const docs = snap.docs.map((d) => d.data() as Record<string, unknown>);
        handlers.onPhsRecords(normalizeRemotePhsRecords(docs));
      },
      handleErr('phsRecords')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'kaderDrafts'), limit(200)),
      (snap) => {
        const docs = snap.docs.map((d) => d.data() as Record<string, unknown>);
        handlers.onDrafts(normalizeRemoteDrafts(docs));
      },
      handleErr('kaderDrafts')
    )
  );

  for (const rawId of kaderFeatureIds) {
    const safeFeatId = sanitizeDocId(rawId, 'feat');
    const path = `customFeatures/${safeFeatId}/records`;
    unsubs.push(
      onSnapshot(
        query(collection(db, path), limit(500)),
        (snap) => {
          const docs = snap.docs.map((d) => d.data() as Record<string, unknown>);
          handlers.onFeatureRecords(rawId, normalizeRemoteFeatureRecords(docs));
        },
        handleErr(path)
      )
    );
  }

  return () => {
    for (const unsub of unsubs) {
      unsub();
    }
  };
}



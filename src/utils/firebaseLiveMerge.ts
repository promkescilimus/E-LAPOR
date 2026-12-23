import type {
  AppState,
  CustomFeatureRecord,
  HariBukaDraft,
  HariBukaReport,
  KunjunganRumahReport,
  PhsFamilyRecord,
} from '../types/posyandu';

export type RemoteDraftDoc = HariBukaDraft & { id: string };

function toComparableIso(value: unknown): string {
  if (typeof value === 'string') {
    return value.trim();
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return new Date(value).toISOString();
  }
  if (value && typeof value === 'object') {
    if (
      'toDate' in value &&
      typeof (value as { toDate: () => Date }).toDate === 'function'
    ) {
      try {
        return (value as { toDate: () => Date }).toDate().toISOString();
      } catch {
        return '';
      }
    }
    if (
      'seconds' in value &&
      typeof (value as { seconds: unknown }).seconds === 'number' &&
      Number.isFinite((value as { seconds: number }).seconds)
    ) {
      const seconds = (value as { seconds: number }).seconds;
      const nanos =
        'nanoseconds' in value &&
        typeof (value as { nanoseconds: unknown }).nanoseconds === 'number' &&
        Number.isFinite((value as { nanoseconds: number }).nanoseconds)
          ? (value as { nanoseconds: number }).nanoseconds
          : 0;
      return new Date(seconds * 1000 + Math.floor(nanos / 1e6)).toISOString();
    }
  }
  return '';
}

function toIsoTimestamp(value: unknown): string {
  return toComparableIso(value) || new Date().toISOString();
}

function getComparableTime(item: {
  updatedAt?: unknown;
  createdAt?: unknown;
  savedAt?: unknown;
}): string {
  return (
    toComparableIso(item.updatedAt) ||
    toComparableIso(item.savedAt) ||
    toComparableIso(item.createdAt) ||
    ''
  );
}

function mergeListById<T extends { id: string; updatedAt?: string; createdAt?: string }>(
  localItems: T[],
  remoteItems: T[]
): { merged: T[]; addedCount: number; updatedCount: number } {
  if (remoteItems.length === 0) {
    return { merged: localItems, addedCount: 0, updatedCount: 0 };
  }

  const map = new Map<string, T>();
  for (const item of localItems) {
    map.set(item.id, item);
  }

  let addedCount = 0;
  let updatedCount = 0;

  for (const remote of remoteItems) {
    const existing = map.get(remote.id);
    if (!existing) {
      map.set(remote.id, remote);
      addedCount += 1;
      continue;
    }
    const remoteTime = getComparableTime(remote);
    const localTime = getComparableTime(existing);
    if (
      remoteTime >= localTime &&
      JSON.stringify(remote) !== JSON.stringify(existing)
    ) {
      map.set(remote.id, remote);
      updatedCount += 1;
    }
  }

  const merged = Array.from(map.values()).sort((a, b) =>
    getComparableTime(b).localeCompare(getComparableTime(a))
  );
  return { merged, addedCount, updatedCount };
}

export function normalizeRemoteHariBukaReports(
  rawDocs: Record<string, unknown>[]
): HariBukaReport[] {
  return rawDocs.map((d) => ({
    ...(d as unknown as HariBukaReport),
    createdAt: toIsoTimestamp(d.createdAt),
    updatedAt: toIsoTimestamp(d.updatedAt ?? d.createdAt),
  }));
}

export function normalizeRemoteKunjunganReports(
  rawDocs: Record<string, unknown>[]
): KunjunganRumahReport[] {
  return rawDocs.map((d) => {
    const rest = { ...d };
    delete rest.updatedAt;
    return {
      ...(rest as unknown as KunjunganRumahReport),
      createdAt: toIsoTimestamp(d.createdAt ?? d.updatedAt),
    };
  });
}

export function normalizeRemotePhsRecords(
  rawDocs: Record<string, unknown>[]
): PhsFamilyRecord[] {
  return rawDocs.map((d) => ({
    ...(d as unknown as PhsFamilyRecord),
    createdAt: toIsoTimestamp(d.createdAt),
    updatedAt: toIsoTimestamp(d.updatedAt ?? d.createdAt),
  }));
}

export function normalizeRemoteFeatureRecords(
  rawDocs: Record<string, unknown>[]
): CustomFeatureRecord[] {
  return rawDocs.map((d) => ({
    ...(d as unknown as CustomFeatureRecord),
    createdAt: toIsoTimestamp(d.createdAt),
    updatedAt: toIsoTimestamp(d.updatedAt ?? d.createdAt),
  }));
}

export function normalizeRemoteDrafts(
  rawDocs: Record<string, unknown>[]
): RemoteDraftDoc[] {
  return rawDocs
    .filter(
      (d) =>
        typeof d.posyanduId === 'string' && d.posyanduId.trim().length > 0
    )
    .map((d) => {
      const rest = { ...d };
      delete rest.updatedAt;
      return {
        ...(rest as unknown as RemoteDraftDoc),
        id: typeof d.id === 'string' ? d.id : `draft-${String(d.posyanduId)}`,
        posyanduId: String(d.posyanduId),
        step:
          d.step === 1 || d.step === 2 || d.step === 3 || d.step === 4
            ? d.step
            : 1,
        melayaniSemuaUsia:
          typeof d.melayaniSemuaUsia === 'boolean' ? d.melayaniSemuaUsia : null,
        statusPmt:
          d.statusPmt === 'sesuai_standar' ||
          d.statusPmt === 'belum_standar' ||
          d.statusPmt === 'tidak_ada'
            ? d.statusPmt
            : null,
        topikPenyuluhan: Array.isArray(d.topikPenyuluhan)
          ? (d.topikPenyuluhan as string[])
          : [],
        sumberDana: Array.isArray(d.sumberDana)
          ? (d.sumberDana as string[])
          : [],
        catatanKendala:
          typeof d.catatanKendala === 'string' ? d.catatanKendala : '',
        savedAt: toIsoTimestamp(d.savedAt ?? d.updatedAt),
      };
    });
}

export function mergeRemoteHariBukaIntoState(
  state: AppState,
  remoteReports: HariBukaReport[]
): { state: AppState; addedCount: number; updatedCount: number } {
  const { merged, addedCount, updatedCount } = mergeListById(
    state.hariBukaReports,
    remoteReports
  );
  if (addedCount === 0 && updatedCount === 0) {
    return { state, addedCount: 0, updatedCount: 0 };
  }

  // If a Posyandu still has zeroed sasaran, reflect the incoming report's sasaran locally
  const remoteSasaranByPyd = new Map<string, HariBukaReport['clusters']>();
  for (const rep of remoteReports) {
    const total =
      (rep.clusters?.bayi_balita?.sasaran ?? 0) +
      (rep.clusters?.ibu_hamil?.sasaran ?? 0) +
      (rep.clusters?.remaja?.sasaran ?? 0) +
      (rep.clusters?.usia_produktif?.sasaran ?? 0) +
      (rep.clusters?.lansia?.sasaran ?? 0);
    if (total > 0) {
      remoteSasaranByPyd.set(rep.posyanduId, rep.clusters);
    }
  }

  const nextPosyandus =
    remoteSasaranByPyd.size === 0
      ? state.posyandus
      : state.posyandus.map((p) => {
          const currentTotal = Object.values(p.defaultSasaran).reduce(
            (sum, v) => sum + v,
            0
          );
          const incomingClusters = remoteSasaranByPyd.get(p.id);
          if (currentTotal > 0 || !incomingClusters) return p;
          return {
            ...p,
            defaultSasaran: {
              bayi_balita: incomingClusters.bayi_balita.sasaran,
              ibu_hamil: incomingClusters.ibu_hamil.sasaran,
              remaja: incomingClusters.remaja.sasaran,
              usia_produktif: incomingClusters.usia_produktif.sasaran,
              lansia: incomingClusters.lansia.sasaran,
            },
          };
        });

  return {
    state: {
      ...state,
      posyandus: nextPosyandus,
      hariBukaReports: merged,
    },
    addedCount,
    updatedCount,
  };
}

export function mergeRemoteKunjunganIntoState(
  state: AppState,
  remoteVisits: KunjunganRumahReport[]
): { state: AppState; addedCount: number; updatedCount: number } {
  const { merged, addedCount, updatedCount } = mergeListById(
    state.kunjunganRumahReports,
    remoteVisits
  );
  if (addedCount === 0 && updatedCount === 0) {
    return { state, addedCount: 0, updatedCount: 0 };
  }
  return {
    state: { ...state, kunjunganRumahReports: merged },
    addedCount,
    updatedCount,
  };
}

export function mergeRemotePhsIntoState(
  state: AppState,
  remoteRecords: PhsFamilyRecord[]
): { state: AppState; addedCount: number; updatedCount: number } {
  const { merged, addedCount, updatedCount } = mergeListById(
    state.phsRecords,
    remoteRecords
  );
  if (addedCount === 0 && updatedCount === 0) {
    return { state, addedCount: 0, updatedCount: 0 };
  }
  return {
    state: { ...state, phsRecords: merged },
    addedCount,
    updatedCount,
  };
}

export function mergeRemoteFeatureRecordsIntoState(
  state: AppState,
  featureId: string,
  remoteRecords: CustomFeatureRecord[]
): { state: AppState; addedCount: number; updatedCount: number } {
  const target = state.customFeatures.find((f) => f.id === featureId);
  if (!target) {
    return { state, addedCount: 0, updatedCount: 0 };
  }
  const { merged, addedCount, updatedCount } = mergeListById(
    target.records,
    remoteRecords
  );
  if (addedCount === 0 && updatedCount === 0) {
    return { state, addedCount: 0, updatedCount: 0 };
  }
  return {
    state: {
      ...state,
      customFeatures: state.customFeatures.map((f) =>
        f.id === featureId ? { ...f, records: merged } : f
      ),
    },
    addedCount,
    updatedCount,
  };
}

export function mergeRemoteDraftsIntoState(
  state: AppState,
  remoteDrafts: RemoteDraftDoc[],
  previouslyTrackedPosyanduIds: Set<string>
): {
  state: AppState;
  changedCount: number;
  nextTrackedPosyanduIds: Set<string>;
} {
  const nextDrafts: Record<string, HariBukaDraft> = { ...state.draftHariBuka };
  const nextTracked = new Set<string>();
  let changedCount = 0;

  // Keep the latest draft per posyanduId
  const latestByPosyandu = new Map<string, RemoteDraftDoc>();
  for (const draft of remoteDrafts) {
    nextTracked.add(draft.posyanduId);
    const prev = latestByPosyandu.get(draft.posyanduId);
    if (!prev || draft.savedAt >= prev.savedAt) {
      latestByPosyandu.set(draft.posyanduId, draft);
    }
  }

  // Upsert newer remote drafts
  for (const [posyanduId, remoteDraft] of latestByPosyandu.entries()) {
    const existing = nextDrafts[posyanduId];
    const cleanDraft: HariBukaDraft = {
      posyanduId: remoteDraft.posyanduId,
      step: remoteDraft.step,
      tanggalKegiatan: remoteDraft.tanggalKegiatan,
      melayaniSemuaUsia: remoteDraft.melayaniSemuaUsia,
      kaderHadir: remoteDraft.kaderHadir,
      clusters: remoteDraft.clusters,
      topikPenyuluhan: remoteDraft.topikPenyuluhan,
      statusPmt: remoteDraft.statusPmt,
      sumberDana: remoteDraft.sumberDana,
      catatanKendala: remoteDraft.catatanKendala,
      ...(remoteDraft.fotoDataUrl ? { fotoDataUrl: remoteDraft.fotoDataUrl } : {}),
      ...(remoteDraft.fotoLabel ? { fotoLabel: remoteDraft.fotoLabel } : {}),
      ...(remoteDraft.editingReportId
        ? { editingReportId: remoteDraft.editingReportId }
        : {}),
      ...(remoteDraft.submittedByUid
        ? { submittedByUid: remoteDraft.submittedByUid }
        : {}),
      ...(remoteDraft.submittedByName
        ? { submittedByName: remoteDraft.submittedByName }
        : {}),
      savedAt: remoteDraft.savedAt,
    };

    if (
      !existing ||
      (cleanDraft.savedAt >= existing.savedAt &&
        JSON.stringify(cleanDraft) !== JSON.stringify(existing))
    ) {
      nextDrafts[posyanduId] = cleanDraft;
      changedCount += 1;
    }
  }

  // Remove drafts that were previously synced from Firestore and are now deleted (e.g. after submit)
  for (const oldPydId of previouslyTrackedPosyanduIds) {
    if (!nextTracked.has(oldPydId) && oldPydId in nextDrafts) {
      delete nextDrafts[oldPydId];
      changedCount += 1;
    }
  }

  if (changedCount === 0) {
    return { state, changedCount: 0, nextTrackedPosyanduIds: nextTracked };
  }

  return {
    state: { ...state, draftHariBuka: nextDrafts },
    changedCount,
    nextTrackedPosyanduIds: nextTracked,
  };
}

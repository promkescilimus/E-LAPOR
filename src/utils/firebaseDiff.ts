import type { AppState } from '../types/posyandu';
import {
  buildAppSettingsPayload,
  buildAuditLogPayload,
  buildCustomFeaturePayload,
  buildCustomFeatureRecordPayload,
  buildHariBukaReportPayload,
  buildKaderPayload,
  buildKunjunganPayload,
  buildPhsRecordPayload,
  buildPosyanduPayload,
  buildPublicLoginConfigPayload,
  buildUserAccountPayload,
  sanitizeDocId,
} from './firebasePayload';

export type FirebaseSyncOp =
  | {
      type: 'set';
      path: string;
      data: Record<string, unknown>;
    }
  | {
      type: 'delete';
      path: string;
    };

function serialize(value: unknown): string {
  return JSON.stringify(value);
}

function diffCollection<T>(
  prevItems: T[],
  nextItems: T[],
  collectionPath: string,
  buildPayload: (item: T) => Record<string, unknown> & { id: string }
): FirebaseSyncOp[] {
  const ops: FirebaseSyncOp[] = [];
  const prevMap = new Map<string, { json: string }>();
  for (const item of prevItems) {
    const payload = buildPayload(item);
    prevMap.set(payload.id, { json: serialize(payload) });
  }

  const nextIds = new Set<string>();
  for (const item of nextItems) {
    const payload = buildPayload(item);
    nextIds.add(payload.id);
    const prevEntry = prevMap.get(payload.id);
    if (!prevEntry || prevEntry.json !== serialize(payload)) {
      ops.push({
        type: 'set',
        path: `${collectionPath}/${payload.id}`,
        data: payload,
      });
    }
  }

  for (const id of prevMap.keys()) {
    if (!nextIds.has(id)) {
      ops.push({
        type: 'delete',
        path: `${collectionPath}/${id}`,
      });
    }
  }

  return ops;
}

/**
 * Computes the minimal ordered list of Firestore set/delete operations needed
 * to bring Firestore from `prevState` to `nextState`.
 * Pure UI fields (`activeRole`, `draftHariBuka`) are intentionally excluded to
 * avoid unnecessary Firestore writes.
 */
export function computeStateSyncOps(
  prevState: AppState,
  nextState: AppState
): FirebaseSyncOp[] {
  const ops: FirebaseSyncOp[] = [];

  // 1. appSettings/puskesmas
  const prevSettings = buildAppSettingsPayload(prevState);
  const nextSettings = buildAppSettingsPayload(nextState);
  if (serialize(prevSettings) !== serialize(nextSettings)) {
    ops.push({
      type: 'set',
      path: 'appSettings/puskesmas',
      data: nextSettings,
    });
  }

  // 2. publicConfig/login_display
  const prevLoginCfg = buildPublicLoginConfigPayload(prevState.loginPageConfig);
  const nextLoginCfg = buildPublicLoginConfigPayload(nextState.loginPageConfig);
  if (serialize(prevLoginCfg) !== serialize(nextLoginCfg)) {
    ops.push({
      type: 'set',
      path: 'publicConfig/login_display',
      data: nextLoginCfg,
    });
  }

  // 3. Flat collections
  ops.push(
    ...diffCollection(
      prevState.posyandus,
      nextState.posyandus,
      'posyandus',
      buildPosyanduPayload
    ),
    ...diffCollection(
      prevState.kaders,
      nextState.kaders,
      'kaders',
      buildKaderPayload
    ),
    ...diffCollection(
      prevState.hariBukaReports,
      nextState.hariBukaReports,
      'hariBukaReports',
      buildHariBukaReportPayload
    ),
    ...diffCollection(
      prevState.kunjunganRumahReports,
      nextState.kunjunganRumahReports,
      'kunjunganRumahReports',
      buildKunjunganPayload
    ),
    ...diffCollection(
      prevState.phsRecords,
      nextState.phsRecords,
      'phsRecords',
      buildPhsRecordPayload
    ),
    ...diffCollection(
      prevState.accounts,
      nextState.accounts,
      'appAccounts',
      buildUserAccountPayload
    ),
    ...diffCollection(
      prevState.auditLogs.slice(0, 100),
      nextState.auditLogs.slice(0, 100),
      'auditLogs',
      buildAuditLogPayload
    )
  );

  // 4. Custom features + nested records subcollection (parent set before child)
  const prevFeatMap = new Map<
    string,
    { json: string; records: AppState['customFeatures'][number]['records'] }
  >();
  for (const feat of prevState.customFeatures) {
    const featPayload = buildCustomFeaturePayload(feat);
    prevFeatMap.set(featPayload.id, {
      json: serialize(featPayload),
      records: feat.records,
    });
  }

  const nextFeatIds = new Set<string>();
  for (const feat of nextState.customFeatures) {
    const featPayload = buildCustomFeaturePayload(feat);
    nextFeatIds.add(featPayload.id);
    const prevFeat = prevFeatMap.get(featPayload.id);
    if (!prevFeat || prevFeat.json !== serialize(featPayload)) {
      ops.push({
        type: 'set',
        path: `customFeatures/${featPayload.id}`,
        data: featPayload,
      });
    }
    ops.push(
      ...diffCollection(
        prevFeat?.records ?? [],
        feat.records,
        `customFeatures/${featPayload.id}/records`,
        buildCustomFeatureRecordPayload
      )
    );
  }

  // Delete removed features and their child records first
  for (const feat of prevState.customFeatures) {
    const featId = sanitizeDocId(feat.id, 'feat');
    if (!nextFeatIds.has(featId)) {
      for (const rec of feat.records) {
        const recId = sanitizeDocId(rec.id, 'rec');
        ops.push({
          type: 'delete',
          path: `customFeatures/${featId}/records/${recId}`,
        });
      }
      ops.push({
        type: 'delete',
        path: `customFeatures/${featId}`,
      });
    }
  }

  return ops;
}

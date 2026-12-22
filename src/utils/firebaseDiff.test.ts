import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_SEED_STATE } from '../data/seedData';
import type { AppState } from '../types/posyandu';
import { computeStateSyncOps } from './firebaseDiff';

function cloneState(state: AppState): AppState {
  return JSON.parse(JSON.stringify(state)) as AppState;
}

test('returns zero ops when state is unchanged or only UI fields change', () => {
  const base = cloneState(INITIAL_SEED_STATE);
  const next = cloneState(base);
  next.activeRole = base.activeRole === 'admin' ? 'kader' : 'admin';
  next.draftHariBuka = {
    'pyd-1': {
      posyanduId: 'pyd-1',
      step: 1,
      tanggalKegiatan: '2026-12-15',
      melayaniSemuaUsia: true,
      kaderHadir: 5,
      clusters: {
        bayi_balita: { sasaran: 10, hadir: 5, dirujuk: 0 },
        ibu_hamil: { sasaran: 2, hadir: 1, dirujuk: 0 },
        remaja: { sasaran: 5, hadir: 2, dirujuk: 0 },
        usia_produktif: { sasaran: 10, hadir: 4, dirujuk: 0 },
        lansia: { sasaran: 5, hadir: 3, dirujuk: 0 },
      },
      topikPenyuluhan: [],
      statusPmt: 'sesuai_standar',
      sumberDana: [],
      catatanKendala: '',
      savedAt: '2026-12-15T00:00:00.000Z',
    },
  };

  assert.deepEqual(computeStateSyncOps(base, next), []);
});

test('emits single set op when editing a posyandu', () => {
  const base = cloneState(INITIAL_SEED_STATE);
  const next = cloneState(base);
  next.posyandus[0].nama = 'POSYANDU UJI BARU';

  const ops = computeStateSyncOps(base, next);
  assert.equal(ops.length, 1);
  assert.equal(ops[0].type, 'set');
  assert.equal(ops[0].path, `posyandus/${next.posyandus[0].id}`);
});

test('emits single delete op when deleting a kader', () => {
  const base = cloneState(INITIAL_SEED_STATE);
  const next = cloneState(base);
  const removed = next.kaders.pop();
  assert.ok(removed);

  const ops = computeStateSyncOps(base, next);
  assert.equal(ops.length, 1);
  assert.equal(ops[0].type, 'delete');
  assert.equal(ops[0].path, `kaders/${removed.id}`);
});

test('orders parent customFeature set before child record set on create', () => {
  const base = cloneState(INITIAL_SEED_STATE);
  const next = cloneState(base);
  next.customFeatures.push({
    id: 'feat-baru-1',
    namaMenu: 'Program Baru',
    deskripsi: 'Deskripsi singkat',
    targetRole: 'admin',
    aktif: true,
    urutan: 99,
    fields: [
      { id: 'fld-1', label: 'Judul', type: 'text', required: true },
    ],
    records: [
      {
        id: 'rec-baru-1',
        values: { 'fld-1': 'Isi pertama' },
        createdAt: '2026-12-20T00:00:00.000Z',
        updatedAt: '2026-12-20T00:00:00.000Z',
      },
    ],
    createdAt: '2026-12-20T00:00:00.000Z',
    updatedAt: '2026-12-20T00:00:00.000Z',
  });

  const ops = computeStateSyncOps(base, next);
  const parentIdx = ops.findIndex((o) => o.path === 'customFeatures/feat-baru-1');
  const childIdx = ops.findIndex(
    (o) => o.path === 'customFeatures/feat-baru-1/records/rec-baru-1'
  );
  assert.ok(parentIdx >= 0);
  assert.ok(childIdx > parentIdx);
});

test('deletes child records before parent when deleting a customFeature', () => {
  const base = cloneState(INITIAL_SEED_STATE);
  const withFeat = cloneState(base);
  withFeat.customFeatures = [
    {
      id: 'feat-del-1',
      namaMenu: 'Hapus Aku',
      deskripsi: '',
      targetRole: 'admin',
      aktif: true,
      urutan: 1,
      fields: [],
      records: [
        {
          id: 'rec-del-1',
          values: {},
          createdAt: '2026-12-20T00:00:00.000Z',
          updatedAt: '2026-12-20T00:00:00.000Z',
        },
      ],
      createdAt: '2026-12-20T00:00:00.000Z',
      updatedAt: '2026-12-20T00:00:00.000Z',
    },
  ];
  const next = cloneState(withFeat);
  next.customFeatures = [];

  const ops = computeStateSyncOps(withFeat, next);
  const childIdx = ops.findIndex(
    (o) =>
      o.type === 'delete' &&
      o.path === 'customFeatures/feat-del-1/records/rec-del-1'
  );
  const parentIdx = ops.findIndex(
    (o) => o.type === 'delete' && o.path === 'customFeatures/feat-del-1'
  );
  assert.ok(childIdx >= 0);
  assert.ok(parentIdx > childIdx);
});

test('syncs publicConfig/login_display and auditLogs clearing cleanly', () => {
  const base = cloneState(INITIAL_SEED_STATE);
  const next = cloneState(base);
  next.loginPageConfig.namaAplikasi = 'E-Lapor Cilimus Update';
  next.auditLogs = [];

  const ops = computeStateSyncOps(base, next);
  assert.ok(
    ops.some(
      (o) => o.type === 'set' && o.path === 'publicConfig/login_display'
    )
  );
  for (const log of base.auditLogs.slice(0, 100)) {
    assert.ok(
      ops.some(
        (o) => o.type === 'delete' && o.path === `auditLogs/${log.id}`
      )
    );
  }
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_SEED_STATE } from '../data/seedData';
import type { AppState, HariBukaReport } from '../types/posyandu';
import {
  mergeRemoteDraftsIntoState,
  mergeRemoteHariBukaIntoState,
  mergeRemoteKunjunganIntoState,
  mergeRemotePhsIntoState,
  normalizeRemoteKunjunganReports,
} from './firebaseLiveMerge';

function cloneState(state: AppState): AppState {
  return JSON.parse(JSON.stringify(state)) as AppState;
}

test('mergeRemoteHariBukaIntoState adds incoming kader report and populates zeroed posyandu sasaran', () => {
  const base = cloneState(INITIAL_SEED_STATE);
  const targetPyd = base.posyandus[0];
  targetPyd.defaultSasaran = {
    bayi_balita: 0,
    ibu_hamil: 0,
    remaja: 0,
    usia_produktif: 0,
    lansia: 0,
  };

  const incoming: HariBukaReport = {
    id: 'rep-live-1',
    posyanduId: targetPyd.id,
    bulanKey: '2026-12',
    tanggalKegiatan: '2026-12-21',
    melayaniSemuaUsia: true,
    kaderHadir: 5,
    clusters: {
      bayi_balita: { sasaran: 25, hadir: 20, dirujuk: 0 },
      ibu_hamil: { sasaran: 5, hadir: 5, dirujuk: 0 },
      remaja: { sasaran: 10, hadir: 8, dirujuk: 0 },
      usia_produktif: { sasaran: 30, hadir: 22, dirujuk: 1 },
      lansia: { sasaran: 15, hadir: 12, dirujuk: 0 },
    },
    topikPenyuluhan: ['Gizi seimbang'],
    statusPmt: 'sesuai_standar',
    sumberDana: ['Dana Desa'],
    catatanKendala: '',
    status: 'Menunggu Verifikasi',
    catatanAdmin: '',
    submittedByUid: 'uid-kader-1',
    submittedByName: 'Kader Melati',
    createdAt: '2026-12-21T08:00:00.000Z',
    updatedAt: '2026-12-21T08:00:00.000Z',
  };

  const result = mergeRemoteHariBukaIntoState(base, [incoming]);
  assert.equal(result.addedCount, 1);
  assert.ok(result.state.hariBukaReports.some((r) => r.id === 'rep-live-1'));
  const updatedPyd = result.state.posyandus.find((p) => p.id === targetPyd.id);
  assert.equal(updatedPyd?.defaultSasaran.bayi_balita, 25);
});

test('mergeRemoteHariBukaIntoState preserves local reports when remote snapshot is empty', () => {
  const base = cloneState(INITIAL_SEED_STATE);
  const result = mergeRemoteHariBukaIntoState(base, []);
  assert.equal(result.addedCount, 0);
  assert.equal(result.updatedCount, 0);
  assert.equal(result.state.hariBukaReports.length, base.hariBukaReports.length);
});

test('mergeRemoteDraftsIntoState adds new remote draft and removes previously tracked draft once deleted', () => {
  const base = cloneState(INITIAL_SEED_STATE);
  const draft = {
    id: 'draft-pyd-1-uid1',
    posyanduId: 'pyd-1',
    step: 2 as const,
    tanggalKegiatan: '2026-12-21',
    melayaniSemuaUsia: true,
    kaderHadir: 5,
    clusters: {
      bayi_balita: { sasaran: 20, hadir: 15, dirujuk: 0 },
      ibu_hamil: { sasaran: 2, hadir: 2, dirujuk: 0 },
      remaja: { sasaran: 10, hadir: 7, dirujuk: 0 },
      usia_produktif: { sasaran: 15, hadir: 10, dirujuk: 0 },
      lansia: { sasaran: 8, hadir: 6, dirujuk: 0 },
    },
    topikPenyuluhan: [],
    statusPmt: null,
    sumberDana: [],
    catatanKendala: '',
    submittedByUid: 'uid-1',
    submittedByName: 'Kader Uji',
    savedAt: '2026-12-21T09:00:00.000Z',
  };

  const added = mergeRemoteDraftsIntoState(base, [draft], new Set());
  assert.equal(added.changedCount, 1);
  assert.equal(added.state.draftHariBuka['pyd-1']?.step, 2);
  assert.ok(added.nextTrackedPosyanduIds.has('pyd-1'));

  const cleared = mergeRemoteDraftsIntoState(
    added.state,
    [],
    added.nextTrackedPosyanduIds
  );
  assert.equal(cleared.changedCount, 1);
  assert.equal(cleared.state.draftHariBuka['pyd-1'], undefined);
});

test('mergeRemotePhsIntoState merges newer remote PHS record without dropping local records', () => {
  const base = cloneState(INITIAL_SEED_STATE);
  const localCount = base.phsRecords.length;
  const result = mergeRemotePhsIntoState(base, [
    {
      id: 'phs-live-1',
      posyanduId: 'pyd-1',
      bulanKey: '2026-12',
      tanggalPendataan: '2026-12-21',
      rt: '01',
      rw: '02',
      namaPosyandu: 'Melati 1',
      desa: 'CILIMUS',
      kecamatan: 'Cilimus',
      puskesmas: 'UPTD Puskesmas Cilimus',
      nomorUrutKk: '1',
      namaKepalaKeluarga: 'Keluarga Uji',
      anggotaRumahTangga: [],
      submittedByUid: 'uid-kader-1',
      submittedByName: 'Kader Uji',
      createdAt: '2026-12-21T09:00:00.000Z',
      updatedAt: '2026-12-21T09:00:00.000Z',
    },
  ]);

  assert.equal(result.addedCount, 1);
  assert.equal(result.state.phsRecords.length, localCount + 1);
});

test('normalizeRemoteKunjunganReports strips raw Firestore Timestamp updatedAt and merge sorts safely', () => {
  const firestoreTimestamp = {
    seconds: 1766307600,
    nanoseconds: 0,
    toDate: () => new Date('2025-12-21T09:00:00.000Z'),
  };

  const normalized = normalizeRemoteKunjunganReports([
    {
      id: 'kjg-ts-1',
      posyanduId: 'pyd-1',
      bulanKey: '2026-12',
      tanggalKunjungan: '2026-12-21',
      namaKeluarga: 'Keluarga Satu',
      sasaran: 'ibu_hamil',
      namaKader: 'Kader A',
      temuanSingkat: 'Normal',
      tindakLanjut: 'Edukasi',
      status: 'Menunggu Verifikasi',
      createdAt: '2026-12-21T08:00:00.000Z',
      updatedAt: firestoreTimestamp,
    },
    {
      id: 'kjg-ts-2',
      posyanduId: 'pyd-1',
      bulanKey: '2026-12',
      tanggalKunjungan: '2026-12-22',
      namaKeluarga: 'Keluarga Dua',
      sasaran: 'balita',
      namaKader: 'Kader B',
      temuanSingkat: 'Perlu pantau',
      tindakLanjut: 'Rujuk Puskesmas',
      status: 'Menunggu Verifikasi',
      createdAt: { seconds: 1766394000, nanoseconds: 0 },
      updatedAt: { seconds: 1766394000, nanoseconds: 0 },
    },
  ]);

  assert.equal('updatedAt' in normalized[0], false);
  assert.equal('updatedAt' in normalized[1], false);
  assert.equal(
    normalized[1].createdAt,
    new Date(1766394000 * 1000).toISOString()
  );

  const base = cloneState(INITIAL_SEED_STATE);
  // Simulate a stale local kunjungan item carrying a serialized Timestamp updatedAt
  const pollutedLocal = base.kunjunganRumahReports.map((item, idx) =>
    idx === 0
      ? ({
          ...item,
          updatedAt: { seconds: 1700000000, nanoseconds: 0 },
        } as unknown as typeof item)
      : item
  );
  const pollutedState: AppState = {
    ...base,
    kunjunganRumahReports: pollutedLocal,
  };

  const merged = mergeRemoteKunjunganIntoState(pollutedState, normalized);
  assert.equal(merged.addedCount, 2);
  assert.ok(merged.state.kunjunganRumahReports.length >= 2);
  assert.equal(merged.state.kunjunganRumahReports[0].id, 'kjg-ts-1');
});


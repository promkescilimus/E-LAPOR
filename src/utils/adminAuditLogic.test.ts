import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_SEED_STATE } from '../data/seedData';
import type { HariBukaReport, KunjunganRumahReport } from '../types/posyandu';
import {
  addKaderAdmin,
  addPosyanduAdmin,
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
} from './adminAuditLogic';

test('Admin can add, edit, and delete Posyandu while maintaining audit logs', () => {
  const addRes = addPosyanduAdmin(INITIAL_SEED_STATE, {
    nama: 'PYD Anggrek Baru',
    desa: 'CILIMUS',
    kecamatan: 'Cilimus',
    kabupaten: 'KAB. KUNINGAN',
    provinsi: 'JAWA BARAT',
    puskesmas: 'UPTD Puskesmas Cilimus',
    noRegPuskesmas: '1030779',
    statusKriteria: 'MEMENUHI',
    strata: 'Madya',
    jumlahKaderTerdaftar: 6,
    namaKetuaKader: 'Ibu Sari',
    defaultSasaran: {
      bayi_balita: 30,
      ibu_hamil: 7,
      remaja: 20,
      usia_produktif: 40,
      lansia: 20,
    },
  });

  assert.equal(addRes.ok, true);
  if (!addRes.ok) return;
  assert.equal(addRes.state.posyandus.length, 44);
  assert.equal(addRes.posyandu.nomorUrut, 44);
  assert.equal(addRes.state.auditLogs[0].action, 'TAMBAH');

  const editRes = updatePosyanduAdmin(addRes.state, addRes.posyandu.id, {
    nomorUrut: 44,
    nama: 'PYD Anggrek Baru Update',
    desa: 'CILIMUS',
    kecamatan: 'Cilimus',
    kabupaten: 'KAB. KUNINGAN',
    provinsi: 'JAWA BARAT',
    puskesmas: 'UPTD Puskesmas Cilimus',
    noRegPuskesmas: '1030779',
    statusKriteria: 'MEMENUHI',
    strata: 'Utama',
    jumlahKaderTerdaftar: 7,
    namaKetuaKader: 'Ibu Sari Dewi',
    defaultSasaran: addRes.posyandu.defaultSasaran,
  });
  assert.equal(editRes.ok, true);
  if (!editRes.ok) return;
  const updated = editRes.state.posyandus.find((p) => p.id === addRes.posyandu.id);
  assert.equal(updated?.strata, 'Utama');
  assert.equal(updated?.jumlahKaderTerdaftar, 7);
  assert.equal(editRes.state.auditLogs[0].action, 'UBAH');

  const delRes = deletePosyanduAdmin(editRes.state, addRes.posyandu.id);
  assert.equal(delRes.ok, true);
  if (!delRes.ok) return;
  assert.equal(delRes.state.posyandus.length, 43);
  assert.equal(delRes.state.auditLogs[0].action, 'HAPUS');
});

test('Admin Promkes verifies pending Hari Buka report and writes audit trail', () => {
  const verifiedState = verifyHariBukaReportAdmin(
    INITIAL_SEED_STATE,
    'rep-pyd24-2026-12',
    'Sudah Diverifikasi',
    'Terverifikasi oleh Admin Promkes.',
    'admin'
  );
  const report = verifiedState.hariBukaReports.find(
    (r) => r.id === 'rep-pyd24-2026-12'
  );
  assert.equal(report?.status, 'Sudah Diverifikasi');
  assert.equal(report?.catatanAdmin, 'Terverifikasi oleh Admin Promkes.');
  assert.ok(report?.namaVerifikator?.includes('Admin Promkes'));
  assert.equal(verifiedState.auditLogs[0].action, 'VERIFIKASI');
});

test('Admin can create, edit, and delete Hari Buka reports with cluster validation', () => {
  const invalidReport: HariBukaReport = {
    id: 'rep-invalid',
    posyanduId: 'pyd-23',
    bulanKey: '2026-12',
    tanggalKegiatan: '2026-12-16',
    melayaniSemuaUsia: true,
    kaderHadir: 5,
    clusters: {
      bayi_balita: { sasaran: 20, hadir: 25, dirujuk: 0 }, // invalid
      ibu_hamil: { sasaran: 6, hadir: 5, dirujuk: 0 },
      remaja: { sasaran: 20, hadir: 15, dirujuk: 0 },
      usia_produktif: { sasaran: 40, hadir: 30, dirujuk: 0 },
      lansia: { sasaran: 20, hadir: 15, dirujuk: 0 },
    },
    topikPenyuluhan: ['Imunisasi'],
    statusPmt: 'sesuai_standar',
    sumberDana: ['Dana Desa'],
    catatanKendala: '',
    status: 'Sudah Diverifikasi',
    catatanAdmin: 'OK',
    createdAt: '2026-12-16T10:00:00.000Z',
    updatedAt: '2026-12-16T10:00:00.000Z',
  };
  const badRes = upsertHariBukaReportAdmin(INITIAL_SEED_STATE, invalidReport, 'create');
  assert.equal(badRes.ok, false);

  const validReport: HariBukaReport = {
    ...invalidReport,
    id: 'rep-new-pyd23',
    clusters: {
      ...invalidReport.clusters,
      bayi_balita: { sasaran: 30, hadir: 25, dirujuk: 0 },
    },
  };
  const createRes = upsertHariBukaReportAdmin(INITIAL_SEED_STATE, validReport, 'create');
  assert.equal(createRes.ok, true);
  if (!createRes.ok) return;

  const delRes = deleteHariBukaReportAdmin(createRes.state, 'rep-new-pyd23');
  assert.equal(delRes.ok, true);
  if (!delRes.ok) return;
  assert.equal(
    delRes.state.hariBukaReports.some((r) => r.id === 'rep-new-pyd23'),
    false
  );
});

test('Admin can add, edit, delete Kunjungan Rumah, clear drafts, and update Puskesmas settings', () => {
  const newVisit: KunjunganRumahReport = {
    id: 'kr-test-1',
    posyanduId: 'pyd-23',
    bulanKey: '2026-12',
    tanggalKunjungan: '2026-12-15',
    jumlahRumah: 6,
    sasaranDikunjungi: {
      bayi_balita: 2,
      ibu_hamil: 1,
      remaja: 0,
      usia_produktif: 2,
      lansia: 3,
    },
    tindakLanjut: ['Edukasi Kesehatan Keluarga'],
    catatan: 'Kunjungan rutin',
    createdAt: '2026-12-15T10:00:00.000Z',
  };

  const addVisitRes = upsertKunjunganRumahAdmin(INITIAL_SEED_STATE, newVisit, 'create');
  assert.equal(addVisitRes.ok, true);
  if (!addVisitRes.ok) return;

  const editVisitRes = upsertKunjunganRumahAdmin(
    addVisitRes.state,
    { ...newVisit, jumlahRumah: 9 },
    'edit'
  );
  assert.equal(editVisitRes.ok, true);
  if (!editVisitRes.ok) return;
  assert.equal(
    editVisitRes.state.kunjunganRumahReports.find((v) => v.id === 'kr-test-1')?.jumlahRumah,
    9
  );

  const delVisitRes = deleteKunjunganRumahAdmin(editVisitRes.state, 'kr-test-1');
  assert.equal(delVisitRes.ok, true);
  if (!delVisitRes.ok) return;

  const settingsRes = updatePuskesmasSettingsAdmin(delVisitRes.state, {
    ...INITIAL_SEED_STATE.puskesmasSettings,
    petugasPromkes: 'Sandi Rianto, S.Tr.Kes',
    activeBulanKey: '2027-01',
  });
  assert.equal(settingsRes.ok, true);
  if (!settingsRes.ok) return;
  assert.equal(settingsRes.state.puskesmasSettings.activeBulanKey, '2027-01');
  assert.equal(settingsRes.state.auditLogs[0].action, 'PENGATURAN');

  const withDraft = {
    ...settingsRes.state,
    draftHariBuka: {
      'pyd-23': {
        posyanduId: 'pyd-23',
        step: 1 as const,
        tanggalKegiatan: '2026-12-16',
        melayaniSemuaUsia: true,
        kaderHadir: 5,
        clusters: {
          bayi_balita: { sasaran: 30, hadir: 0, dirujuk: 0 },
          ibu_hamil: { sasaran: 6, hadir: 0, dirujuk: 0 },
          remaja: { sasaran: 20, hadir: 0, dirujuk: 0 },
          usia_produktif: { sasaran: 40, hadir: 0, dirujuk: 0 },
          lansia: { sasaran: 20, hadir: 0, dirujuk: 0 },
        },
        topikPenyuluhan: [],
        statusPmt: null,
        sumberDana: [],
        catatanKendala: '',
        savedAt: '2026-12-16T08:00:00.000Z',
      },
    },
  };
  const cleared = deleteDraftAdmin(withDraft, 'pyd-23');
  assert.equal(Boolean(cleared.draftHariBuka['pyd-23']), false);
});

test('Admin can add, edit, and delete Kader and keep Posyandu kader counts synced', () => {
  const initialPyd23 = INITIAL_SEED_STATE.posyandus.find((p) => p.id === 'pyd-23');
  assert.ok(initialPyd23);
  const startCount = initialPyd23.jumlahKaderTerdaftar;

  const addRes = addKaderAdmin(INITIAL_SEED_STATE, {
    nama: 'SITI UJI KADER',
    usia: 34,
    jenisKelamin: 'P',
    posyanduId: 'pyd-23',
    tingkatan: 'MADYA',
    pelatihan25Keterampilan: false,
  });
  assert.equal(addRes.ok, true);
  if (!addRes.ok) return;
  assert.equal(addRes.state.kaders.length, 246);
  assert.equal(
    addRes.state.posyandus.find((p) => p.id === 'pyd-23')?.jumlahKaderTerdaftar,
    startCount + 1
  );
  assert.equal(addRes.state.auditLogs[0].entity, 'Kader');
  assert.equal(addRes.state.auditLogs[0].action, 'TAMBAH');

  const editRes = updateKaderAdmin(addRes.state, addRes.kader.id, {
    nomorUrut: addRes.kader.nomorUrut,
    nama: 'SITI UJI KADER',
    usia: 35,
    jenisKelamin: 'P',
    posyanduId: 'pyd-23',
    tingkatan: 'UTAMA',
    pelatihan25Keterampilan: true,
  });
  assert.equal(editRes.ok, true);
  if (!editRes.ok) return;
  const editedKader = editRes.state.kaders.find((k) => k.id === addRes.kader.id);
  assert.equal(editedKader?.tingkatan, 'UTAMA');
  assert.equal(editedKader?.pelatihan25Keterampilan, true);
  assert.equal(editRes.state.auditLogs[0].action, 'UBAH');

  const delRes = deleteKaderAdmin(editRes.state, addRes.kader.id);
  assert.equal(delRes.ok, true);
  if (!delRes.ok) return;
  assert.equal(delRes.state.kaders.length, 245);
  assert.equal(
    delRes.state.posyandus.find((p) => p.id === 'pyd-23')?.jumlahKaderTerdaftar,
    startCount
  );
  assert.equal(delRes.state.auditLogs[0].action, 'HAPUS');
});


import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCoveragePercent,
  computeAdminSummary,
  computeKaderCapacitySummary,
  formatMicrositeCsv,
  formatMicrositeTsv,
  getInitialSasaranForPosyandu,
  getPosyanduCurrentStatus,
  mapReportsToMicrositeRows,
  validateAllClusters,
  validateClusterEntry,
} from './posyanduLogic';
import { INITIAL_SEED_STATE, PUSKESMAS_INFO } from '../data/seedData';
import type { ClusterKey, ClusterMetrics } from '../types/posyandu';

test('calculateCoveragePercent computes rounded percentage and handles zero sasaran', () => {
  assert.equal(calculateCoveragePercent(40, 30), 75);
  assert.equal(calculateCoveragePercent(0, 10), 0);
  assert.equal(calculateCoveragePercent(35, 0), 0);
});

test('validateClusterEntry rejects hadir > sasaran and dirujuk > hadir', () => {
  assert.deepEqual(
    validateClusterEntry({ sasaran: 20, hadir: 25, dirujuk: 0 }),
    {
      valid: false,
      error: 'Jumlah hadir tidak boleh lebih besar dari sasaran',
    }
  );
  assert.deepEqual(
    validateClusterEntry({ sasaran: 20, hadir: 15, dirujuk: 16 }),
    {
      valid: false,
      error: 'Jumlah dirujuk tidak boleh melebihi warga yang hadir',
    }
  );
  assert.deepEqual(
    validateClusterEntry({ sasaran: 20, hadir: 18, dirujuk: 2 }),
    { valid: true }
  );
});

test('validateAllClusters checks all 5 age clusters', () => {
  const validClusters: Record<ClusterKey, ClusterMetrics> = {
    bayi_balita: { sasaran: 30, hadir: 28, dirujuk: 1 },
    ibu_hamil: { sasaran: 10, hadir: 8, dirujuk: 0 },
    remaja: { sasaran: 25, hadir: 20, dirujuk: 0 },
    usia_produktif: { sasaran: 40, hadir: 30, dirujuk: 2 },
    lansia: { sasaran: 20, hadir: 16, dirujuk: 1 },
  };
  assert.equal(validateAllClusters(validClusters), true);

  const invalidClusters: Record<ClusterKey, ClusterMetrics> = {
    ...validClusters,
    lansia: { sasaran: 20, hadir: 21, dirujuk: 0 },
  };
  assert.equal(validateAllClusters(invalidClusters), false);
});

test('database contains all 43 Posyandu from Puskesmas Cilimus PDF with MEMENUHI status', () => {
  const { posyandus, hariBukaReports, draftHariBuka } = INITIAL_SEED_STATE;
  assert.equal(posyandus.length, 43);
  assert.equal(PUSKESMAS_INFO.noRegistrasi, '1030779');
  assert.ok(posyandus.every((p) => p.statusKriteria === 'MEMENUHI'));

  const uniqueVillages = new Set(posyandus.map((p) => p.desa));
  assert.equal(uniqueVillages.size, 8);
  assert.ok(uniqueVillages.has('BANDORASA KULON'));
  assert.ok(uniqueVillages.has('BANDORASA WETAN'));
  assert.ok(uniqueVillages.has('BOJONG'));
  assert.ok(uniqueVillages.has('CARACAS'));
  assert.ok(uniqueVillages.has('CILIMUS'));
  assert.ok(uniqueVillages.has('KALIAREN'));
  assert.ok(uniqueVillages.has('SAMPORA'));
  assert.ok(uniqueVillages.has('N/A (Belum Terdata)'));

  // melati 1 (pyd-23), melati 2 (pyd-24), DAHLIA (pyd-11), MAWAR KALIAREN (pyd-28)
  assert.equal(
    getPosyanduCurrentStatus('pyd-23', hariBukaReports, draftHariBuka),
    'Belum Lapor'
  );
  assert.equal(
    getPosyanduCurrentStatus('pyd-24', hariBukaReports, draftHariBuka),
    'Menunggu Verifikasi'
  );
  assert.equal(
    getPosyanduCurrentStatus('pyd-11', hariBukaReports, draftHariBuka),
    'Sudah Diverifikasi'
  );
  assert.equal(
    getPosyanduCurrentStatus('pyd-28', hariBukaReports, draftHariBuka),
    'Perlu Revisi'
  );
});

test('database contains exact 245 Kader from PDF mapped to all 43 Posyandu', () => {
  const { kaders, posyandus } = INITIAL_SEED_STATE;
  assert.equal(kaders.length, 245);
  assert.equal(kaders.filter((k) => k.posyanduId === 'pyd-unknown').length, 0);
  assert.equal(new Set(kaders.map((k) => k.posyanduId)).size, 43);

  const posyanduTotalKaders = posyandus.reduce(
    (sum, p) => sum + p.jumlahKaderTerdaftar,
    0
  );
  assert.equal(posyanduTotalKaders, 245);

  const cap = computeKaderCapacitySummary(kaders);
  assert.equal(cap.totalKader, 245);
  assert.equal(cap.tingkatanCounts.UTAMA, 159);
  assert.equal(cap.tingkatanCounts.MADYA, 71);
  assert.equal(cap.tingkatanCounts.PURWA, 13);
  assert.equal(cap.tingkatanCounts['BELUM ADA STATUS'], 2);

  const byDesa = kaders.reduce<Record<string, number>>((acc, k) => {
    acc[k.desa] = (acc[k.desa] ?? 0) + 1;
    return acc;
  }, {});
  assert.equal(byDesa['N/A (Belum Terdata)'], 32);
  assert.equal(byDesa['BANDORASA KULON'], 41);
  assert.equal(byDesa['BANDORASA WETAN'], 27);
  assert.equal(byDesa['BOJONG'], 26);
  assert.equal(byDesa['CARACAS'], 30);
  assert.equal(byDesa['CILIMUS'], 35);
  assert.equal(byDesa['KALIAREN'], 25);
  assert.equal(byDesa['SAMPORA'], 29);
});

test('computeAdminSummary aggregates strata, active posyandu, and ILP coverage across 43 Posyandu', () => {
  const summary = computeAdminSummary(
    INITIAL_SEED_STATE.posyandus,
    INITIAL_SEED_STATE.hariBukaReports,
    INITIAL_SEED_STATE.kunjunganRumahReports
  );
  assert.equal(summary.totalPosyandu, 43);
  assert.equal(summary.totalKaderTerdaftar, 245);
  assert.equal(summary.posyanduAktifBulanIni, 7);
  assert.equal(summary.posyanduTerverifikasi, 4);
  assert.equal(summary.menungguVerifikasi, 2);
  assert.ok(summary.rataRataCakupanIlp > 0);
});

test('Microsite export formats CSV and TSV for all 43 Posyandu', () => {
  const rows = mapReportsToMicrositeRows(
    INITIAL_SEED_STATE.posyandus,
    INITIAL_SEED_STATE.hariBukaReports,
    INITIAL_SEED_STATE.kunjunganRumahReports
  );
  assert.equal(rows.length, 43);
  const csv = formatMicrositeCsv(rows);
  const tsv = formatMicrositeTsv(rows);
  assert.ok(csv.includes('PYD cempaka-BANDORASA KULON'));
  assert.ok(csv.includes('PYD Teratai 2-CILIMUS'));
  assert.equal(tsv.split('\n').length, 44);
});

test('all 43 seeded Posyandu start with zeroed sasaran for kader input', () => {
  const { posyandus, hariBukaReports } = INITIAL_SEED_STATE;
  for (const p of posyandus) {
    assert.equal(p.defaultSasaran.bayi_balita, 0);
    assert.equal(p.defaultSasaran.ibu_hamil, 0);
    assert.equal(p.defaultSasaran.remaja, 0);
    assert.equal(p.defaultSasaran.usia_produktif, 0);
    assert.equal(p.defaultSasaran.lansia, 0);
  }

  // Even if a historical report exists (melati 1 pyd-23), empty defaultSasaran starts at 0
  const melati1 = posyandus.find((p) => p.id === 'pyd-23');
  assert.ok(melati1);
  const initial = getInitialSasaranForPosyandu(melati1, hariBukaReports);
  assert.equal(initial.bayi_balita.sasaran, 0);
  assert.equal(initial.ibu_hamil.sasaran, 0);
  assert.equal(initial.remaja.sasaran, 0);
  assert.equal(initial.usia_produktif.sasaran, 0);
  assert.equal(initial.lansia.sasaran, 0);

  // Once kader fills defaultSasaran, it prefills automatically
  const filled = {
    ...melati1,
    defaultSasaran: {
      bayi_balita: 25,
      ibu_hamil: 5,
      remaja: 18,
      usia_produktif: 40,
      lansia: 20,
    },
  };
  const prefilled = getInitialSasaranForPosyandu(filled, []);
  assert.equal(prefilled.bayi_balita.sasaran, 25);
  assert.equal(prefilled.lansia.sasaran, 20);
});



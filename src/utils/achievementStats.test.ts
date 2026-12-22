import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_SEED_STATE } from '../data/seedData';
import {
  computeAchievementSummary,
  getQuarterFromMonth,
  getSemesterFromMonth,
} from './achievementStats';

test('Quarter and semester helpers map months accurately', () => {
  assert.equal(getQuarterFromMonth(1), 1);
  assert.equal(getQuarterFromMonth(3), 1);
  assert.equal(getQuarterFromMonth(4), 2);
  assert.equal(getQuarterFromMonth(8), 3);
  assert.equal(getQuarterFromMonth(12), 4);

  assert.equal(getSemesterFromMonth(1), 1);
  assert.equal(getSemesterFromMonth(6), 1);
  assert.equal(getSemesterFromMonth(7), 2);
  assert.equal(getSemesterFromMonth(12), 2);
});

test('computeAchievementSummary aggregates all activities per bulan, triwulan, semester, and tahun', () => {
  // December 2026 contains 7 Hari Buka, 2 Kunjungan Rumah, 1 PHS, 1 Jadwal, 1 PDG, 1 PLG, 1 SMD/MMD, 1 GERMAS = 15
  const dec = computeAchievementSummary(INITIAL_SEED_STATE, {
    mode: 'bulan',
    year: 2026,
    month: 12,
    quarter: 4,
    semester: 2,
  });
  assert.equal(dec.periodLabel, 'Desember 2026');
  assert.equal(dec.activities.find((a) => a.id === 'hari_buka')?.count, 7);
  assert.equal(dec.activities.find((a) => a.id === 'kunjungan_rumah')?.count, 2);
  assert.equal(dec.activities.find((a) => a.id === 'pendataan_phs')?.count, 1);
  assert.equal(dec.activities.find((a) => a.id === 'feat-penyuluhan-dalam-gedung')?.count, 1);
  assert.equal(dec.activities.find((a) => a.id === 'feat-penyuluhan-luar-gedung')?.count, 1);
  assert.equal(dec.activities.find((a) => a.id === 'feat-smd-mmd')?.count, 1);
  assert.equal(dec.activities.find((a) => a.id === 'feat-germas')?.count, 1);
  assert.equal(dec.totalKegiatan, 15);
  assert.equal(dec.trendBuckets.length, 12);

  // November 2026 contains 1 Hari Buka report (rep-pyd23-2026-11)
  const nov = computeAchievementSummary(INITIAL_SEED_STATE, {
    mode: 'bulan',
    year: 2026,
    month: 11,
    quarter: 4,
    semester: 2,
  });
  assert.equal(nov.activities.find((a) => a.id === 'hari_buka')?.count, 1);
  assert.equal(nov.totalKegiatan, 1);

  // TW 4 2026 (Oct-Dec) includes both Nov and Dec => 16 total activities
  const tw4 = computeAchievementSummary(INITIAL_SEED_STATE, {
    mode: 'triwulan',
    year: 2026,
    month: 12,
    quarter: 4,
    semester: 2,
  });
  assert.equal(tw4.periodLabel, 'TW 4 (Okt–Des) 2026');
  assert.equal(tw4.totalKegiatan, 16);
  assert.equal(tw4.trendBuckets.length, 4);

  // Semester 2 2026 => 16
  const sem2 = computeAchievementSummary(INITIAL_SEED_STATE, {
    mode: 'semester',
    year: 2026,
    month: 12,
    quarter: 4,
    semester: 2,
  });
  assert.equal(sem2.totalKegiatan, 16);
  assert.equal(sem2.trendBuckets.length, 2);

  // Semester 1 2026 => 0
  const sem1 = computeAchievementSummary(INITIAL_SEED_STATE, {
    mode: 'semester',
    year: 2026,
    month: 3,
    quarter: 1,
    semester: 1,
  });
  assert.equal(sem1.totalKegiatan, 0);

  // Full Year 2026 => 16
  const y2026 = computeAchievementSummary(INITIAL_SEED_STATE, {
    mode: 'tahun',
    year: 2026,
    month: 12,
    quarter: 4,
    semester: 2,
  });
  assert.equal(y2026.periodLabel, 'Tahun 2026');
  assert.equal(y2026.totalKegiatan, 16);
});

test('computeAchievementSummary updates automatically when new activity records are added', () => {
  const modified = {
    ...INITIAL_SEED_STATE,
    customFeatures: INITIAL_SEED_STATE.customFeatures.map((f) =>
      f.id === 'feat-germas'
        ? {
            ...f,
            records: [
              ...f.records,
              {
                id: 'rec-germas-new',
                values: {
                  tanggal: '2026-08-17',
                  nama_kegiatan: 'Jalan Sehat Kemerdekaan',
                  jumlah_peserta: 200,
                },
                createdAt: '2026-08-17T08:00:00.000Z',
                updatedAt: '2026-08-17T08:00:00.000Z',
              },
            ],
          }
        : f
    ),
  };

  const tw3 = computeAchievementSummary(modified, {
    mode: 'triwulan',
    year: 2026,
    month: 8,
    quarter: 3,
    semester: 2,
  });
  assert.equal(tw3.activities.find((a) => a.id === 'feat-germas')?.count, 1);
  assert.equal(tw3.totalPesertaPromkes, 200);
  assert.equal(tw3.totalKegiatan, 1);
});

test('computeAchievementSummary provides per-activity trendBuckets and matched documentation photos', () => {
  const dec = computeAchievementSummary(INITIAL_SEED_STATE, {
    mode: 'bulan',
    year: 2026,
    month: 12,
    quarter: 4,
    semester: 2,
  });

  // Every activity has its own 12-month trend buckets
  for (const act of dec.activities) {
    assert.equal(act.trendBuckets.length, 12, `Expected 12 buckets for ${act.id}`);
  }

  const hariBuka = dec.activities.find((a) => a.id === 'hari_buka')!;
  assert.equal(hariBuka.trendBuckets.find((b) => b.monthIndex === 11)?.totalCount, 1);
  assert.equal(hariBuka.trendBuckets.find((b) => b.monthIndex === 12)?.totalCount, 7);

  const germas = dec.activities.find((a) => a.id === 'feat-germas')!;
  assert.equal(germas.trendBuckets.find((b) => b.monthIndex === 11)?.totalCount, 0);
  assert.equal(germas.trendBuckets.find((b) => b.monthIndex === 12)?.totalCount, 1);

  // All 8 seeded activities have at least 1 documentation photo in Dec 2026
  assert.ok(dec.totalDokumentasiFoto >= 8, `Expected >= 8 photos, got ${dec.totalDokumentasiFoto}`);
  assert.ok(dec.activities.find((a) => a.id === 'pendataan_phs')!.photos.length >= 1);
  assert.ok(dec.activities.find((a) => a.id === 'feat-penyuluhan-dalam-gedung')!.photos.length >= 1);
  assert.ok(dec.activities.find((a) => a.id === 'feat-penyuluhan-luar-gedung')!.photos.length >= 1);
  assert.ok(dec.activities.find((a) => a.id === 'feat-smd-mmd')!.photos.length >= 1);
  assert.ok(germas.photos.length >= 1);

  // Triwulan & Semester bucket counts per activity
  const tw4 = computeAchievementSummary(INITIAL_SEED_STATE, {
    mode: 'triwulan',
    year: 2026,
    month: 12,
    quarter: 4,
    semester: 2,
  });
  assert.equal(tw4.activities.find((a) => a.id === 'hari_buka')?.trendBuckets.length, 4);
  assert.equal(
    tw4.activities.find((a) => a.id === 'hari_buka')?.trendBuckets.find((b) => b.quarter === 4)
      ?.totalCount,
    8
  );

  // Adding a photo to a custom feature record surfaces immediately under that activity
  const withNewPhoto = {
    ...INITIAL_SEED_STATE,
    customFeatures: INITIAL_SEED_STATE.customFeatures.map((f) =>
      f.id === 'feat-penyuluhan-luar-gedung'
        ? {
            ...f,
            records: [
              ...f.records,
              {
                id: 'rec-plg-photo-test',
                values: {
                  tanggal: '2026-12-22',
                  topik: 'Edukasi PHBS Pasar Cilimus',
                  jumlah_peserta: 50,
                },
                fotoDataUrl: 'data:image/png;base64,iVBORw0KGgo=',
                fotoLabel: 'pasar_cilimus.png',
                createdAt: '2026-12-22T09:00:00.000Z',
                updatedAt: '2026-12-22T09:00:00.000Z',
              },
            ],
          }
        : f
    ),
  };
  const updated = computeAchievementSummary(withNewPhoto, {
    mode: 'bulan',
    year: 2026,
    month: 12,
    quarter: 4,
    semester: 2,
  });
  const plg = updated.activities.find((a) => a.id === 'feat-penyuluhan-luar-gedung')!;
  assert.ok(plg.photos.some((p) => p.title === 'Edukasi PHBS Pasar Cilimus'));
  assert.equal(updated.totalDokumentasiFoto, dec.totalDokumentasiFoto + 1);
});

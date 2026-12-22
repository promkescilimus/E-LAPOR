import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_SEED_STATE } from '../data/seedData';
import type { PhsFamilyRecord } from '../types/posyandu';
import {
  computePhsFamilySummary,
  computePhsPuskesmasSummary,
  createEmptyPhsAnswers,
  deletePhsRecordWithAudit,
  evaluateArtPhsStatus,
  formatPhsCsv,
  isIndicatorRequiredForArt,
  normalizePhsArtMember,
  upsertPhsRecordWithAudit,
} from './phsLogic';

test('PHS age-gating applies exact rules per indicator and risk factor', () => {
  // Age 3 without risk factor -> no indicators required
  assert.equal(isIndicatorRequiredForArt('buahSayur', 3, false), false);
  assert.equal(isIndicatorRequiredForArt('aktivitasFisik', 3, false), false);
  assert.equal(isIndicatorRequiredForArt('cekGulaDarah', 3, false), false);

  // Age 3 WITH risk factor -> only cekGulaDarah required
  assert.equal(isIndicatorRequiredForArt('cekGulaDarah', 3, true), true);
  assert.equal(isIndicatorRequiredForArt('cekTekananDarah', 3, true), false);

  // Age 7 -> only buahSayur (>=5)
  assert.equal(isIndicatorRequiredForArt('buahSayur', 7, false), true);
  assert.equal(isIndicatorRequiredForArt('aktivitasFisik', 7, false), false);
  assert.equal(isIndicatorRequiredForArt('cuciTangan', 7, false), false);
  assert.equal(isIndicatorRequiredForArt('tidakMerokok', 7, false), false);

  // Age 12 -> buahSayur + aktivitasFisik + cuciTangan + tidakMerokok (4 indicators)
  assert.equal(isIndicatorRequiredForArt('buahSayur', 12, false), true);
  assert.equal(isIndicatorRequiredForArt('aktivitasFisik', 12, false), true);
  assert.equal(isIndicatorRequiredForArt('cuciTangan', 12, false), true);
  assert.equal(isIndicatorRequiredForArt('tidakMerokok', 12, false), true);
  assert.equal(isIndicatorRequiredForArt('cekTekananDarah', 12, false), false);
  assert.equal(isIndicatorRequiredForArt('cekGulaDarah', 12, false), false);

  // Age 15 -> all 6 indicators required
  assert.equal(isIndicatorRequiredForArt('cekTekananDarah', 15, false), true);
  assert.equal(isIndicatorRequiredForArt('cekGulaDarah', 15, false), true);
});

test('evaluateArtPhsStatus classifies Ber-PHS, Belum Ber-PHS, Belum Lengkap, and <5 th', () => {
  const toddler = evaluateArtPhsStatus({
    umurTahun: 4,
    punyaFaktorRisiko: false,
    answers: createEmptyPhsAnswers(),
  });
  assert.equal(toddler.status, 'Di Bawah Batas Usia (<5 th)');
  assert.equal(toddler.requiredKeys.length, 0);

  const childIncomplete = evaluateArtPhsStatus({
    umurTahun: 8,
    punyaFaktorRisiko: false,
    answers: createEmptyPhsAnswers(),
  });
  assert.equal(childIncomplete.status, 'Belum Lengkap');
  assert.equal(childIncomplete.requiredKeys.length, 1);

  const childBerPhs = evaluateArtPhsStatus({
    umurTahun: 8,
    punyaFaktorRisiko: false,
    answers: { ...createEmptyPhsAnswers(), buahSayur: 1 },
  });
  assert.equal(childBerPhs.status, 'Ber-PHS');

  const teenNotPhs = evaluateArtPhsStatus({
    umurTahun: 13,
    punyaFaktorRisiko: false,
    answers: {
      ...createEmptyPhsAnswers(),
      aktivitasFisik: 1,
      cuciTangan: 1,
      buahSayur: 1,
      tidakMerokok: 0,
    },
  });
  assert.equal(teenNotPhs.status, 'Belum Ber-PHS');

  const adultBerPhs = evaluateArtPhsStatus({
    umurTahun: 35,
    punyaFaktorRisiko: false,
    answers: {
      aktivitasFisik: 1,
      cuciTangan: 1,
      buahSayur: 1,
      tidakMerokok: 1,
      cekTekananDarah: 1,
      cekGulaDarah: 1,
    },
  });
  assert.equal(adultBerPhs.status, 'Ber-PHS');

  const riskChildGulaNo = normalizePhsArtMember({
    id: 'risk-1',
    nama: 'Budi',
    umurTahun: 12,
    jenisKelamin: 'L',
    punyaFaktorRisiko: true,
    answers: {
      aktivitasFisik: 1,
      cuciTangan: 1,
      buahSayur: 1,
      tidakMerokok: 1,
      cekTekananDarah: 1, // ignored because <15
      cekGulaDarah: 0, // required because punyaFaktorRisiko
    },
    statusIndividu: 'Belum Lengkap',
  });
  assert.equal(riskChildGulaNo.answers.cekTekananDarah, null);
  assert.equal(riskChildGulaNo.statusIndividu, 'Belum Ber-PHS');
});

test('CRUD PHS family records writes audit logs, aggregates metrics, and exports CSV', () => {
  const newRec: PhsFamilyRecord = {
    id: 'phs-test-1',
    posyanduId: 'pyd-23',
    bulanKey: '2026-12',
    tanggalPendataan: '2026-12-20',
    rt: '02',
    rw: '01',
    namaPosyandu: 'melati 1',
    desa: 'CILIMUS',
    kecamatan: 'Cilimus',
    puskesmas: 'UPTD Puskesmas Cilimus',
    nomorUrutKk: '2',
    namaKepalaKeluarga: 'Bapak Dedi Kurniawan',
    anggotaRumahTangga: [
      {
        id: 'art-t1',
        nama: 'Dedi Kurniawan',
        umurTahun: 40,
        jenisKelamin: 'L',
        punyaFaktorRisiko: false,
        answers: {
          aktivitasFisik: 1,
          cuciTangan: 1,
          buahSayur: 1,
          tidakMerokok: 1,
          cekTekananDarah: 1,
          cekGulaDarah: 1,
        },
        statusIndividu: 'Belum Lengkap',
      },
      {
        id: 'art-t2',
        nama: 'Siti Aisyah',
        umurTahun: 6,
        jenisKelamin: 'P',
        punyaFaktorRisiko: false,
        answers: {
          ...createEmptyPhsAnswers(),
          buahSayur: 0,
        },
        statusIndividu: 'Belum Lengkap',
      },
    ],
    createdAt: '',
    updatedAt: '',
  };

  const added = upsertPhsRecordWithAudit(
    INITIAL_SEED_STATE,
    newRec,
    'create',
    'kader'
  );
  assert.equal(added.ok, true);
  if (!added.ok) return;

  const famSum = computePhsFamilySummary(added.record);
  assert.equal(famSum.totalArt, 2);
  assert.equal(famSum.wajibDinilaiCount, 2);
  assert.equal(famSum.berPhsCount, 1);
  assert.equal(famSum.belumBerPhsCount, 1);
  assert.equal(famSum.persenBerPhs, 50);

  const agg = computePhsPuskesmasSummary(added.state.phsRecords);
  assert.equal(agg.totalKk, INITIAL_SEED_STATE.phsRecords.length + 1);

  const csv = formatPhsCsv([added.record]);
  assert.match(csv, /Dedi Kurniawan/);
  assert.match(csv, /Ber-PHS/);
  assert.match(csv, /T\/W/);

  const deleted = deletePhsRecordWithAudit(added.state, added.record.id, 'admin');
  assert.equal(deleted.ok, true);
  if (!deleted.ok) return;
  assert.equal(deleted.state.phsRecords.length, INITIAL_SEED_STATE.phsRecords.length);
  assert.equal(deleted.state.auditLogs[0].entity, 'Pendataan PHS');
  assert.equal(deleted.state.auditLogs[0].action, 'HAPUS');
});

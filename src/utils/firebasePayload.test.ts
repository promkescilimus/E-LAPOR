import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_SEED_STATE } from '../data/seedData';
import {
  MAX_PHOTO_DATA_URL_LEN,
  buildAppSettingsPayload,
  buildHariBukaReportPayload,
  buildKaderDraftDocId,
  buildKaderDraftPayload,
  buildKaderPayload,
  buildPosyanduPayload,
  buildPublicLoginConfigPayload,
  sanitizeDocId,
} from './firebasePayload';

test('sanitizeDocId strips invalid Firestore ID characters and limits length', () => {
  assert.equal(sanitizeDocId('pyd 23 / melati!'), 'pyd-23-melati');
  assert.equal(sanitizeDocId('a'.repeat(200)).length, 128);
  assert.ok(sanitizeDocId('   ', 'fallback').startsWith('fallback-'));
});

test('buildPosyanduPayload matches blueprint keys without undefined values', () => {
  const p = INITIAL_SEED_STATE.posyandus[0];
  const payload = buildPosyanduPayload(p);
  assert.equal(payload.id, p.id);
  assert.equal(payload.statusKriteria, 'MEMENUHI');
  assert.ok(Object.values(payload).every((v) => v !== undefined));
});

test('buildKaderPayload preserves nullable usia and valid enum values', () => {
  const k = INITIAL_SEED_STATE.kaders[0];
  const payload = buildKaderPayload({ ...k, usia: null });
  assert.equal(payload.usia, null);
  assert.equal(payload.posyanduId, k.posyanduId);
});

test('buildHariBukaReportPayload strips oversized photo dataUrl safely', () => {
  const rep = INITIAL_SEED_STATE.hariBukaReports[0];
  const oversized = buildHariBukaReportPayload({
    ...rep,
    fotoDataUrl: 'data:image/jpeg;base64,' + 'A'.repeat(MAX_PHOTO_DATA_URL_LEN + 10),
  });
  assert.equal('fotoDataUrl' in oversized, false);
});

test('buildAppSettingsPayload and buildPublicLoginConfigPayload sanitize lengths cleanly', () => {
  const settings = buildAppSettingsPayload(INITIAL_SEED_STATE);
  assert.equal(settings.puskesmasSettings.noRegistrasi, '1030779');
  assert.ok(settings.builtinMenus.length >= 4);

  const pub = buildPublicLoginConfigPayload({
    ...INITIAL_SEED_STATE.loginPageConfig,
    namaAplikasi: 'X'.repeat(200),
  });
  assert.equal(pub.namaAplikasi.length, 120);
  assert.ok(Array.isArray(pub.pengumumanList));
});

test('buildKaderDraftPayload preserves nullable fields and submitter metadata', () => {
  const draftId = buildKaderDraftDocId('pyd-1', 'uid_kader_123456789');
  assert.ok(draftId.startsWith('draft-pyd-1-'));
  const payload = buildKaderDraftPayload(
    {
      posyanduId: 'pyd-1',
      step: 1,
      tanggalKegiatan: '2026-12-21',
      melayaniSemuaUsia: null,
      kaderHadir: 4,
      clusters: {
        bayi_balita: { sasaran: 0, hadir: 0, dirujuk: 0 },
        ibu_hamil: { sasaran: 0, hadir: 0, dirujuk: 0 },
        remaja: { sasaran: 0, hadir: 0, dirujuk: 0 },
        usia_produktif: { sasaran: 0, hadir: 0, dirujuk: 0 },
        lansia: { sasaran: 0, hadir: 0, dirujuk: 0 },
      },
      topikPenyuluhan: [],
      statusPmt: null,
      sumberDana: [],
      catatanKendala: '',
      submittedByUid: 'uid-kader-1',
      submittedByName: 'Kader Melati',
      savedAt: '2026-12-21T10:00:00.000Z',
    },
    draftId
  );
  assert.equal(payload.id, draftId);
  assert.equal(payload.melayaniSemuaUsia, null);
  assert.equal(payload.statusPmt, null);
  assert.equal(payload.submittedByUid, 'uid-kader-1');
  assert.ok(Object.values(payload).every((v) => v !== undefined));
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_SEED_STATE } from '../data/seedData';
import {
  DEFAULT_LOGIN_PAGE_CONFIG,
  cloneDefaultLoginPageConfig,
  deletePublicAnnouncementAdmin,
  mergeLoginPageConfig,
  resetLoginPageConfigAdmin,
  togglePublicAnnouncementAdmin,
  updateLoginPageConfigAdmin,
  upsertPublicAnnouncementAdmin,
} from './loginConfigLogic';

test('mergeLoginPageConfig fills missing fields safely from defaults', () => {
  const merged = mergeLoginPageConfig({
    namaAplikasi: 'Portal Posyandu Cilimus',
    defaultPeriodeGrafik: 'triwulan',
    hiddenActivityIds: ['hari_buka', 123 as unknown as string],
  });
  assert.equal(merged.namaAplikasi, 'Portal Posyandu Cilimus');
  assert.equal(merged.defaultPeriodeGrafik, 'triwulan');
  assert.deepEqual(merged.hiddenActivityIds, ['hari_buka']);
  assert.equal(merged.judulFormLogin, DEFAULT_LOGIN_PAGE_CONFIG.judulFormLogin);
  assert.ok(merged.pengumumanList.length >= 1);
});

test('mergeLoginPageConfig handles invalid periode mode gracefully', () => {
  const merged = mergeLoginPageConfig({
    defaultPeriodeGrafik: 'minggu' as unknown as 'bulan',
  });
  assert.equal(merged.defaultPeriodeGrafik, 'bulan');
});

test('updateLoginPageConfigAdmin validates required fields and logs audit', () => {
  const bad = updateLoginPageConfigAdmin(
    INITIAL_SEED_STATE,
    { ...cloneDefaultLoginPageConfig(), namaAplikasi: '   ' },
    'admin'
  );
  assert.equal(bad.ok, false);

  const ok = updateLoginPageConfigAdmin(
    INITIAL_SEED_STATE,
    {
      ...cloneDefaultLoginPageConfig(),
      namaAplikasi: 'Posyandu Digital Cilimus',
      tampilkanKpiPublik: false,
      hiddenActivityIds: ['feat-jadwal-posyandu', 'feat-jadwal-posyandu'],
    },
    'admin'
  );
  assert.equal(ok.ok, true);
  if (!ok.ok) return;
  assert.equal(ok.state.loginPageConfig.namaAplikasi, 'Posyandu Digital Cilimus');
  assert.equal(ok.state.loginPageConfig.tampilkanKpiPublik, false);
  assert.deepEqual(ok.state.loginPageConfig.hiddenActivityIds, [
    'feat-jadwal-posyandu',
  ]);
  assert.equal(ok.state.auditLogs[0].entity, 'Tampilan Awal');
  assert.equal(ok.state.auditLogs[0].action, 'PENGATURAN');
});

test('resetLoginPageConfigAdmin restores default values and writes audit log', () => {
  const changed = updateLoginPageConfigAdmin(
    INITIAL_SEED_STATE,
    { ...cloneDefaultLoginPageConfig(), namaAplikasi: 'Custom App' },
    'admin'
  );
  assert.equal(changed.ok, true);
  if (!changed.ok) return;

  const restored = resetLoginPageConfigAdmin(changed.state, 'admin');
  assert.equal(
    restored.loginPageConfig.namaAplikasi,
    DEFAULT_LOGIN_PAGE_CONFIG.namaAplikasi
  );
  assert.equal(restored.auditLogs[0].entity, 'Tampilan Awal');
});

test('announcement CRUD: create, edit, toggle, delete with audit trail', () => {
  const invalid = upsertPublicAnnouncementAdmin(
    INITIAL_SEED_STATE,
    { judul: '', isi: 'Konten', tanggal: '2026-12-20', aktif: true },
    'create',
    'admin'
  );
  assert.equal(invalid.ok, false);

  const created = upsertPublicAnnouncementAdmin(
    INITIAL_SEED_STATE,
    {
      id: 'info-test-1',
      judul: 'Jadwal GERMAS Kecamatan',
      isi: 'Senam bersama setiap Jumat pukul 07.00 WIB.',
      tanggal: '2026-12-20',
      aktif: true,
    },
    'create',
    'admin'
  );
  assert.equal(created.ok, true);
  if (!created.ok) return;
  assert.equal(created.state.loginPageConfig.pengumumanList[0].id, 'info-test-1');
  assert.equal(created.state.auditLogs[0].action, 'TAMBAH');

  const edited = upsertPublicAnnouncementAdmin(
    created.state,
    {
      id: 'info-test-1',
      judul: 'Jadwal GERMAS Cilimus',
      isi: 'Senam bersama di Lapangan Kecamatan.',
      tanggal: '2026-12-22',
      aktif: true,
    },
    'edit',
    'admin'
  );
  assert.equal(edited.ok, true);
  if (!edited.ok) return;
  assert.equal(
    edited.state.loginPageConfig.pengumumanList[0].judul,
    'Jadwal GERMAS Cilimus'
  );
  assert.equal(edited.state.auditLogs[0].action, 'UBAH');

  const toggled = togglePublicAnnouncementAdmin(edited.state, 'info-test-1', 'admin');
  assert.equal(toggled.ok, true);
  if (!toggled.ok) return;
  assert.equal(toggled.state.loginPageConfig.pengumumanList[0].aktif, false);

  const deleted = deletePublicAnnouncementAdmin(toggled.state, 'info-test-1', 'admin');
  assert.equal(deleted.ok, true);
  if (!deleted.ok) return;
  assert.equal(
    deleted.state.loginPageConfig.pengumumanList.some((x) => x.id === 'info-test-1'),
    false
  );
  assert.equal(deleted.state.auditLogs[0].action, 'HAPUS');
});

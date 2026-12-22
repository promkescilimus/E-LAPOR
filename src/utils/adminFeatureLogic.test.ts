import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_SEED_STATE } from '../data/seedData';
import {
  addAccountAdmin,
  addCustomFeatureAdmin,
  addMasterOptionAdmin,
  deleteAccountAdmin,
  deleteCustomFeatureAdmin,
  deleteCustomFeatureRecordAdmin,
  deleteMasterOptionAdmin,
  reorderBuiltinMenuAdmin,
  updateAccountAdmin,
  updateBuiltinMenuAdmin,
  updateCustomFeatureAdmin,
  updateMasterOptionAdmin,
  upsertCustomFeatureRecordAdmin,
} from './adminFeatureLogic';
import { authenticateUser } from './authLogic';

test('Admin can CRUD master options with duplicate and minimum-one guards', () => {
  const added = addMasterOptionAdmin(
    INITIAL_SEED_STATE,
    'topikPenyuluhan',
    'Kesehatan Mental Remaja'
  );
  assert.equal(added.ok, true);
  if (!added.ok) return;
  assert.ok(added.state.masterOptions.topikPenyuluhan.includes('Kesehatan Mental Remaja'));
  assert.equal(added.state.auditLogs[0].entity, 'Master Opsi');

  const dup = addMasterOptionAdmin(added.state, 'topikPenyuluhan', 'kesehatan mental remaja');
  assert.equal(dup.ok, false);

  const edited = updateMasterOptionAdmin(
    added.state,
    'topikPenyuluhan',
    'Kesehatan Mental Remaja',
    'Kesehatan Jiwa & Remaja'
  );
  assert.equal(edited.ok, true);
  if (!edited.ok) return;
  assert.ok(edited.state.masterOptions.topikPenyuluhan.includes('Kesehatan Jiwa & Remaja'));

  const deleted = deleteMasterOptionAdmin(
    edited.state,
    'topikPenyuluhan',
    'Kesehatan Jiwa & Remaja'
  );
  assert.equal(deleted.ok, true);
  if (!deleted.ok) return;
  assert.equal(
    deleted.state.masterOptions.topikPenyuluhan.includes('Kesehatan Jiwa & Remaja'),
    false
  );
});

test('Admin can rename, reorder, and toggle built-in menus while protecting audit panel', () => {
  const hideAudit = updateBuiltinMenuAdmin(INITIAL_SEED_STATE, 'audit', {
    visible: false,
  });
  assert.equal(hideAudit.ok, false);

  const rename = updateBuiltinMenuAdmin(INITIAL_SEED_STATE, 'microsite', {
    label: 'Ekspor Promkes',
    visible: false,
  });
  assert.equal(rename.ok, true);
  if (!rename.ok) return;
  const micro = rename.state.builtinMenus.find((m) => m.key === 'microsite');
  assert.equal(micro?.label, 'Ekspor Promkes');
  assert.equal(micro?.visible, false);

  const reordered = reorderBuiltinMenuAdmin(rename.state, 'verifikasi', 'up');
  const sorted = [...reordered.builtinMenus].sort((a, b) => a.order - b.order);
  assert.equal(sorted[0].key, 'verifikasi');
});

test('Admin can create, edit, delete custom features and CRUD records inside them', () => {
  const created = addCustomFeatureAdmin(INITIAL_SEED_STATE, {
    namaMenu: 'Stok Alat & PMT',
    deskripsi: 'Inventaris timbangan dan bahan PMT.',
    targetRole: 'semua',
    aktif: true,
    fields: [
      { id: '', label: 'Nama Barang', type: 'text', required: true },
      { id: '', label: 'Jumlah Stok', type: 'number', required: true },
      {
        id: '',
        label: 'Kondisi',
        type: 'select',
        required: true,
        options: ['Baik', 'Perlu Perbaikan'],
      },
      { id: '', label: 'Siap Pakai', type: 'checkbox', required: false },
    ],
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  assert.equal(created.feature.fields[0].id, 'nama_barang');
  assert.equal(created.state.auditLogs[0].entity, 'Menu & Fitur');

  // Missing required field fails
  const invalidRec = upsertCustomFeatureRecordAdmin(
    created.state,
    created.feature.id,
    { values: { nama_barang: '', jumlah_stok: 2, kondisi: 'Baik' } },
    'create'
  );
  assert.equal(invalidRec.ok, false);

  // Create valid record
  const recRes = upsertCustomFeatureRecordAdmin(
    created.state,
    created.feature.id,
    {
      posyanduId: 'pyd-23',
      values: {
        nama_barang: 'Timbangan Dacin',
        jumlah_stok: 3,
        kondisi: 'Baik',
        siap_pakai: true,
      },
    },
    'create'
  );
  assert.equal(recRes.ok, true);
  if (!recRes.ok) return;

  // Edit record
  const editRec = upsertCustomFeatureRecordAdmin(
    recRes.state,
    created.feature.id,
    {
      id: recRes.record.id,
      posyanduId: 'pyd-23',
      values: {
        nama_barang: 'Timbangan Digital',
        jumlah_stok: 5,
        kondisi: 'Baik',
        siap_pakai: true,
      },
    },
    'edit'
  );
  assert.equal(editRec.ok, true);
  if (!editRec.ok) return;
  const featAfterEdit = editRec.state.customFeatures.find(
    (f) => f.id === created.feature.id
  );
  assert.equal(featAfterEdit?.records[0].values.nama_barang, 'Timbangan Digital');
  assert.equal(featAfterEdit?.records[0].values.jumlah_stok, 5);

  // Update feature structure
  const editFeat = updateCustomFeatureAdmin(editRec.state, created.feature.id, {
    namaMenu: 'Inventaris Posyandu',
    deskripsi: 'Alat kesehatan dan PMT.',
    targetRole: 'admin',
    aktif: true,
    fields: created.feature.fields,
  });
  assert.equal(editFeat.ok, true);
  if (!editFeat.ok) return;

  // Delete record then feature
  const delRec = deleteCustomFeatureRecordAdmin(
    editFeat.state,
    created.feature.id,
    recRes.record.id
  );
  assert.equal(delRec.ok, true);
  if (!delRec.ok) return;
  const delFeat = deleteCustomFeatureAdmin(delRec.state, created.feature.id);
  assert.equal(delFeat.ok, true);
  if (!delFeat.ok) return;
  assert.equal(
    delFeat.state.customFeatures.some((f) => f.id === created.feature.id),
    false
  );
});

test('Admin can CRUD user accounts and authenticate with newly created account', async () => {
  const addRes = await addAccountAdmin(INITIAL_SEED_STATE, {
    username: 'kader2',
    displayName: 'Kader Melati 2',
    accountType: 'kader',
    password: 'password123',
    aktif: true,
  });
  assert.equal(addRes.ok, true);
  if (!addRes.ok) return;

  const loginOk = await authenticateUser('kader2', 'password123', addRes.state.accounts);
  assert.equal(loginOk.ok, true);

  // Cannot disable or delete the only admin account
  const disableAdmin = await updateAccountAdmin(addRes.state, 'acc-admin', {
    username: 'admin',
    displayName: 'Admin Promkes',
    accountType: 'admin',
    password: '',
    aktif: false,
  });
  assert.equal(disableAdmin.ok, false);

  const deleteSelf = deleteAccountAdmin(addRes.state, 'acc-admin', 'admin');
  assert.equal(deleteSelf.ok, false);

  // Disable kader2 and confirm login fails
  const disableKader2 = await updateAccountAdmin(addRes.state, addRes.account.id, {
    username: 'kader2',
    displayName: 'Kader Melati 2',
    accountType: 'kader',
    password: '',
    aktif: false,
  });
  assert.equal(disableKader2.ok, true);
  if (!disableKader2.ok) return;

  const loginBlocked = await authenticateUser(
    'kader2',
    'password123',
    disableKader2.state.accounts
  );
  assert.equal(loginBlocked.ok, false);

  const delRes = deleteAccountAdmin(disableKader2.state, addRes.account.id, 'admin');
  assert.equal(delRes.ok, true);
});

test('Seeded Promkes menus enforce Admin-only access except Penyuluhan Luar Gedung for Kader', () => {
  const byId = new Map(INITIAL_SEED_STATE.customFeatures.map((f) => [f.id, f]));

  const pdg = byId.get('feat-penyuluhan-dalam-gedung');
  const plg = byId.get('feat-penyuluhan-luar-gedung');
  const smd = byId.get('feat-smd-mmd');
  const germas = byId.get('feat-germas');

  assert.ok(pdg && plg && smd && germas);
  assert.equal(pdg.namaMenu, 'Penyuluhan Dalam Gedung');
  assert.equal(pdg.targetRole, 'admin');
  assert.equal(pdg.aktif, true);
  assert.ok(pdg.records.length >= 1);

  assert.equal(plg.namaMenu, 'Penyuluhan Luar Gedung');
  assert.equal(plg.targetRole, 'semua');
  assert.equal(plg.aktif, true);
  assert.ok(plg.records.length >= 1);

  assert.equal(smd.namaMenu, 'SMD dan MMD');
  assert.equal(smd.targetRole, 'admin');
  assert.equal(smd.aktif, true);
  assert.ok(smd.records.length >= 1);

  assert.equal(germas.namaMenu, 'GERMAS');
  assert.equal(germas.targetRole, 'admin');
  assert.equal(germas.aktif, true);
  assert.ok(germas.records.length >= 1);

  // Check Kader visibility filter matches UI
  const kaderVisibleNames = INITIAL_SEED_STATE.customFeatures
    .filter((f) => f.aktif && (f.targetRole === 'kader' || f.targetRole === 'semua'))
    .map((f) => f.namaMenu);
  assert.ok(kaderVisibleNames.includes('Penyuluhan Luar Gedung'));
  assert.equal(kaderVisibleNames.includes('Penyuluhan Dalam Gedung'), false);
  assert.equal(kaderVisibleNames.includes('SMD dan MMD'), false);
  assert.equal(kaderVisibleNames.includes('GERMAS'), false);

  // Confirm CRUD works on Penyuluhan Luar Gedung
  const addPlg = upsertCustomFeatureRecordAdmin(
    INITIAL_SEED_STATE,
    plg.id,
    {
      posyanduId: 'pyd-23',
      values: {
        tanggal: '2026-12-20',
        lokasi: 'SDN 1 Cilimus',
        kategori_lokasi: 'Sekolah / Madrasah',
        topik: 'Cuci Tangan Pakai Sabun',
        sasaran: 'Siswa / Remaja',
        jumlah_peserta: 40,
        metode_media: 'Demonstrasi / Praktek',
        pelaksana: 'Tati Nurbaeti',
        catatan: 'Praktek langsung 6 langkah cuci tangan.',
      },
    },
    'create',
    'kader'
  );
  assert.equal(addPlg.ok, true);
  if (!addPlg.ok) return;
  assert.equal(addPlg.state.auditLogs[0].entity, 'Data Fitur');
  assert.equal(addPlg.state.auditLogs[0].actor, 'kader');
});

test('Penyuluhan Dalam Gedung uses Klaster 2 and Klaster 3 locations inside Puskesmas building', async () => {
  const {
    PDG_FEATURE_ID,
    PDG_LOCATION_LABEL,
    mapLegacyPdgLocation,
    normalizePenyuluhanDalamGedungFeature,
  } = await import('./adminFeatureLogic');

  const pdg = INITIAL_SEED_STATE.customFeatures.find(
    (f) => f.id === PDG_FEATURE_ID
  );
  assert.ok(pdg);
  assert.match(pdg.deskripsi, /dalam gedung Puskesmas/i);
  assert.match(pdg.deskripsi, /Klaster 2/i);
  assert.match(pdg.deskripsi, /Klaster 3/i);

  const lokasiField = pdg.fields.find((f) => f.id === 'unit_lokasi');
  assert.ok(lokasiField);
  assert.equal(lokasiField.label, PDG_LOCATION_LABEL);
  assert.deepEqual(lokasiField.options, ['Klaster 2', 'Klaster 3']);
  assert.equal(pdg.records[0]?.values.unit_lokasi, 'Klaster 2');

  // Legacy migration helper check
  assert.equal(mapLegacyPdgLocation('Poli Umum / Lansia'), 'Klaster 3');
  assert.equal(mapLegacyPdgLocation('Poli KIA / KB'), 'Klaster 2');
  assert.equal(mapLegacyPdgLocation('Ruang Tunggu Rawat Jalan'), 'Klaster 2');
  assert.equal(mapLegacyPdgLocation('Klaster 3'), 'Klaster 3');

  const legacyFeature = {
    ...pdg,
    deskripsi: 'Old desc',
    fields: pdg.fields.map((f) =>
      f.id === 'unit_lokasi'
        ? {
            ...f,
            label: 'Unit / Ruang Layanan',
            options: ['Ruang Tunggu Rawat Jalan', 'Poli Umum / Lansia'],
          }
        : f
    ),
    records: [
      {
        ...pdg.records[0],
        id: 'old-1',
        values: { ...pdg.records[0].values, unit_lokasi: 'Poli Umum / Lansia' },
      },
      {
        ...pdg.records[0],
        id: 'old-2',
        values: { ...pdg.records[0].values, unit_lokasi: 'Ruang Tunggu Rawat Jalan' },
      },
    ],
  };

  const migrated = normalizePenyuluhanDalamGedungFeature(legacyFeature);
  assert.deepEqual(
    migrated.fields.find((f) => f.id === 'unit_lokasi')?.options,
    ['Klaster 2', 'Klaster 3']
  );
  assert.equal(migrated.records[0].values.unit_lokasi, 'Klaster 3');
  assert.equal(migrated.records[1].values.unit_lokasi, 'Klaster 2');
});



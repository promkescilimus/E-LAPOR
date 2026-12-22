import type {
  AppState,
  AuditLogEntry,
  PhsAnswer,
  PhsArtMember,
  PhsFamilyRecord,
  PhsIndicatorKey,
  PhsIndividualStatus,
} from '../types/posyandu';

export interface PhsIndicatorMeta {
  key: PhsIndicatorKey;
  label: string;
  shortLabel: string;
  minAge: number;
  allowRiskFactor?: boolean;
  syaratLabel: string;
  definisiOperasional: string;
}

export const PHS_INDICATORS: PhsIndicatorMeta[] = [
  {
    key: 'aktivitasFisik',
    label: 'Aktivitas Fisik',
    shortLabel: 'Aktivitas Fisik',
    minAge: 10,
    syaratLabel: 'Usia ≥ 10 tahun',
    definisiOperasional: 'Minimal 30 menit per hari.',
  },
  {
    key: 'cuciTangan',
    label: 'Cuci Tangan dengan Benar',
    shortLabel: 'Cuci Tangan',
    minAge: 10,
    syaratLabel: 'Usia ≥ 10 tahun',
    definisiOperasional: 'Memakai sabun dan air mengalir.',
  },
  {
    key: 'buahSayur',
    label: 'Konsumsi Buah dan/atau Sayur',
    shortLabel: 'Buah & Sayur',
    minAge: 5,
    syaratLabel: 'Usia ≥ 5 tahun',
    definisiOperasional: 'Setiap hari dalam seminggu terakhir.',
  },
  {
    key: 'tidakMerokok',
    label: 'Tidak Merokok',
    shortLabel: 'Tidak Merokok',
    minAge: 10,
    syaratLabel: 'Usia ≥ 10 tahun',
    definisiOperasional: 'Tidak merokok setiap hari maupun kadang-kadang.',
  },
  {
    key: 'cekTekananDarah',
    label: 'Cek Tekanan Darah Rutin',
    shortLabel: 'Cek Tensi',
    minAge: 15,
    syaratLabel: 'Usia ≥ 15 tahun',
    definisiOperasional: 'Minimal 1 kali dalam setahun terakhir.',
  },
  {
    key: 'cekGulaDarah',
    label: 'Cek Gula Darah Berkala',
    shortLabel: 'Cek Gula Darah',
    minAge: 15,
    allowRiskFactor: true,
    syaratLabel: 'Usia ≥ 15 tahun atau memiliki faktor risiko',
    definisiOperasional: 'Minimal 1 kali dalam setahun terakhir.',
  },
];

export const EMPTY_PHS_ANSWERS: Record<PhsIndicatorKey, PhsAnswer> = {
  aktivitasFisik: null,
  cuciTangan: null,
  buahSayur: null,
  tidakMerokok: null,
  cekTekananDarah: null,
  cekGulaDarah: null,
};

export function createEmptyPhsAnswers(): Record<PhsIndicatorKey, PhsAnswer> {
  return { ...EMPTY_PHS_ANSWERS };
}

export function isIndicatorRequiredForArt(
  indicatorKey: PhsIndicatorKey,
  umurTahun: number,
  punyaFaktorRisiko: boolean
): boolean {
  const safeAge = Number.isFinite(umurTahun) ? Math.max(0, umurTahun) : 0;
  const meta = PHS_INDICATORS.find((item) => item.key === indicatorKey);
  if (!meta) return false;
  if (meta.allowRiskFactor && punyaFaktorRisiko) {
    return true;
  }
  return safeAge >= meta.minAge;
}

export interface PhsArtEvaluation {
  requiredKeys: PhsIndicatorKey[];
  answeredCount: number;
  yesCount: number;
  noCount: number;
  missingCount: number;
  status: PhsIndividualStatus;
}

export function evaluateArtPhsStatus(member: {
  umurTahun: number;
  punyaFaktorRisiko: boolean;
  answers: Record<PhsIndicatorKey, PhsAnswer>;
}): PhsArtEvaluation {
  const requiredKeys = PHS_INDICATORS.filter((ind) =>
    isIndicatorRequiredForArt(ind.key, member.umurTahun, member.punyaFaktorRisiko)
  ).map((ind) => ind.key);

  if (requiredKeys.length === 0) {
    return {
      requiredKeys,
      answeredCount: 0,
      yesCount: 0,
      noCount: 0,
      missingCount: 0,
      status: 'Di Bawah Batas Usia (<5 th)',
    };
  }

  let yesCount = 0;
  let noCount = 0;
  let missingCount = 0;

  for (const key of requiredKeys) {
    const val = member.answers[key];
    if (val === 1) {
      yesCount += 1;
    } else if (val === 0) {
      noCount += 1;
    } else {
      missingCount += 1;
    }
  }

  const answeredCount = yesCount + noCount;
  let status: PhsIndividualStatus;
  if (missingCount > 0) {
    status = 'Belum Lengkap';
  } else if (yesCount === requiredKeys.length) {
    status = 'Ber-PHS';
  } else {
    status = 'Belum Ber-PHS';
  }

  return {
    requiredKeys,
    answeredCount,
    yesCount,
    noCount,
    missingCount,
    status,
  };
}

export function normalizePhsArtMember(member: PhsArtMember): PhsArtMember {
  const safeAge = Math.max(0, Math.floor(Number(member.umurTahun) || 0));
  const normalizedAnswers = createEmptyPhsAnswers();

  for (const ind of PHS_INDICATORS) {
    const required = isIndicatorRequiredForArt(
      ind.key,
      safeAge,
      member.punyaFaktorRisiko
    );
    if (!required) {
      normalizedAnswers[ind.key] = null;
    } else {
      const raw = member.answers[ind.key];
      normalizedAnswers[ind.key] = raw === 1 ? 1 : raw === 0 ? 0 : null;
    }
  }

  const evalRes = evaluateArtPhsStatus({
    umurTahun: safeAge,
    punyaFaktorRisiko: member.punyaFaktorRisiko,
    answers: normalizedAnswers,
  });

  return {
    ...member,
    nama: member.nama.trim(),
    umurTahun: safeAge,
    answers: normalizedAnswers,
    statusIndividu: evalRes.status,
  };
}

export interface PhsFamilySummary {
  totalArt: number;
  wajibDinilaiCount: number;
  berPhsCount: number;
  belumBerPhsCount: number;
  belumLengkapCount: number;
  diBawahBatasCount: number;
  persenBerPhs: number;
}

export function computePhsFamilySummary(
  record: PhsFamilyRecord
): PhsFamilySummary {
  let wajibDinilaiCount = 0;
  let berPhsCount = 0;
  let belumBerPhsCount = 0;
  let belumLengkapCount = 0;
  let diBawahBatasCount = 0;

  for (const art of record.anggotaRumahTangga) {
    const ev = evaluateArtPhsStatus(art);
    if (ev.status === 'Di Bawah Batas Usia (<5 th)') {
      diBawahBatasCount += 1;
    } else {
      wajibDinilaiCount += 1;
      if (ev.status === 'Ber-PHS') berPhsCount += 1;
      else if (ev.status === 'Belum Ber-PHS') belumBerPhsCount += 1;
      else belumLengkapCount += 1;
    }
  }

  const persenBerPhs =
    wajibDinilaiCount > 0
      ? Math.round((berPhsCount / wajibDinilaiCount) * 100)
      : 0;

  return {
    totalArt: record.anggotaRumahTangga.length,
    wajibDinilaiCount,
    berPhsCount,
    belumBerPhsCount,
    belumLengkapCount,
    diBawahBatasCount,
    persenBerPhs,
  };
}

export interface PhsAggregateSummary {
  totalKk: number;
  totalArt: number;
  wajibDinilaiCount: number;
  berPhsCount: number;
  belumBerPhsCount: number;
  belumLengkapCount: number;
  persenBerPhs: number;
  indicatorStats: Record<
    PhsIndicatorKey,
    { wajib: number; ya: number; tidak: number; persenYa: number }
  >;
}

export function computePhsPuskesmasSummary(
  records: PhsFamilyRecord[]
): PhsAggregateSummary {
  const indicatorStats = PHS_INDICATORS.reduce(
    (acc, ind) => {
      acc[ind.key] = { wajib: 0, ya: 0, tidak: 0, persenYa: 0 };
      return acc;
    },
    {} as Record<
      PhsIndicatorKey,
      { wajib: number; ya: number; tidak: number; persenYa: number }
    >
  );

  let totalArt = 0;
  let wajibDinilaiCount = 0;
  let berPhsCount = 0;
  let belumBerPhsCount = 0;
  let belumLengkapCount = 0;

  for (const rec of records) {
    for (const art of rec.anggotaRumahTangga) {
      totalArt += 1;
      const ev = evaluateArtPhsStatus(art);
      if (ev.status !== 'Di Bawah Batas Usia (<5 th)') {
        wajibDinilaiCount += 1;
        if (ev.status === 'Ber-PHS') berPhsCount += 1;
        else if (ev.status === 'Belum Ber-PHS') belumBerPhsCount += 1;
        else belumLengkapCount += 1;
      }

      for (const key of ev.requiredKeys) {
        indicatorStats[key].wajib += 1;
        if (art.answers[key] === 1) indicatorStats[key].ya += 1;
        else if (art.answers[key] === 0) indicatorStats[key].tidak += 1;
      }
    }
  }

  for (const ind of PHS_INDICATORS) {
    const stat = indicatorStats[ind.key];
    stat.persenYa = stat.wajib > 0 ? Math.round((stat.ya / stat.wajib) * 100) : 0;
  }

  return {
    totalKk: records.length,
    totalArt,
    wajibDinilaiCount,
    berPhsCount,
    belumBerPhsCount,
    belumLengkapCount,
    persenBerPhs:
      wajibDinilaiCount > 0
        ? Math.round((berPhsCount / wajibDinilaiCount) * 100)
        : 0,
    indicatorStats,
  };
}

function escapeCsvCell(val: string | number): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export const PHS_CSV_HEADERS = [
  'Tanggal Pendataan',
  'RT/RW',
  'Nama Posyandu',
  'Desa/Kelurahan',
  'Kecamatan',
  'Puskesmas',
  'No Urut KK',
  'Nama Kepala Keluarga',
  'Nama ART',
  'Umur (Tahun)',
  'Jenis Kelamin',
  'Faktor Risiko',
  'Aktivitas Fisik (>=10th)',
  'Cuci Tangan (>=10th)',
  'Buah/Sayur (>=5th)',
  'Tidak Merokok (>=10th)',
  'Cek Tekanan Darah (>=15th)',
  'Cek Gula Darah (>=15th/Risiko)',
  'Status Individu PHS',
];

export function formatPhsCsv(records: PhsFamilyRecord[]): string {
  const lines = [PHS_CSV_HEADERS.map(escapeCsvCell).join(',')];

  for (const rec of records) {
    for (const art of rec.anggotaRumahTangga) {
      const normalized = normalizePhsArtMember(art);
      const ans = (key: PhsIndicatorKey) => {
        if (!isIndicatorRequiredForArt(key, normalized.umurTahun, normalized.punyaFaktorRisiko)) {
          return 'T/W';
        }
        const v = normalized.answers[key];
        return v === 1 ? '1' : v === 0 ? '0' : '';
      };

      lines.push(
        [
          rec.tanggalPendataan,
          `${rec.rt}/${rec.rw}`,
          rec.namaPosyandu,
          rec.desa,
          rec.kecamatan,
          rec.puskesmas,
          rec.nomorUrutKk,
          rec.namaKepalaKeluarga,
          normalized.nama,
          normalized.umurTahun,
          normalized.jenisKelamin,
          normalized.punyaFaktorRisiko ? 'Ya' : 'Tidak',
          ans('aktivitasFisik'),
          ans('cuciTangan'),
          ans('buahSayur'),
          ans('tidakMerokok'),
          ans('cekTekananDarah'),
          ans('cekGulaDarah'),
          normalized.statusIndividu,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
  }

  return lines.join('\n');
}

function appendAudit(
  state: AppState,
  entry: Omit<AuditLogEntry, 'id' | 'timestamp'>
): AuditLogEntry[] {
  const next: AuditLogEntry = {
    ...entry,
    id: `log-phs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  };
  return [next, ...state.auditLogs].slice(0, 150);
}

export function upsertPhsRecordWithAudit(
  state: AppState,
  record: PhsFamilyRecord,
  mode: 'create' | 'edit',
  actor: string
): { ok: true; state: AppState; record: PhsFamilyRecord } | { ok: false; error: string } {
  if (!record.tanggalPendataan.trim()) {
    return { ok: false, error: 'Tanggal pendataan wajib diisi.' };
  }
  if (!record.posyanduId.trim() || !record.namaPosyandu.trim()) {
    return { ok: false, error: 'Posyandu wajib dipilih.' };
  }
  if (!record.namaKepalaKeluarga.trim()) {
    return { ok: false, error: 'Nama Kepala Keluarga wajib diisi.' };
  }
  if (!record.rt.trim() || !record.rw.trim()) {
    return { ok: false, error: 'RT dan RW wajib diisi.' };
  }
  if (!record.anggotaRumahTangga || record.anggotaRumahTangga.length === 0) {
    return {
      ok: false,
      error: 'Tambahkan minimal 1 Anggota Rumah Tangga (ART).',
    };
  }

  for (let i = 0; i < record.anggotaRumahTangga.length; i += 1) {
    const art = record.anggotaRumahTangga[i];
    if (!art.nama.trim()) {
      return { ok: false, error: `Nama ART #${i + 1} wajib diisi.` };
    }
    if (!Number.isFinite(art.umurTahun) || art.umurTahun < 0 || art.umurTahun > 120) {
      return { ok: false, error: `Umur ART "${art.nama}" tidak valid (0–120 tahun).` };
    }
  }

  const now = new Date().toISOString();
  const normalizedRecord: PhsFamilyRecord = {
    ...record,
    id:
      mode === 'create'
        ? record.id || `phs-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`
        : record.id,
    rt: record.rt.trim(),
    rw: record.rw.trim(),
    namaPosyandu: record.namaPosyandu.trim(),
    desa: record.desa.trim(),
    kecamatan: record.kecamatan.trim(),
    puskesmas: record.puskesmas.trim(),
    nomorUrutKk: record.nomorUrutKk.trim() || '1',
    namaKepalaKeluarga: record.namaKepalaKeluarga.trim(),
    bulanKey: record.tanggalPendataan.slice(0, 7) || state.puskesmasSettings.activeBulanKey,
    anggotaRumahTangga: record.anggotaRumahTangga.map(normalizePhsArtMember),
    createdAt: mode === 'create' ? now : record.createdAt,
    updatedAt: now,
  };

  const nextRecords =
    mode === 'create'
      ? [normalizedRecord, ...state.phsRecords]
      : state.phsRecords.map((item) =>
          item.id === normalizedRecord.id ? normalizedRecord : item
        );

  const famSummary = computePhsFamilySummary(normalizedRecord);

  return {
    ok: true,
    record: normalizedRecord,
    state: {
      ...state,
      phsRecords: nextRecords,
      auditLogs: appendAudit(state, {
        actor,
        action: mode === 'create' ? 'TAMBAH' : 'UBAH',
        entity: 'Pendataan PHS',
        targetId: normalizedRecord.id,
        summary: `${mode === 'create' ? 'Menambahkan' : 'Memperbarui'} pendataan PHS KK ${normalizedRecord.namaKepalaKeluarga} (${normalizedRecord.namaPosyandu}, ${famSummary.berPhsCount}/${famSummary.wajibDinilaiCount} Ber-PHS).`,
      }),
    },
  };
}

export function deletePhsRecordWithAudit(
  state: AppState,
  recordId: string,
  actor: string
): { ok: true; state: AppState } | { ok: false; error: string } {
  const target = state.phsRecords.find((r) => r.id === recordId);
  if (!target) {
    return { ok: false, error: 'Data pendataan PHS tidak ditemukan.' };
  }

  return {
    ok: true,
    state: {
      ...state,
      phsRecords: state.phsRecords.filter((r) => r.id !== recordId),
      auditLogs: appendAudit(state, {
        actor,
        action: 'HAPUS',
        entity: 'Pendataan PHS',
        targetId: recordId,
        summary: `Menghapus pendataan PHS KK ${target.namaKepalaKeluarga} (${target.namaPosyandu}).`,
      }),
    },
  };
}

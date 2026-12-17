import type { AppState, Posyandu, PosyanduStrata } from '../types/posyandu';
import { buildInitialKaderList } from './kaderSeedData';

interface PdfPosyanduRow {
  no: number;
  desa: string;
  nama: string;
  strata: PosyanduStrata;
  kader: number;
  ketua: string;
}

const PDF_POSYANDU_ROWS: PdfPosyanduRow[] = [
  { no: 1, desa: 'BANDORASA KULON', nama: 'PYD cempaka-BANDORASA KULON', strata: 'Madya', kader: 5, ketua: 'Ibu Yayah Rokayah' },
  { no: 2, desa: 'BANDORASA KULON', nama: 'PYD Flamboyan BANDORASA KULON', strata: 'Madya', kader: 5, ketua: 'Ibu Tati Suryati' },
  { no: 3, desa: 'BANDORASA KULON', nama: 'PYD mawar-BANDORASA KULON', strata: 'Utama', kader: 6, ketua: 'Ibu Nining Yuningsih' },
  { no: 4, desa: 'BANDORASA KULON', nama: 'PYD melati-BANDORASA KULON', strata: 'Madya', kader: 5, ketua: 'Ibu Euis Komalasari' },
  { no: 5, desa: 'BANDORASA KULON', nama: 'PYD Teratai BANDORASA KULON', strata: 'Purwa', kader: 4, ketua: 'Ibu Aan Aminah' },

  { no: 6, desa: 'BANDORASA WETAN', nama: 'PYD ASTER-BANDORASA WETAN', strata: 'Madya', kader: 5, ketua: 'Ibu Iis Sumiati' },
  { no: 7, desa: 'BANDORASA WETAN', nama: 'PYD FLAMBOYAN-BANDORASA WETAN', strata: 'Madya', kader: 5, ketua: 'Ibu Cucu Cahyati' },
  { no: 8, desa: 'BANDORASA WETAN', nama: 'PYD MAWAR-BANDORASA WETAN', strata: 'Utama', kader: 6, ketua: 'Ibu Dede Rosita' },
  { no: 9, desa: 'BANDORASA WETAN', nama: 'PYD MELATI-BANDORASA WETAN', strata: 'Madya', kader: 5, ketua: 'Ibu Eni Nuraeni' },
  { no: 10, desa: 'BANDORASA WETAN', nama: 'PYD TERATAI-BANDORASA WETAN', strata: 'Purwa', kader: 4, ketua: 'Ibu Lilis Suryani' },

  { no: 11, desa: 'BOJONG', nama: 'DAHLIA', strata: 'Madya', kader: 5, ketua: 'Ibu Dewi Lestari' },
  { no: 12, desa: 'BOJONG', nama: 'NUSA INDAH', strata: 'Purwa', kader: 4, ketua: 'Ibu Popon Sopiah' },
  { no: 13, desa: 'BOJONG', nama: 'PYD FLAMBOYAN-BOJONG', strata: 'Madya', kader: 5, ketua: 'Ibu Imas Masitoh' },
  { no: 14, desa: 'BOJONG', nama: 'SAKURA', strata: 'Utama', kader: 6, ketua: 'Ibu Wati Kurnia' },

  { no: 15, desa: 'CARACAS', nama: 'ANGGREK', strata: 'Utama', kader: 6, ketua: 'Ibu Rina Marlina' },
  { no: 16, desa: 'CARACAS', nama: 'PYD - BOUGENVILE CARACAS', strata: 'Madya', kader: 5, ketua: 'Ibu Nani Rohaeni' },
  { no: 17, desa: 'CARACAS', nama: 'PYD Melati-CARACAS', strata: 'Madya', kader: 5, ketua: 'Ibu Susi Susanti' },
  { no: 18, desa: 'CARACAS', nama: 'PYD-NUSA INDAH-CARACAS', strata: 'Purwa', kader: 4, ketua: 'Ibu Eti Rohayati' },
  { no: 19, desa: 'CARACAS', nama: 'PYD WIJAYA KUSUMA 1-CARACAS', strata: 'Madya', kader: 5, ketua: 'Ibu Mimi Mintarsih' },
  { no: 20, desa: 'CARACAS', nama: 'WIJAYA KUSUMA 2', strata: 'Purwa', kader: 4, ketua: 'Ibu Ida Farida' },

  { no: 21, desa: 'CILIMUS', nama: 'Dahlia 2', strata: 'Madya', kader: 5, ketua: 'Ibu Yanti Haryanti' },
  { no: 22, desa: 'CILIMUS', nama: 'Mawar 3', strata: 'Purwa', kader: 4, ketua: 'Ibu Nia Kurniasih' },
  { no: 23, desa: 'CILIMUS', nama: 'melati 1', strata: 'Madya', kader: 5, ketua: 'Ibu Siti Aminah' },
  { no: 24, desa: 'CILIMUS', nama: 'melati 2', strata: 'Utama', kader: 6, ketua: 'Ibu Rina Kartika' },
  { no: 25, desa: 'CILIMUS', nama: 'PYD anggrek 1-CILIMUS', strata: 'Madya', kader: 5, ketua: 'Ibu Eli Herlina' },
  { no: 26, desa: 'CILIMUS', nama: 'PYD anggrek 2-CILIMUS', strata: 'Purwa', kader: 4, ketua: 'Ibu Tuti Alawiyah' },
  { no: 27, desa: 'CILIMUS', nama: 'PYD Mawar 1-CILIMUS', strata: 'Utama', kader: 6, ketua: 'Ibu Titin Supriatin' },

  { no: 28, desa: 'KALIAREN', nama: 'MAWAR', strata: 'Madya', kader: 5, ketua: 'Ibu Atikah' },
  { no: 29, desa: 'KALIAREN', nama: 'PYD MELATI II-KALIAREN', strata: 'Madya', kader: 5, ketua: 'Ibu Kokom Komariah' },
  { no: 30, desa: 'KALIAREN', nama: 'PYD MELATI I - Kaliaren', strata: 'Utama', kader: 6, ketua: 'Ibu Lia Amelia' },
  { no: 31, desa: 'KALIAREN', nama: 'PYD NUSA INDAH 1-KALIAREN', strata: 'Purwa', kader: 4, ketua: 'Ibu Oom Omariah' },
  { no: 32, desa: 'KALIAREN', nama: 'PYD NUSA INDAH II - Kaliaren', strata: 'Madya', kader: 5, ketua: 'Ibu Ucu Sulastri' },

  { no: 33, desa: 'SAMPORA', nama: 'PYD - DAHLIA Sampora', strata: 'Utama', kader: 6, ketua: 'Ibu Ani Suryani' },
  { no: 34, desa: 'SAMPORA', nama: 'PYD MAWAR-SAMPORA', strata: 'Madya', kader: 5, ketua: 'Ibu Yeti Maryati' },
  { no: 35, desa: 'SAMPORA', nama: 'PYD MELATI-SAMPORA', strata: 'Madya', kader: 5, ketua: 'Ibu Ai Nurhayati' },
  { no: 36, desa: 'SAMPORA', nama: 'PYD nusa indah-SAMPORA', strata: 'Purwa', kader: 4, ketua: 'Ibu Eha Julaeha' },
  { no: 37, desa: 'SAMPORA', nama: 'PYD ROS - Sampora', strata: 'Madya', kader: 5, ketua: 'Ibu Neneng Hasanah' },

  { no: 38, desa: 'N/A (Belum Terdata)', nama: 'PYD Dahlia 1-CILIMUS', strata: 'Purwa', kader: 4, ketua: 'Ibu Kartini' },
  { no: 39, desa: 'N/A (Belum Terdata)', nama: 'PYD FLAMBOYAN-CARACAS', strata: 'Madya', kader: 5, ketua: 'Ibu Sri Wahyuni' },
  { no: 40, desa: 'N/A (Belum Terdata)', nama: 'PYD Mawar 2-CILIMUS', strata: 'Madya', kader: 5, ketua: 'Ibu Rini Rahmawati' },
  { no: 41, desa: 'N/A (Belum Terdata)', nama: 'PYD MELATI-BOJONG', strata: 'Purwa', kader: 4, ketua: 'Ibu Mulyati' },
  { no: 42, desa: 'N/A (Belum Terdata)', nama: 'PYD Teratai 1-CILIMUS', strata: 'Madya', kader: 5, ketua: 'Ibu Sumarni' },
  { no: 43, desa: 'N/A (Belum Terdata)', nama: 'PYD Teratai 2-CILIMUS', strata: 'Purwa', kader: 4, ketua: 'Ibu Endang Lestari' },
];

const BASE_POSYANDU_LIST: Posyandu[] = PDF_POSYANDU_ROWS.map((row) => {
  const offset = row.no % 5;
  return {
    id: `pyd-${row.no}`,
    nomorUrut: row.no,
    nama: row.nama,
    desa: row.desa,
    kecamatan: 'Cilimus',
    kabupaten: 'KAB. KUNINGAN',
    provinsi: 'JAWA BARAT',
    puskesmas: 'UPTD Puskesmas Cilimus',
    noRegPuskesmas: '1030779',
    statusKriteria: 'MEMENUHI',
    strata: row.strata,
    jumlahKaderTerdaftar: row.kader,
    namaKetuaKader: row.ketua,
    defaultSasaran: {
      bayi_balita: 30 + offset * 3,
      ibu_hamil: 6 + (row.no % 4),
      remaja: 22 + offset * 2,
      usia_produktif: 45 + offset * 4,
      lansia: 24 + offset * 2,
    },
  };
});

export const INITIAL_KADER_LIST = buildInitialKaderList(BASE_POSYANDU_LIST);

const KADER_COUNT_BY_POSYANDU = INITIAL_KADER_LIST.reduce<Record<string, number>>(
  (acc, kader) => {
    acc[kader.posyanduId] = (acc[kader.posyanduId] ?? 0) + 1;
    return acc;
  },
  {}
);

const POSYANDU_LIST: Posyandu[] = BASE_POSYANDU_LIST.map((p) => ({
  ...p,
  jumlahKaderTerdaftar: KADER_COUNT_BY_POSYANDU[p.id] ?? p.jumlahKaderTerdaftar,
}));

export const PUSKESMAS_INFO = {
  provinsi: 'JAWA BARAT',
  kabupaten: 'KAB. KUNINGAN',
  kecamatan: 'CILIMUS',
  puskesmas: 'UPTD Puskesmas Cilimus',
  noRegistrasi: '1030779',
  totalPosyanduPdf: 43,
  kepalaPuskesmas: 'dr. Asep Nandang Hendarsyah S.KM, M.KM',
  nipKepala: '19860903 201409 1 001',
  petugasPromkes: 'Sandi Rianto, S.Tr.Kes',
  nipPromkes: '19971022 202321 1 001',
  activeBulanKey: '2026-12',
};

export const INITIAL_SEED_STATE: AppState = {
  activeRole: 'kader',
  activePosyanduId: 'pyd-23', // melati 1 - CILIMUS (Belum Lapor bulan berjalan)
  puskesmasSettings: {
    provinsi: PUSKESMAS_INFO.provinsi,
    kabupaten: PUSKESMAS_INFO.kabupaten,
    kecamatan: PUSKESMAS_INFO.kecamatan,
    puskesmas: PUSKESMAS_INFO.puskesmas,
    noRegistrasi: PUSKESMAS_INFO.noRegistrasi,
    kepalaPuskesmas: PUSKESMAS_INFO.kepalaPuskesmas,
    nipKepala: PUSKESMAS_INFO.nipKepala,
    petugasPromkes: PUSKESMAS_INFO.petugasPromkes,
    nipPromkes: PUSKESMAS_INFO.nipPromkes,
    activeBulanKey: PUSKESMAS_INFO.activeBulanKey,
  },
  posyandus: POSYANDU_LIST,
  kaders: INITIAL_KADER_LIST,
  hariBukaReports: [
    {
      id: 'rep-pyd23-2026-11',
      posyanduId: 'pyd-23',
      bulanKey: '2026-11',
      tanggalKegiatan: '2026-11-12',
      melayaniSemuaUsia: true,
      kaderHadir: 5,
      clusters: {
        bayi_balita: { sasaran: 39, hadir: 35, dirujuk: 1 },
        ibu_hamil: { sasaran: 9, hadir: 8, dirujuk: 0 },
        remaja: { sasaran: 28, hadir: 21, dirujuk: 0 },
        usia_produktif: { sasaran: 57, hadir: 44, dirujuk: 2 },
        lansia: { sasaran: 30, hadir: 24, dirujuk: 1 },
      },
      topikPenyuluhan: [
        'Gizi & Cegah Stunting',
        'Cek Kesehatan / Hipertensi / Gula',
      ],
      statusPmt: 'sesuai_standar',
      sumberDana: ['Dana Desa', 'Swadaya Masyarakat'],
      catatanKendala:
        'Beberapa warga lansia tidak bisa datang karena hujan pagi, sudah dijadwalkan kunjungan rumah.',
      fotoDataUrl:
        '/src/assets/images/posyandu_kegiatan_melati2_1797429352238.jpg',
      fotoLabel: 'kegiatan_melati1_nov.jpg',
      status: 'Sudah Diverifikasi',
      catatanAdmin:
        'Pelayanan balita dan ibu hamil sudah tertib. Bulan depan mohon ingatkan kader meja 4 untuk mengajak lebih banyak warga lansia cek tensi.',
      namaVerifikator: 'Sandi Rianto, S.Tr.Kes (Admin Promkes)',
      verifiedAt: '2026-11-14T09:15:00.000Z',
      createdAt: '2026-11-12T11:45:00.000Z',
      updatedAt: '2026-11-14T09:15:00.000Z',
    },
    {
      id: 'rep-pyd24-2026-12',
      posyanduId: 'pyd-24', // melati 2 - CILIMUS
      bulanKey: '2026-12',
      tanggalKegiatan: '2026-12-08',
      melayaniSemuaUsia: true,
      kaderHadir: 6,
      clusters: {
        bayi_balita: { sasaran: 42, hadir: 38, dirujuk: 2 },
        ibu_hamil: { sasaran: 6, hadir: 6, dirujuk: 1 },
        remaja: { sasaran: 30, hadir: 24, dirujuk: 0 },
        usia_produktif: { sasaran: 61, hadir: 48, dirujuk: 3 },
        lansia: { sasaran: 32, hadir: 26, dirujuk: 2 },
      },
      topikPenyuluhan: [
        'Gizi & Cegah Stunting',
        'Kesehatan Ibu & Anak (KIA)',
        'Imunisasi',
      ],
      statusPmt: 'sesuai_standar',
      sumberDana: ['Dana Desa', 'APBD'],
      catatanKendala:
        'Stok alat tes gula darah menipis untuk klaster usia produktif dan lansia.',
      fotoDataUrl:
        '/src/assets/images/posyandu_kegiatan_melati2_1797429352238.jpg',
      fotoLabel: 'kegiatan_melati2_des.jpg',
      status: 'Menunggu Verifikasi',
      catatanAdmin: '',
      createdAt: '2026-12-08T12:10:00.000Z',
      updatedAt: '2026-12-08T12:10:00.000Z',
    },
    {
      id: 'rep-pyd11-2026-12',
      posyanduId: 'pyd-11', // DAHLIA - BOJONG
      bulanKey: '2026-12',
      tanggalKegiatan: '2026-12-05',
      melayaniSemuaUsia: true,
      kaderHadir: 5,
      clusters: {
        bayi_balita: { sasaran: 33, hadir: 29, dirujuk: 1 },
        ibu_hamil: { sasaran: 9, hadir: 8, dirujuk: 0 },
        remaja: { sasaran: 24, hadir: 17, dirujuk: 0 },
        usia_produktif: { sasaran: 49, hadir: 37, dirujuk: 2 },
        lansia: { sasaran: 26, hadir: 21, dirujuk: 1 },
      },
      topikPenyuluhan: [
        'Gizi & Cegah Stunting',
        'PHBS (Perilaku Hidup Bersih & Sehat)',
      ],
      statusPmt: 'belum_standar',
      sumberDana: ['Swadaya Masyarakat'],
      catatanKendala:
        'PMT bulan ini baru berupa bubur kacang hijau tanpa telur karena anggaran desa belum cair.',
      fotoDataUrl:
        '/src/assets/images/posyandu_penyuluhan_mawar_1797429352251.jpg',
      fotoLabel: 'penyuluhan_dahlia_des.jpg',
      status: 'Sudah Diverifikasi',
      catatanAdmin:
        'Data lengkap dan rapi. Untuk PMT bulan Januari akan dikoordinasikan dengan Pemdes Bojong agar menambah lauk protein hewani.',
      namaVerifikator: 'Sandi Rianto, S.Tr.Kes (Admin Promkes)',
      verifiedAt: '2026-12-06T10:20:00.000Z',
      createdAt: '2026-12-05T11:50:00.000Z',
      updatedAt: '2026-12-06T10:20:00.000Z',
    },
    {
      id: 'rep-pyd1-2026-12',
      posyanduId: 'pyd-1', // PYD cempaka-BANDORASA KULON
      bulanKey: '2026-12',
      tanggalKegiatan: '2026-12-04',
      melayaniSemuaUsia: true,
      kaderHadir: 5,
      clusters: {
        bayi_balita: { sasaran: 33, hadir: 30, dirujuk: 0 },
        ibu_hamil: { sasaran: 7, hadir: 7, dirujuk: 0 },
        remaja: { sasaran: 24, hadir: 19, dirujuk: 0 },
        usia_produktif: { sasaran: 49, hadir: 39, dirujuk: 1 },
        lansia: { sasaran: 26, hadir: 22, dirujuk: 1 },
      },
      topikPenyuluhan: ['Gizi & Cegah Stunting', 'Imunisasi'],
      statusPmt: 'sesuai_standar',
      sumberDana: ['Dana Desa'],
      catatanKendala: '',
      fotoDataUrl:
        '/src/assets/images/posyandu_kegiatan_melati2_1797429352238.jpg',
      fotoLabel: 'cempaka_bandorasa_kulon.jpg',
      status: 'Sudah Diverifikasi',
      catatanAdmin: 'Pelayanan semua siklus hidup terlaksana dengan baik.',
      namaVerifikator: 'Sandi Rianto, S.Tr.Kes (Admin Promkes)',
      verifiedAt: '2026-12-05T08:40:00.000Z',
      createdAt: '2026-12-04T11:30:00.000Z',
      updatedAt: '2026-12-05T08:40:00.000Z',
    },
    {
      id: 'rep-pyd6-2026-12',
      posyanduId: 'pyd-6', // PYD ASTER-BANDORASA WETAN
      bulanKey: '2026-12',
      tanggalKegiatan: '2026-12-09',
      melayaniSemuaUsia: true,
      kaderHadir: 5,
      clusters: {
        bayi_balita: { sasaran: 33, hadir: 28, dirujuk: 1 },
        ibu_hamil: { sasaran: 8, hadir: 7, dirujuk: 0 },
        remaja: { sasaran: 24, hadir: 18, dirujuk: 0 },
        usia_produktif: { sasaran: 49, hadir: 35, dirujuk: 2 },
        lansia: { sasaran: 26, hadir: 20, dirujuk: 1 },
      },
      topikPenyuluhan: ['Cek Kesehatan / Hipertensi / Gula'],
      statusPmt: 'sesuai_standar',
      sumberDana: ['Dana Desa', 'Swadaya Masyarakat'],
      catatanKendala: '',
      fotoDataUrl:
        '/src/assets/images/posyandu_penyuluhan_mawar_1797429352251.jpg',
      fotoLabel: 'aster_bandorasa_wetan.jpg',
      status: 'Menunggu Verifikasi',
      catatanAdmin: '',
      createdAt: '2026-12-09T12:00:00.000Z',
      updatedAt: '2026-12-09T12:00:00.000Z',
    },
    {
      id: 'rep-pyd15-2026-12',
      posyanduId: 'pyd-15', // ANGGREK - CARACAS
      bulanKey: '2026-12',
      tanggalKegiatan: '2026-12-06',
      melayaniSemuaUsia: true,
      kaderHadir: 6,
      clusters: {
        bayi_balita: { sasaran: 30, hadir: 27, dirujuk: 0 },
        ibu_hamil: { sasaran: 9, hadir: 8, dirujuk: 1 },
        remaja: { sasaran: 22, hadir: 18, dirujuk: 0 },
        usia_produktif: { sasaran: 45, hadir: 38, dirujuk: 1 },
        lansia: { sasaran: 24, hadir: 21, dirujuk: 0 },
      },
      topikPenyuluhan: ['Kesehatan Ibu & Anak (KIA)', 'Gizi & Cegah Stunting'],
      statusPmt: 'sesuai_standar',
      sumberDana: ['Dana Desa'],
      catatanKendala: '',
      fotoDataUrl:
        '/src/assets/images/posyandu_kegiatan_melati2_1797429352238.jpg',
      fotoLabel: 'anggrek_caracas.jpg',
      status: 'Sudah Diverifikasi',
      catatanAdmin: 'Kehadiran ibu hamil dan lansia sangat baik.',
      namaVerifikator: 'Sandi Rianto, S.Tr.Kes (Admin Promkes)',
      verifiedAt: '2026-12-07T09:10:00.000Z',
      createdAt: '2026-12-06T12:00:00.000Z',
      updatedAt: '2026-12-07T09:10:00.000Z',
    },
    {
      id: 'rep-pyd28-2026-12',
      posyanduId: 'pyd-28', // MAWAR - KALIAREN
      bulanKey: '2026-12',
      tanggalKegiatan: '2026-12-07',
      melayaniSemuaUsia: false,
      kaderHadir: 4,
      clusters: {
        bayi_balita: { sasaran: 39, hadir: 31, dirujuk: 1 },
        ibu_hamil: { sasaran: 6, hadir: 5, dirujuk: 0 },
        remaja: { sasaran: 28, hadir: 0, dirujuk: 0 },
        usia_produktif: { sasaran: 57, hadir: 28, dirujuk: 1 },
        lansia: { sasaran: 30, hadir: 19, dirujuk: 1 },
      },
      topikPenyuluhan: ['Imunisasi'],
      statusPmt: 'belum_standar',
      sumberDana: ['Swadaya Masyarakat'],
      catatanKendala: 'Klaster remaja belum terlayani karena bertepatan jam sekolah.',
      fotoDataUrl:
        '/src/assets/images/posyandu_penyuluhan_mawar_1797429352251.jpg',
      fotoLabel: 'mawar_kaliaren.jpg',
      status: 'Perlu Revisi',
      catatanAdmin:
        'Mohon lengkapi jumlah sasaran remaja yang dilakukan skrining di sekolah/kunjungan rumah.',
      namaVerifikator: 'Sandi Rianto, S.Tr.Kes (Admin Promkes)',
      verifiedAt: '2026-12-08T10:00:00.000Z',
      createdAt: '2026-12-07T12:00:00.000Z',
      updatedAt: '2026-12-08T10:00:00.000Z',
    },
    {
      id: 'rep-pyd33-2026-12',
      posyanduId: 'pyd-33', // PYD - DAHLIA Sampora
      bulanKey: '2026-12',
      tanggalKegiatan: '2026-12-06',
      melayaniSemuaUsia: true,
      kaderHadir: 6,
      clusters: {
        bayi_balita: { sasaran: 39, hadir: 36, dirujuk: 1 },
        ibu_hamil: { sasaran: 7, hadir: 7, dirujuk: 0 },
        remaja: { sasaran: 28, hadir: 22, dirujuk: 0 },
        usia_produktif: { sasaran: 57, hadir: 47, dirujuk: 2 },
        lansia: { sasaran: 30, hadir: 25, dirujuk: 1 },
      },
      topikPenyuluhan: [
        'Gizi & Cegah Stunting',
        'Cek Kesehatan / Hipertensi / Gula',
        'PHBS (Perilaku Hidup Bersih & Sehat)',
      ],
      statusPmt: 'sesuai_standar',
      sumberDana: ['Dana Desa', 'APBD'],
      catatanKendala: '',
      fotoDataUrl:
        '/src/assets/images/posyandu_kegiatan_melati2_1797429352238.jpg',
      fotoLabel: 'dahlia_sampora.jpg',
      status: 'Sudah Diverifikasi',
      catatanAdmin: 'Sangat baik, seluruh 5 klaster siklus hidup aktif.',
      namaVerifikator: 'Sandi Rianto, S.Tr.Kes (Admin Promkes)',
      verifiedAt: '2026-12-07T14:15:00.000Z',
      createdAt: '2026-12-06T12:20:00.000Z',
      updatedAt: '2026-12-07T14:15:00.000Z',
    },
  ],
  kunjunganRumahReports: [
    {
      id: 'kr-pyd24-2026-12',
      posyanduId: 'pyd-24',
      bulanKey: '2026-12',
      tanggalKunjungan: '2026-12-10',
      jumlahRumah: 12,
      sasaranDikunjungi: {
        bayi_balita: 4,
        ibu_hamil: 2,
        remaja: 1,
        usia_produktif: 3,
        lansia: 5,
      },
      tindakLanjut: [
        'Edukasi Kesehatan Keluarga',
        'Pendampingan Minum Obat / TTD',
      ],
      catatan: 'Kunjungan lanjutan lansia hipertensi dan balita tidak hadir.',
      fotoDataUrl:
        '/src/assets/images/posyandu_penyuluhan_mawar_1797429352251.jpg',
      fotoLabel: 'kunjungan_melati2.jpg',
      createdAt: '2026-12-10T15:30:00.000Z',
    },
    {
      id: 'kr-pyd11-2026-12',
      posyanduId: 'pyd-11',
      bulanKey: '2026-12',
      tanggalKunjungan: '2026-12-07',
      jumlahRumah: 8,
      sasaranDikunjungi: {
        bayi_balita: 3,
        ibu_hamil: 1,
        remaja: 0,
        usia_produktif: 2,
        lansia: 3,
      },
      tindakLanjut: ['Edukasi Kesehatan Keluarga', 'Rujukan ke Puskesmas'],
      catatan: '1 balita berat badan tidak naik dirujuk ke poli gizi Puskesmas.',
      createdAt: '2026-12-07T14:15:00.000Z',
    },
  ],
  draftHariBuka: {},
  auditLogs: [
    {
      id: 'log-seed-1',
      timestamp: '2026-12-08T10:00:00.000Z',
      actor: 'admin',
      action: 'VERIFIKASI',
      entity: 'Laporan Hari Buka',
      targetId: 'rep-pyd28-2026-12',
      summary: 'Mengembalikan laporan MAWAR (KALIAREN) periode 2026-12 untuk revisi sasaran remaja.',
    },
    {
      id: 'log-seed-2',
      timestamp: '2026-12-07T14:15:00.000Z',
      actor: 'admin',
      action: 'VERIFIKASI',
      entity: 'Laporan Hari Buka',
      targetId: 'rep-pyd33-2026-12',
      summary: 'Menyetujui laporan PYD - DAHLIA Sampora periode 2026-12 (Cakupan ILP 85%).',
    },
    {
      id: 'log-seed-3',
      timestamp: '2026-12-06T10:20:00.000Z',
      actor: 'admin',
      action: 'VERIFIKASI',
      entity: 'Laporan Hari Buka',
      targetId: 'rep-pyd11-2026-12',
      summary: 'Menyetujui laporan DAHLIA (BOJONG) periode 2026-12.',
    },
  ],
};

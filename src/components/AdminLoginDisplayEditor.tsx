import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Edit3,
  Eye,
  EyeOff,
  LayoutTemplate,
  Megaphone,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppState,
  LoginPageConfig,
  PublicAnnouncementItem,
} from '../types/posyandu';
import type { PublicAnnouncementInput } from '../utils/loginConfigLogic';
import {
  DEFAULT_LOGIN_HERO_IMAGE,
  cloneDefaultLoginPageConfig,
} from '../utils/loginConfigLogic';
import { DocumentationPhotoInput } from './DocumentationPhotoInput';

interface AdminLoginDisplayEditorProps {
  appState: AppState;
  onUpdateLoginPageConfig: (config: LoginPageConfig) => {
    ok: boolean;
    error?: string;
  };
  onResetLoginPageConfig: () => void;
  onUpsertAnnouncement: (
    input: PublicAnnouncementInput,
    mode: 'create' | 'edit'
  ) => { ok: boolean; error?: string };
  onToggleAnnouncement: (id: string) => { ok: boolean; error?: string };
  onDeleteAnnouncement: (id: string) => { ok: boolean; error?: string };
}

const PERIODE_OPTIONS: {
  key: LoginPageConfig['defaultPeriodeGrafik'];
  label: string;
}[] = [
  { key: 'bulan', label: 'Bulanan' },
  { key: 'triwulan', label: 'Triwulan' },
  { key: 'semester', label: 'Semester' },
  { key: 'tahun', label: 'Tahunan' },
];

export function AdminLoginDisplayEditor({
  appState,
  onUpdateLoginPageConfig,
  onResetLoginPageConfig,
  onUpsertAnnouncement,
  onToggleAnnouncement,
  onDeleteAnnouncement,
}: AdminLoginDisplayEditorProps) {
  const [form, setForm] = useState<LoginPageConfig>(appState.loginPageConfig);
  const [formError, setFormError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const [announcementModal, setAnnouncementModal] = useState<{
    mode: 'create' | 'edit';
    form: PublicAnnouncementInput;
  } | null>(null);
  const [announcementError, setAnnouncementError] = useState('');
  const [deleteTarget, setDeleteTarget] =
    useState<PublicAnnouncementItem | null>(null);

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      pengumumanList: appState.loginPageConfig.pengumumanList,
    }));
  }, [appState.loginPageConfig.pengumumanList]);

  const activityChoices = [
    { id: 'hari_buka', label: 'Hari Buka Posyandu', group: 'Kegiatan Inti' },
    { id: 'kunjungan_rumah', label: 'Kunjungan Rumah', group: 'Kegiatan Inti' },
    { id: 'pendataan_phs', label: 'Pendataan PHS', group: 'Pendataan Keluarga' },
    ...[...appState.customFeatures]
      .filter((f) => f.aktif)
      .sort((a, b) => a.urutan - b.urutan)
      .map((f) => ({
        id: f.id,
        label: f.namaMenu,
        group: f.targetRole === 'admin' ? 'Program Admin' : 'Program Admin & Kader',
      })),
  ];

  const toggleActivityVisible = (activityId: string) => {
    setForm((prev) => {
      const hidden = new Set(prev.hiddenActivityIds);
      if (hidden.has(activityId)) {
        hidden.delete(activityId);
      } else {
        hidden.add(activityId);
      }
      return {
        ...prev,
        hiddenActivityIds: Array.from(hidden),
      };
    });
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const res = onUpdateLoginPageConfig({
      ...form,
      pengumumanList: appState.loginPageConfig.pengumumanList,
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Gagal menyimpan pengaturan tampilan awal.');
    }
  };

  const handleConfirmReset = () => {
    onResetLoginPageConfig();
    setForm(cloneDefaultLoginPageConfig());
    setConfirmReset(false);
    setFormError('');
  };

  const openCreateAnnouncement = () => {
    setAnnouncementError('');
    setAnnouncementModal({
      mode: 'create',
      form: {
        judul: '',
        isi: '',
        tanggal: `${appState.puskesmasSettings.activeBulanKey}-15`,
        aktif: true,
      },
    });
  };

  const openEditAnnouncement = (item: PublicAnnouncementItem) => {
    setAnnouncementError('');
    setAnnouncementModal({
      mode: 'edit',
      form: {
        id: item.id,
        judul: item.judul,
        isi: item.isi,
        tanggal: item.tanggal,
        aktif: item.aktif,
      },
    });
  };

  const handleSaveAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementModal) return;
    setAnnouncementError('');
    const res = onUpsertAnnouncement(
      announcementModal.form,
      announcementModal.mode
    );
    if (!res.ok) {
      setAnnouncementError(res.error ?? 'Gagal menyimpan informasi.');
      return;
    }
    setAnnouncementModal(null);
  };

  const handleConfirmDeleteAnnouncement = () => {
    if (!deleteTarget) return;
    onDeleteAnnouncement(deleteTarget.id);
    setDeleteTarget(null);
  };

  const visibleCount = activityChoices.filter(
    (item) => !form.hiddenActivityIds.includes(item.id)
  ).length;

  return (
    <div className="mt-5 space-y-5 border-t border-slate-100 pt-5">
      {/* Header Summary & Actions */}
      <div className="flex flex-col gap-3 rounded-2xl border border-teal-200 bg-teal-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 text-sm font-bold text-teal-800">
            <LayoutTemplate className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Pengaturan Tampilan Sebelum Login</span>
          </div>
          <p className="mt-0.5 text-sm text-teal-900/80">
            Atur judul aplikasi, grafik capaian &amp; galeri dokumentasi, panel informasi, foto utama, serta info/pengumuman pada halaman awal.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Kembalikan Default
          </button>
          <button
            type="submit"
            form="login-display-config-form"
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700 whitespace-nowrap"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            Simpan Tampilan Awal
          </button>
        </div>
      </div>

      <form
        id="login-display-config-form"
        onSubmit={handleSaveConfig}
        className="space-y-5"
        noValidate
      >
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        {/* Section 1: Header Brand */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <h3 className="text-base font-bold text-slate-900">
            1. Header &amp; Tombol Masuk
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Identitas utama yang tampil di bagian paling atas halaman sebelum login.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="login-cfg-nama"
                className="block text-sm font-semibold text-slate-800"
              >
                Nama Aplikasi
              </label>
              <input
                id="login-cfg-nama"
                type="text"
                value={form.namaAplikasi}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, namaAplikasi: e.target.value }))
                }
                placeholder="E-Lapor Posyandu Digital"
                className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
            <div>
              <label
                htmlFor="login-cfg-cta"
                className="block text-sm font-semibold text-slate-800"
              >
                Teks Tombol Masuk (Header)
              </label>
              <input
                id="login-cfg-cta"
                type="text"
                value={form.teksTombolMasuk}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    teksTombolMasuk: e.target.value,
                  }))
                }
                placeholder="Masuk Aplikasi"
                className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Grafik Capaian & Galeri */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-base font-bold text-slate-900">
                <BarChart3 className="h-4 w-4 text-teal-700" aria-hidden="true" />
                <span>2. Grafik Capaian &amp; Galeri Dokumentasi</span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Atur bagian mana yang tampil dan kegiatan mana saja yang dimunculkan pada halaman awal.
              </p>
            </div>
            <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-semibold text-slate-800 shrink-0">
              <input
                id="login-cfg-show-chart"
                type="checkbox"
                checked={form.tampilkanGrafikCapaian}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    tampilkanGrafikCapaian: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <span>Tampilkan</span>
            </label>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="login-cfg-chart-label"
                className="block text-sm font-semibold text-slate-800"
              >
                Label Bagian Grafik
              </label>
              <input
                id="login-cfg-chart-label"
                type="text"
                value={form.labelBagianGrafik}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    labelBagianGrafik: e.target.value,
                  }))
                }
                placeholder="Grafik Capaian & Dokumentasi per Kegiatan"
                className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="login-cfg-default-period"
                className="block text-sm font-semibold text-slate-800"
              >
                Periode Default Grafik
              </label>
              <select
                id="login-cfg-default-period"
                value={form.defaultPeriodeGrafik}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    defaultPeriodeGrafik: e.target
                      .value as LoginPageConfig['defaultPeriodeGrafik'],
                  }))
                }
                className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                {PERIODE_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-sm font-medium text-slate-800">
              <input
                id="login-cfg-show-kpi"
                type="checkbox"
                checked={form.tampilkanKpiPublik}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    tampilkanKpiPublik: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <span>Tampilkan Kartu Ringkasan KPI</span>
            </label>

            <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-sm font-medium text-slate-800">
              <input
                id="login-cfg-show-gallery"
                type="checkbox"
                checked={form.tampilkanGaleriDokumentasi}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    tampilkanGaleriDokumentasi: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <span>Tampilkan Galeri Dokumentasi Foto</span>
            </label>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-800">
                Visibilitas Kegiatan di Halaman Awal
              </p>
              <span className="text-xs font-semibold text-teal-700 tabular-nums">
                {visibleCount} dari {activityChoices.length} kegiatan ditampilkan
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {activityChoices.map((item) => {
                const isVisible = !form.hiddenActivityIds.includes(item.id);
                return (
                  <label
                    key={item.id}
                    className={`flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-sm transition-colors ${
                      isVisible
                        ? 'border-teal-200 bg-teal-50/60 text-slate-900'
                        : 'border-slate-200 bg-slate-50 text-slate-500'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isVisible}
                      onChange={() => toggleActivityVisible(item.id)}
                      className="h-4 w-4 shrink-0 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">
                        {item.label}
                      </span>
                      <span className="block truncate text-[11px] text-slate-500">
                        {item.group}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* Section 3: Login Form Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <h3 className="text-base font-bold text-slate-900">
            3. Teks Formulir Login
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Sesuaikan judul, keterangan, dan teks tombol pada kotak masuk akun.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="login-cfg-form-title"
                className="block text-sm font-semibold text-slate-800"
              >
                Judul Formulir Login
              </label>
              <input
                id="login-cfg-form-title"
                type="text"
                value={form.judulFormLogin}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    judulFormLogin: e.target.value,
                  }))
                }
                placeholder="Masuk ke Aplikasi"
                className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="login-cfg-submit-text"
                className="block text-sm font-semibold text-slate-800"
              >
                Teks Tombol Submit
              </label>
              <input
                id="login-cfg-submit-text"
                type="text"
                value={form.teksTombolSubmit}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    teksTombolSubmit: e.target.value,
                  }))
                }
                placeholder="Masuk"
                className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="login-cfg-form-subtitle"
                className="block text-sm font-semibold text-slate-800"
              >
                Subjudul / Keterangan Login
              </label>
              <textarea
                id="login-cfg-form-subtitle"
                rows={2}
                value={form.subjudulFormLogin}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    subjudulFormLogin: e.target.value,
                  }))
                }
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
          </div>
        </div>

        {/* Section 4: Editorial Info Panel & Hero Photo */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                4. Panel Informasi &amp; Gambar Utama
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Kartu informasi berwarna hijau di samping formulir login.
              </p>
            </div>
            <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-semibold text-slate-800 shrink-0">
              <input
                id="login-cfg-show-info-panel"
                type="checkbox"
                checked={form.tampilkanPanelInfo}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    tampilkanPanelInfo: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <span>Tampilkan</span>
            </label>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div>
                <label
                  htmlFor="login-cfg-kicker"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Label Atas (Kicker)
                </label>
                <input
                  id="login-cfg-kicker"
                  type="text"
                  value={form.labelKickerInfo}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      labelKickerInfo: e.target.value,
                    }))
                  }
                  placeholder="Integrasi Layanan Primer (ILP)"
                  className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
              </div>
              <div>
                <label
                  htmlFor="login-cfg-panel-title"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Judul Panel Informasi
                </label>
                <input
                  id="login-cfg-panel-title"
                  type="text"
                  value={form.judulPanelInfo}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      judulPanelInfo: e.target.value,
                    }))
                  }
                  className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
              </div>
              <div>
                <label
                  htmlFor="login-cfg-panel-desc"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Deskripsi Panel Informasi
                </label>
                <textarea
                  id="login-cfg-panel-desc"
                  rows={3}
                  value={form.deskripsiPanelInfo}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      deskripsiPanelInfo: e.target.value,
                    }))
                  }
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
              </div>
              <div>
                <label
                  htmlFor="login-cfg-caption"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Keterangan Bawah Gambar
                </label>
                <input
                  id="login-cfg-caption"
                  type="text"
                  value={form.captionGambarInfo}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      captionGambarInfo: e.target.value,
                    }))
                  }
                  className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
              </div>
            </div>

            <div className="space-y-2 lg:col-span-5">
              <DocumentationPhotoInput
                inputId="login-cfg-hero-photo"
                label="Gambar Utama Panel Informasi"
                fotoDataUrl={form.gambarInfoDataUrl}
                fotoLabel={form.gambarInfoLabel}
                helperText="Gambar otomatis dikompres dan tampil pada kartu informasi di samping formulir login."
                onChange={({ fotoDataUrl, fotoLabel }) =>
                  setForm((prev) => ({
                    ...prev,
                    gambarInfoDataUrl: fotoDataUrl ?? DEFAULT_LOGIN_HERO_IMAGE,
                    gambarInfoLabel: fotoLabel ?? 'kegiatan_posyandu_ilp.jpg',
                  }))
                }
              />
            </div>
          </div>
        </div>

        {/* Section 5 Toggle: Announcements */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 text-base font-bold text-slate-900">
                <Megaphone className="h-4 w-4 text-teal-700" aria-hidden="true" />
                <span>5. Info &amp; Pengumuman Halaman Awal</span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Tambah, ubah, aktifkan/nonaktifkan, atau hapus pengumuman publik sebelum login.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-semibold text-slate-800">
                <input
                  id="login-cfg-show-announcements"
                  type="checkbox"
                  checked={form.tampilkanPengumuman}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      tampilkanPengumuman: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                <span>Tampilkan</span>
              </label>
              <button
                type="button"
                onClick={openCreateAnnouncement}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-sm font-bold text-white hover:bg-teal-700 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Tambah Info
              </button>
            </div>
          </div>

          {appState.loginPageConfig.pengumumanList.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-sm text-slate-500">
              Belum ada info atau pengumuman halaman awal.
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {appState.loginPageConfig.pengumumanList.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-slate-900">
                        {item.judul}
                      </p>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                          item.aktif
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 bg-slate-100 text-slate-600'
                        }`}
                      >
                        {item.aktif ? 'Aktif' : 'Nonaktif'}
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums">
                        {item.tanggal}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                      {item.isi}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleAnnouncement(item.id)}
                      aria-label={
                        item.aktif
                          ? `Nonaktifkan ${item.judul}`
                          : `Aktifkan ${item.judul}`
                      }
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      {item.aktif ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Sembunyikan</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Tampilkan</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditAnnouncement(item)}
                      aria-label={`Edit ${item.judul}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-teal-50 hover:text-teal-700"
                    >
                      <Edit3 className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Hapus ${item.judul}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-teal-700"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            Simpan Pengaturan Tampilan Awal
          </button>
        </div>
      </form>

      {/* Modal: Create / Edit Announcement */}
      {announcementModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-info-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 sm:items-center sm:p-4"
        >
          <form
            onSubmit={handleSaveAnnouncement}
            className="w-full max-w-lg rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3
                id="modal-info-title"
                className="text-lg font-bold text-slate-900"
              >
                {announcementModal.mode === 'create'
                  ? 'Tambah Info Halaman Awal'
                  : 'Edit Info Halaman Awal'}
              </h3>
              <button
                type="button"
                aria-label="Tutup form info"
                onClick={() => setAnnouncementModal(null)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {announcementError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-800"
                >
                  {announcementError}
                </div>
              )}

              <div>
                <label
                  htmlFor="info-modal-judul"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Judul Info / Pengumuman
                </label>
                <input
                  id="info-modal-judul"
                  type="text"
                  value={announcementModal.form.judul}
                  onChange={(e) =>
                    setAnnouncementModal((prev) =>
                      prev
                        ? {
                            ...prev,
                            form: { ...prev.form, judul: e.target.value },
                          }
                        : null
                    )
                  }
                  placeholder="Contoh: Jadwal Posyandu Bulan Desember"
                  className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="info-modal-tanggal"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Tanggal
                </label>
                <input
                  id="info-modal-tanggal"
                  type="date"
                  value={announcementModal.form.tanggal}
                  onChange={(e) =>
                    setAnnouncementModal((prev) =>
                      prev
                        ? {
                            ...prev,
                            form: { ...prev.form, tanggal: e.target.value },
                          }
                        : null
                    )
                  }
                  className="mt-1.5 block min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="info-modal-isi"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Isi Pengumuman
                </label>
                <textarea
                  id="info-modal-isi"
                  rows={3}
                  value={announcementModal.form.isi}
                  onChange={(e) =>
                    setAnnouncementModal((prev) =>
                      prev
                        ? {
                            ...prev,
                            form: { ...prev.form, isi: e.target.value },
                          }
                        : null
                    )
                  }
                  placeholder="Tuliskan informasi penting untuk kader dan masyarakat..."
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-sm font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={announcementModal.form.aktif}
                  onChange={(e) =>
                    setAnnouncementModal((prev) =>
                      prev
                        ? {
                            ...prev,
                            form: { ...prev.form, aktif: e.target.checked },
                          }
                        : null
                    )
                  }
                  className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                <span>Tampilkan di halaman awal sekarang</span>
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setAnnouncementModal(null)}
                className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-xl bg-teal-600 px-5 py-2 text-sm font-bold text-white hover:bg-teal-700"
              >
                Simpan Info
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Delete Announcement */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              Hapus Info Halaman Awal?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Info <strong>{deleteTarget.judul}</strong> akan dihapus permanen dari halaman sebelum login.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteAnnouncement}
                className="min-h-[42px] rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Reset to Default */}
      {confirmReset && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              Kembalikan Tampilan Awal ke Default?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Seluruh teks, visibilitas kegiatan, gambar utama, dan daftar pengumuman akan dikembalikan ke pengaturan bawaan.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="min-h-[42px] rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700"
              >
                Ya, Kembalikan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import {
  Check,
  Edit3,
  Plus,
  ShieldAlert,
  Trash2,
  UserCog,
  X,
} from 'lucide-react';
import type { MasterOptions, UserAccount, UserRole } from '../types/posyandu';
import type {
  AccountFormInput,
  MasterOptionCategory,
} from '../utils/adminFeatureLogic';
import { MASTER_OPTION_LABELS } from '../utils/adminFeatureLogic';

interface AdminMasterOptionsPanelProps {
  masterOptions: MasterOptions;
  accounts: UserAccount[];
  currentUsername: string;
  onAddMasterOption: (
    category: MasterOptionCategory,
    label: string
  ) => { ok: boolean; error?: string };
  onUpdateMasterOption: (
    category: MasterOptionCategory,
    oldLabel: string,
    newLabel: string
  ) => { ok: boolean; error?: string };
  onDeleteMasterOption: (
    category: MasterOptionCategory,
    label: string
  ) => { ok: boolean; error?: string };
  onAddAccount: (
    input: AccountFormInput
  ) => Promise<{ ok: boolean; error?: string }>;
  onUpdateAccount: (
    accountId: string,
    input: AccountFormInput
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteAccount: (accountId: string) => { ok: boolean; error?: string };
}

const CATEGORIES: MasterOptionCategory[] = [
  'topikPenyuluhan',
  'sumberDana',
  'tindakLanjut',
  'desaList',
];

export function AdminMasterOptionsPanel({
  masterOptions,
  accounts,
  currentUsername,
  onAddMasterOption,
  onUpdateMasterOption,
  onDeleteMasterOption,
  onAddAccount,
  onUpdateAccount,
  onDeleteAccount,
}: AdminMasterOptionsPanelProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<MasterOptionCategory>('topikPenyuluhan');
  const [newOptionText, setNewOptionText] = useState('');
  const [editingOption, setEditingOption] = useState<{
    oldLabel: string;
    draft: string;
  } | null>(null);
  const [optionError, setOptionError] = useState('');

  // Account modal state
  const [accountModal, setAccountModal] = useState<{
    mode: 'create' | 'edit';
    editId?: string;
    form: AccountFormInput;
  } | null>(null);
  const [accountError, setAccountError] = useState('');
  const [isSavingAccount, setIsSavingAccount] = useState(false);

  const [confirmDeleteAccount, setConfirmDeleteAccount] =
    useState<UserAccount | null>(null);

  const currentItems = masterOptions[selectedCategory];

  const handleAddOption = (e: React.FormEvent) => {
    e.preventDefault();
    setOptionError('');
    const res = onAddMasterOption(selectedCategory, newOptionText);
    if (!res.ok) {
      setOptionError(res.error ?? 'Gagal menambahkan opsi.');
      return;
    }
    setNewOptionText('');
  };

  const handleSaveEditOption = () => {
    if (!editingOption) return;
    setOptionError('');
    const res = onUpdateMasterOption(
      selectedCategory,
      editingOption.oldLabel,
      editingOption.draft
    );
    if (!res.ok) {
      setOptionError(res.error ?? 'Gagal memperbarui opsi.');
      return;
    }
    setEditingOption(null);
  };

  const openCreateAccount = () => {
    setAccountError('');
    setAccountModal({
      mode: 'create',
      form: {
        username: '',
        displayName: '',
        accountType: 'kader',
        password: '',
        aktif: true,
      },
    });
  };

  const openEditAccount = (acc: UserAccount) => {
    setAccountError('');
    setAccountModal({
      mode: 'edit',
      editId: acc.id,
      form: {
        username: acc.username,
        displayName: acc.displayName,
        accountType: acc.accountType,
        password: '',
        aktif: acc.aktif,
      },
    });
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountModal) return;
    setAccountError('');
    setIsSavingAccount(true);
    try {
      const res =
        accountModal.mode === 'create'
          ? await onAddAccount(accountModal.form)
          : await onUpdateAccount(accountModal.editId!, accountModal.form);
      if (!res.ok) {
        setAccountError(res.error ?? 'Gagal menyimpan akun.');
        return;
      }
      setAccountModal(null);
    } finally {
      setIsSavingAccount(false);
    }
  };

  return (
    <div className="mt-5 grid grid-cols-1 gap-6 border-t border-slate-100 pt-5 lg:grid-cols-12">
      {/* Left: Master Form Options CRUD */}
      <section aria-label="Master Data Opsi Formulir" className="space-y-4 lg:col-span-6">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Master Pilihan Menu &amp; Formulir
          </h3>
          <p className="text-sm text-slate-600">
            Perubahan langsung berlaku pada formulir Hari Buka, Kunjungan Rumah, dan daftar desa.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory(cat);
                setEditingOption(null);
                setOptionError('');
              }}
              className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                selectedCategory === cat
                  ? 'border-teal-600 bg-teal-600 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
              }`}
            >
              {MASTER_OPTION_LABELS[cat]} ({masterOptions[cat].length})
            </button>
          ))}
        </div>

        <form onSubmit={handleAddOption} className="flex gap-2">
          <input
            type="text"
            aria-label={`Tambah opsi ${MASTER_OPTION_LABELS[selectedCategory]}`}
            value={newOptionText}
            onChange={(e) => setNewOptionText(e.target.value)}
            placeholder={`Tambah ${MASTER_OPTION_LABELS[selectedCategory].toLowerCase()}...`}
            className="min-h-[42px] flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700 shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah
          </button>
        </form>

        {optionError && (
          <p role="alert" className="text-sm font-semibold text-rose-700">
            {optionError}
          </p>
        )}

        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {currentItems.map((item) => {
            const isEditing = editingOption?.oldLabel === item;
            return (
              <li
                key={item}
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm"
              >
                {isEditing ? (
                  <div className="flex flex-1 items-center gap-2">
                    <input
                      type="text"
                      aria-label={`Edit opsi ${item}`}
                      value={editingOption.draft}
                      onChange={(e) =>
                        setEditingOption({
                          ...editingOption,
                          draft: e.target.value,
                        })
                      }
                      className="min-h-[36px] flex-1 rounded-lg border border-teal-500 px-2.5 text-sm text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={handleSaveEditOption}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-teal-600 px-2.5 text-xs font-bold text-white hover:bg-teal-700"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Simpan
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingOption(null)}
                      className="inline-flex min-h-[34px] items-center rounded-lg border border-slate-300 px-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="font-medium text-slate-800">{item}</span>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Edit ${item}`}
                        onClick={() =>
                          setEditingOption({ oldLabel: item, draft: item })
                        }
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus ${item}`}
                        onClick={() => {
                          setOptionError('');
                          const res = onDeleteMasterOption(selectedCategory, item);
                          if (!res.ok) setOptionError(res.error ?? '');
                        }}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Hapus
                      </button>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Right: User Accounts CRUD */}
      <section aria-label="Manajemen Akun Pengguna" className="space-y-4 lg:col-span-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <UserCog className="h-4 w-4 text-teal-700" aria-hidden="true" />
              Akun Login Aplikasi ({accounts.length})
            </h3>
            <p className="text-sm text-slate-600">
              Tambah, ubah peran, reset password, atau nonaktifkan akun Admin &amp; Kader.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateAccount}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-sm font-bold text-white hover:bg-teal-700 shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Akun
          </button>
        </div>

        <div className="max-h-[420px] overflow-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-slate-700">
              <tr>
                <th className="px-3.5 py-2.5 font-semibold">Akun</th>
                <th className="px-3.5 py-2.5 font-semibold">Peran</th>
                <th className="px-3.5 py-2.5 font-semibold">Status</th>
                <th className="px-3.5 py-2.5 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {accounts.map((acc) => {
                const isSelf =
                  acc.username.toLowerCase() === currentUsername.toLowerCase();
                return (
                  <tr key={acc.id} className="hover:bg-slate-50/70">
                    <td className="px-3.5 py-3">
                      <span className="block font-bold text-slate-900">
                        {acc.displayName}
                      </span>
                      <span className="font-mono text-xs text-slate-500">
                        @{acc.username}
                        {isSelf ? ' (Sedang dipakai)' : ''}
                      </span>
                    </td>
                    <td className="px-3.5 py-3 text-xs font-bold text-slate-700 uppercase">
                      {acc.accountType}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap">
                      <span
                        className={`rounded-lg border px-2 py-0.5 text-xs font-bold ${
                          acc.aktif
                            ? 'border-teal-200 bg-teal-50 text-teal-800'
                            : 'border-slate-200 bg-slate-100 text-slate-600'
                        }`}
                      >
                        {acc.aktif ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-3.5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Edit akun ${acc.username}`}
                          onClick={() => openEditAccount(acc)}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={isSelf}
                          aria-label={`Hapus akun ${acc.username}`}
                          onClick={() => setConfirmDeleteAccount(acc)}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Account Add/Edit Modal */}
      {accountModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="acc-modal-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 sm:items-center sm:p-4"
        >
          <form
            onSubmit={handleSaveAccount}
            className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 id="acc-modal-title" className="text-lg font-bold text-slate-900">
                {accountModal.mode === 'create'
                  ? 'Tambah Akun Login Baru'
                  : `Edit Akun: ${accountModal.form.username}`}
              </h3>
              <button
                type="button"
                aria-label="Tutup form akun"
                onClick={() => setAccountModal(null)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="acc-username"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Username
                </label>
                <input
                  id="acc-username"
                  type="text"
                  required
                  value={accountModal.form.username}
                  onChange={(e) =>
                    setAccountModal({
                      ...accountModal,
                      form: { ...accountModal.form, username: e.target.value },
                    })
                  }
                  placeholder="Contoh: kader2"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="acc-display"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Nama Tampilan
                </label>
                <input
                  id="acc-display"
                  type="text"
                  required
                  value={accountModal.form.displayName}
                  onChange={(e) =>
                    setAccountModal({
                      ...accountModal,
                      form: { ...accountModal.form, displayName: e.target.value },
                    })
                  }
                  placeholder="Contoh: Kader Melati 2"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="acc-role"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Peran Pengguna
                </label>
                <select
                  id="acc-role"
                  value={accountModal.form.accountType}
                  onChange={(e) =>
                    setAccountModal({
                      ...accountModal,
                      form: {
                        ...accountModal.form,
                        accountType: e.target.value as UserRole,
                      },
                    })
                  }
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                >
                  <option value="kader">Kader Posyandu</option>
                  <option value="admin">Admin Promkes</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="acc-pass"
                  className="block text-sm font-semibold text-slate-800"
                >
                  {accountModal.mode === 'create'
                    ? 'Password'
                    : 'Password Baru (kosongkan jika tidak diubah)'}
                </label>
                <input
                  id="acc-pass"
                  type="password"
                  required={accountModal.mode === 'create'}
                  value={accountModal.form.password}
                  onChange={(e) =>
                    setAccountModal({
                      ...accountModal,
                      form: { ...accountModal.form, password: e.target.value },
                    })
                  }
                  placeholder="Minimal 4 karakter"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={accountModal.form.aktif}
                  onChange={(e) =>
                    setAccountModal({
                      ...accountModal,
                      form: { ...accountModal.form, aktif: e.target.checked },
                    })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-teal-600"
                />
                <span>Akun Aktif (bisa login)</span>
              </label>
            </div>

            {accountError && (
              <p role="alert" className="mt-3 text-sm font-semibold text-rose-700">
                {accountError}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setAccountModal(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSavingAccount}
                className="min-h-[44px] rounded-xl bg-teal-600 px-5 py-2 text-sm font-bold text-white hover:bg-teal-700 disabled:bg-teal-400"
              >
                {isSavingAccount ? 'Menyimpan...' : 'Simpan Akun'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Delete Account */}
      {confirmDeleteAccount && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="del-acc-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 id="del-acc-title" className="text-lg font-bold text-slate-900">
                  Hapus Akun &ldquo;{confirmDeleteAccount.username}&rdquo;?
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Pengguna dengan akun ini tidak akan bisa login lagi.
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteAccount(null)}
                className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = onDeleteAccount(confirmDeleteAccount.id);
                  if (!res.ok) setAccountError(res.error ?? '');
                  setConfirmDeleteAccount(null);
                }}
                className="min-h-[42px] rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700"
              >
                Ya, Hapus Akun
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

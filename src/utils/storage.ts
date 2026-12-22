import { INITIAL_SEED_STATE } from '../data/seedData';
import type { AppState } from '../types/posyandu';
import { normalizePenyuluhanDalamGedungFeature } from './adminFeatureLogic';
import type { AuthSession } from './authLogic';
import { mergeLoginPageConfig } from './loginConfigLogic';

const STORAGE_KEY = 'elapor_posyandu_ilp_state_v3';
const SESSION_KEY = 'elapor_posyandu_auth_session_v1';

export function loadAuthSession(): AuthSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (
      !parsed ||
      typeof parsed.username !== 'string' ||
      (parsed.accountType !== 'admin' && parsed.accountType !== 'kader')
    ) {
      return null;
    }
    return {
      username: parsed.username,
      accountType: parsed.accountType,
      displayName: parsed.displayName ?? parsed.username,
      signedInAt: parsed.signedInAt ?? '',
    };
  } catch {
    return null;
  }
}

export function saveAuthSession(session: AuthSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors
  }
}

export function clearAuthSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function loadAppState(): AppState {
  if (typeof window === 'undefined') {
    return INITIAL_SEED_STATE;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return INITIAL_SEED_STATE;
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (
      !parsed ||
      !Array.isArray(parsed.posyandus) ||
      !Array.isArray(parsed.hariBukaReports)
    ) {
      return INITIAL_SEED_STATE;
    }
    const safeRole =
      parsed.activeRole === 'admin' || parsed.activeRole === 'kader'
        ? parsed.activeRole
        : INITIAL_SEED_STATE.activeRole;

    const hasSavedKaders =
      Array.isArray(parsed.kaders) && parsed.kaders.length > 0;
    const resolvedKaders = hasSavedKaders
      ? parsed.kaders!
      : INITIAL_SEED_STATE.kaders;

    const kaderCountByPyd = resolvedKaders.reduce<Record<string, number>>(
      (acc, k) => {
        acc[k.posyanduId] = (acc[k.posyanduId] ?? 0) + 1;
        return acc;
      },
      {}
    );

    const SASARAN_CLEARED_KEY = 'elapor_sasaran_cleared_v1';
    const shouldClearSasaran =
      window.localStorage.getItem(SASARAN_CLEARED_KEY) !== 'true';

    const resolvedPosyandusBase = hasSavedKaders
      ? parsed.posyandus
      : parsed.posyandus.map((p) => ({
          ...p,
          jumlahKaderTerdaftar: kaderCountByPyd[p.id] ?? p.jumlahKaderTerdaftar,
        }));

    const resolvedPosyandus = shouldClearSasaran
      ? resolvedPosyandusBase.map((p) => ({
          ...p,
          defaultSasaran: {
            bayi_balita: 0,
            ibu_hamil: 0,
            remaja: 0,
            usia_produktif: 0,
            lansia: 0,
          },
        }))
      : resolvedPosyandusBase;

    if (shouldClearSasaran) {
      try {
        window.localStorage.setItem(SASARAN_CLEARED_KEY, 'true');
      } catch {
        // Ignore storage errors
      }
    }

    return {
      activeRole: safeRole,
      activePosyanduId:
        parsed.activePosyanduId ?? INITIAL_SEED_STATE.activePosyanduId,
      puskesmasSettings: parsed.puskesmasSettings
        ? { ...INITIAL_SEED_STATE.puskesmasSettings, ...parsed.puskesmasSettings }
        : INITIAL_SEED_STATE.puskesmasSettings,
      posyandus: resolvedPosyandus,
      kaders: resolvedKaders,
      hariBukaReports: parsed.hariBukaReports,
      kunjunganRumahReports: Array.isArray(parsed.kunjunganRumahReports)
        ? parsed.kunjunganRumahReports
        : INITIAL_SEED_STATE.kunjunganRumahReports,
      draftHariBuka: parsed.draftHariBuka ?? {},
      auditLogs: Array.isArray(parsed.auditLogs)
        ? parsed.auditLogs
        : INITIAL_SEED_STATE.auditLogs,
      masterOptions: parsed.masterOptions
        ? {
            topikPenyuluhan:
              Array.isArray(parsed.masterOptions.topikPenyuluhan) &&
              parsed.masterOptions.topikPenyuluhan.length > 0
                ? parsed.masterOptions.topikPenyuluhan
                : INITIAL_SEED_STATE.masterOptions.topikPenyuluhan,
            sumberDana:
              Array.isArray(parsed.masterOptions.sumberDana) &&
              parsed.masterOptions.sumberDana.length > 0
                ? parsed.masterOptions.sumberDana
                : INITIAL_SEED_STATE.masterOptions.sumberDana,
            tindakLanjut:
              Array.isArray(parsed.masterOptions.tindakLanjut) &&
              parsed.masterOptions.tindakLanjut.length > 0
                ? parsed.masterOptions.tindakLanjut
                : INITIAL_SEED_STATE.masterOptions.tindakLanjut,
            desaList:
              Array.isArray(parsed.masterOptions.desaList) &&
              parsed.masterOptions.desaList.length > 0
                ? parsed.masterOptions.desaList
                : INITIAL_SEED_STATE.masterOptions.desaList,
          }
        : INITIAL_SEED_STATE.masterOptions,
      builtinMenus: (() => {
        const savedMenus =
          Array.isArray(parsed.builtinMenus) && parsed.builtinMenus.length > 0
            ? [...parsed.builtinMenus]
            : [...INITIAL_SEED_STATE.builtinMenus];
        const hasPhs = savedMenus.some((m) => m.key === 'phs');
        if (!hasPhs) {
          const defaultPhs = INITIAL_SEED_STATE.builtinMenus.find(
            (m) => m.key === 'phs'
          );
          if (defaultPhs) {
            savedMenus.push({
              ...defaultPhs,
              order: savedMenus.length + 1,
            });
          }
        }
        return savedMenus;
      })(),
      customFeatures: (() => {
        const savedFeatures = Array.isArray(parsed.customFeatures)
          ? [...parsed.customFeatures]
          : [...INITIAL_SEED_STATE.customFeatures];
        const existingIds = new Set(savedFeatures.map((f) => f.id));
        const defaultIdsToBackfill = [
          'feat-penyuluhan-dalam-gedung',
          'feat-penyuluhan-luar-gedung',
          'feat-smd-mmd',
          'feat-germas',
        ];
        for (const id of defaultIdsToBackfill) {
          if (!existingIds.has(id)) {
            const seedFeature = INITIAL_SEED_STATE.customFeatures.find(
              (f) => f.id === id
            );
            if (seedFeature) {
              savedFeatures.push({
                ...seedFeature,
                urutan: savedFeatures.length + 1,
              });
            }
          }
        }
        const PDG_KLASTER_KEY = 'elapor_pdg_klaster_v1';
        const shouldMigratePdg =
          window.localStorage.getItem(PDG_KLASTER_KEY) !== 'true';
        if (shouldMigratePdg) {
          try {
            window.localStorage.setItem(PDG_KLASTER_KEY, 'true');
          } catch {
            // Ignore storage errors
          }
          return savedFeatures.map(normalizePenyuluhanDalamGedungFeature);
        }
        return savedFeatures;
      })(),
      accounts:
        Array.isArray(parsed.accounts) && parsed.accounts.length > 0
          ? parsed.accounts
          : INITIAL_SEED_STATE.accounts,
      phsRecords: Array.isArray(parsed.phsRecords)
        ? parsed.phsRecords
        : INITIAL_SEED_STATE.phsRecords,
      loginPageConfig: mergeLoginPageConfig(parsed.loginPageConfig),
    };
  } catch {
    return INITIAL_SEED_STATE;
  }
}

export function saveAppState(state: AppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetAppState(): AppState {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(STORAGE_KEY);
  }
  return INITIAL_SEED_STATE;
}

export function compressImageFile(file: File): Promise<{
  dataUrl: string;
  originalKb: number;
  compressedKb: number;
}> {
  return new Promise((resolve, reject) => {
    const originalKb = Math.max(1, Math.round(file.size / 1024));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung'));
      img.onload = () => {
        const maxWidth = 800;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetWidth = Math.round(img.width * scale);
        const targetHeight = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            dataUrl: String(reader.result),
            originalKb,
            compressedKb: originalKb,
          });
          return;
        }
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.72);
        const compressedKb = Math.max(
          1,
          Math.round((compressedDataUrl.length * 3) / 4 / 1024)
        );
        resolve({
          dataUrl: compressedDataUrl,
          originalKb,
          compressedKb,
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

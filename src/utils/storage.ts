import { INITIAL_SEED_STATE } from '../data/seedData';
import type { AppState } from '../types/posyandu';
import type { AuthSession } from './authLogic';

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

    const resolvedPosyandus = hasSavedKaders
      ? parsed.posyandus
      : parsed.posyandus.map((p) => ({
          ...p,
          jumlahKaderTerdaftar: kaderCountByPyd[p.id] ?? p.jumlahKaderTerdaftar,
        }));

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

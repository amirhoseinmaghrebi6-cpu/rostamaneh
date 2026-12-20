import { SaveData } from '../types/game';

const ENV_API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
const API_BASE = ENV_API_URL ? ENV_API_URL.replace(/\/+$/, '') : '';
const SESSION_KEY = 'rostamaneh_api_session_v1';

export const isCloudApiConfigured = Boolean(API_BASE && API_BASE.startsWith('http'));

export interface CloudUser {
  id: string;
  identifier: string;
  displayName: string;
}

interface StoredSession {
  token: string;
  user: CloudUser;
}

export interface LeaderboardRow {
  user_id: string;
  display_name: string;
  total_stars: number;
  highest_level: number;
  endless_best_wave: number;
}

export interface CloudResult {
  ok: boolean;
  message: string;
  user?: CloudUser;
  created?: boolean;
  restoredSave?: SaveData;
}

export function getStoredSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSession;
    return parsed?.token && parsed?.user ? parsed : null;
  } catch {
    return null;
  }
}

export function clearCloudSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {}
}

function saveSession(session: StoredSession): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {}
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  requireAuth = false
): Promise<{ ok: boolean; status: number; data?: T; error?: string }> {
  if (!isCloudApiConfigured) {
    return { ok: false, status: 0, error: 'سرور اختصاصی هنوز متصل نشده است.' };
  }
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  const session = getStoredSession();
  if (session?.token) {
    headers.Authorization = `Bearer ${session.token}`;
  } else if (requireAuth) {
    return { ok: false, status: 401, error: 'ابتدا وارد حساب ابری شوید.' };
  }

  try {
    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) {
      return { ok: false, status: res.status, error: data.error || 'خطای ارتباط با سرور' };
    }
    return { ok: true, status: res.status, data };
  } catch {
    return { ok: false, status: 0, error: 'سرور در دسترس نیست (حالت آفلاین فعال است).' };
  }
}

export async function signInOrRegister(
  identifier: string,
  pin: string,
  displayName: string
): Promise<CloudResult> {
  const res = await apiFetch<{ token: string; user: CloudUser; created: boolean }>(
    '/api/auth/session',
    {
      method: 'POST',
      body: JSON.stringify({ identifier, pin, displayName }),
    }
  );
  if (!res.ok || !res.data) {
    return { ok: false, message: res.error || 'خطا در ورود به حساب' };
  }
  saveSession({ token: res.data.token, user: res.data.user });
  return {
    ok: true,
    user: res.data.user,
    created: res.data.created,
    message: res.data.created
      ? 'حساب ابری جدید ساخته و متصل شد! ✨'
      : 'با موفقیت وارد حساب ابری شدید! ✨',
  };
}

export async function syncSaveToCloud(
  save: SaveData,
  displayName: string
): Promise<CloudResult> {
  const res = await apiFetch<{ ok: boolean; updatedAt: string }>(
    '/api/save',
    {
      method: 'PUT',
      body: JSON.stringify({ save, displayName }),
    },
    true
  );
  if (!res.ok) {
    return { ok: false, message: res.error || 'خطا در ارسال ذخیره' };
  }
  const session = getStoredSession();
  if (session) {
    saveSession({
      ...session,
      user: { ...session.user, displayName: displayName.trim() || session.user.displayName },
    });
  }
  return { ok: true, message: 'پیشرفت و رکورد با موفقیت روی سرور ایران ذخیره شد! ☁️' };
}

export async function pullSaveFromCloud(): Promise<CloudResult> {
  const res = await apiFetch<{ save: SaveData; updatedAt: string }>('/api/save', { method: 'GET' }, true);
  if (!res.ok || !res.data?.save) {
    return { ok: false, message: res.error || 'ذخیره‌ای روی سرور یافت نشد.' };
  }
  return {
    ok: true,
    message: 'ذخیرهٔ ابری با موفقیت بازیابی شد! ✅',
    restoredSave: res.data.save,
  };
}

export async function fetchLeaderboard(limit = 25): Promise<{
  online: boolean;
  rows: LeaderboardRow[];
}> {
  const res = await apiFetch<{ rows: LeaderboardRow[] }>(`/api/leaderboard?limit=${limit}`, {
    method: 'GET',
  });
  if (!res.ok || !res.data?.rows) {
    return { online: false, rows: [] };
  }
  return { online: true, rows: res.data.rows };
}

export async function verifyStorePurchase(
  store: 'cafebazaar' | 'myket',
  productSku: string,
  purchaseToken: string
): Promise<{
  ok: boolean;
  error?: string;
  granted?: {
    coins: number;
    noshdaru: number;
    simorghFeathers: number;
    unlockHeroId?: string;
    grantGearIds?: string[];
  };
}> {
  const res = await apiFetch<{
    verified: boolean;
    granted: {
      coins: number;
      noshdaru: number;
      simorghFeathers: number;
      unlockHeroId?: string;
      grantGearIds?: string[];
    };
  }>(
    '/api/purchases/verify',
    {
      method: 'POST',
      body: JSON.stringify({ store, productSku, purchaseToken }),
    },
    true
  );
  if (!res.ok || !res.data?.verified) {
    return { ok: false, error: res.error || 'تأیید خرید ناموفق بود' };
  }
  return { ok: true, granted: res.data.granted };
}

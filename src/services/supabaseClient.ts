import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { SaveData } from '../types/game';
import { getTotalStars } from './storage';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(
  SUPABASE_URL &&
    SUPABASE_KEY &&
    SUPABASE_URL.startsWith('http') &&
    !SUPABASE_URL.includes('YOUR_PROJECT_REF')
);

let clientInstance: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!clientInstance) {
    clientInstance = createClient(SUPABASE_URL!, SUPABASE_KEY!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
  }
  return clientInstance;
}

export interface LeaderboardRow {
  user_id: string;
  display_name: string;
  total_stars: number;
  highest_level: number;
  endless_best_wave: number;
}

export interface CloudSyncResult {
  ok: boolean;
  message: string;
  restoredSave?: SaveData;
}

export async function getCurrentCloudUser(): Promise<User | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data } = await sb.auth.getUser();
  return data.user ?? null;
}

export async function sendEmailOtp(email: string): Promise<CloudSyncResult> {
  const sb = getSupabase();
  if (!sb) {
    return {
      ok: false,
      message: 'سرور ابری هنوز پیکربندی نشده است (.env تنظیم نشده).',
    };
  }
  const { error } = await sb.auth.signInWithOtp({
    email: email.trim(),
    options: { shouldCreateUser: true },
  });
  if (error) {
    return { ok: false, message: error.message };
  }
  return {
    ok: true,
    message: 'کد تأیید به ایمیل شما ارسال شد.',
  };
}

export async function verifyEmailOtp(email: string, token: string): Promise<CloudSyncResult> {
  const sb = getSupabase();
  if (!sb) {
    return { ok: false, message: 'سرور ابری پیکربندی نشده است.' };
  }
  const { error } = await sb.auth.verifyOtp({
    email: email.trim(),
    token: token.trim(),
    type: 'email',
  });
  if (error) {
    return { ok: false, message: 'کد تأیید نامعتبر یا منقضی است.' };
  }
  return { ok: true, message: 'ورود به حساب ابری با موفقیت انجام شد! ✨' };
}

export async function signOutCloud(): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  await sb.auth.signOut();
}

export async function syncSaveToCloud(
  save: SaveData,
  displayName: string
): Promise<CloudSyncResult> {
  const sb = getSupabase();
  if (!sb) {
    return {
      ok: false,
      message: 'حالت آفلاین فعال است (اطلاعات روی دستگاه ذخیره شده).',
    };
  }
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) {
    return { ok: false, message: 'ابتدا از بخش تنظیمات وارد حساب ابری شوید.' };
  }

  const safeName = displayName.trim().slice(0, 32) || 'پهلوان گمنام';
  const totalStars = getTotalStars(save);

  const { error: saveErr } = await sb.from('player_saves').upsert({
    user_id: user.id,
    display_name: safeName,
    unlocked_level: save.unlockedLevel,
    total_stars: totalStars,
    coins: save.coins,
    gear_khan: save.gearKhan,
    noshdaru: save.noshdaru,
    simorgh_feathers: save.simorghFeathers,
    endless_best_wave: save.endlessBestWave,
    save_payload: save,
  });

  if (saveErr) {
    return { ok: false, message: `خطا در ذخیرهٔ ابری: ${saveErr.message}` };
  }

  await sb.from('leaderboard_entries').upsert({
    user_id: user.id,
    display_name: safeName,
    total_stars: totalStars,
    highest_level: save.unlockedLevel,
    endless_best_wave: save.endlessBestWave,
  });

  return { ok: true, message: 'پیشرفت و امتیاز با موفقیت در ابر ذخیره شد! ☁️' };
}

export async function pullSaveFromCloud(): Promise<CloudSyncResult> {
  const sb = getSupabase();
  if (!sb) {
    return { ok: false, message: 'سرور ابری پیکربندی نشده است.' };
  }
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) {
    return { ok: false, message: 'ابتدا وارد حساب ابری شوید.' };
  }

  const { data, error } = await sb
    .from('player_saves')
    .select('save_payload')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) {
    return { ok: false, message: error.message };
  }
  if (!data || !data.save_payload || typeof data.save_payload !== 'object') {
    return { ok: false, message: 'هیچ ذخیرهٔ ابری برای این حساب یافت نشد.' };
  }

  return {
    ok: true,
    message: 'ذخیرهٔ ابری با موفقیت بازیابی شد! ✅',
    restoredSave: data.save_payload as SaveData,
  };
}

export async function fetchLeaderboard(limit = 20): Promise<{
  online: boolean;
  rows: LeaderboardRow[];
}> {
  const sb = getSupabase();
  if (!sb) {
    return { online: false, rows: [] };
  }
  const { data, error } = await sb
    .from('leaderboard_entries')
    .select('user_id, display_name, total_stars, highest_level, endless_best_wave')
    .order('total_stars', { ascending: false })
    .order('endless_best_wave', { ascending: false })
    .order('highest_level', { ascending: false })
    .limit(limit);

  if (error || !data) {
    return { online: false, rows: [] };
  }
  return { online: true, rows: data as LeaderboardRow[] };
}

export async function verifyStorePurchase(
  store: 'cafebazaar' | 'myket',
  productSku: string,
  purchaseToken: string
): Promise<{ ok: boolean; error?: string; granted?: { coins: number; noshdaru: number; simorghFeathers: number } }> {
  const sb = getSupabase();
  if (!sb) {
    return { ok: false, error: 'Supabase not configured' };
  }
  const { data, error } = await sb.functions.invoke('verify-store-purchase', {
    body: { store, productSku, purchaseToken },
  });
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, granted: data?.granted };
}

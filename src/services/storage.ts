import { DEFAULT_EQUIPPED_GEAR } from '../game/armory';
import { getFreshDailyMissions } from '../game/missions';
import { SaveData } from '../types/game';

const STORAGE_KEY = 'haft_khan_rostam_save_v2';

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDefaultSave(): SaveData {
  return {
    unlockedLevel: 1,
    progress: {},
    coins: 200,
    ownedGear: Object.values(DEFAULT_EQUIPPED_GEAR),
    equippedGear: { ...DEFAULT_EQUIPPED_GEAR },
    ownedHeroes: ['rostam'],
    equippedHero: 'rostam',
    gearKhan: 1,
    gearDurability: {},
    khanWelcomeClaimed: [],
    noshdaru: 2,
    simorghFeathers: 2,
    dailyCompletedDate: null,
    endlessBestWave: 0,
    muted: false,
    musicMuted: false,
    seenKhanIntros: [],
    dailyMissions: getFreshDailyMissions(getTodayKey()),
    testMode: false,
  };
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const today = getTodayKey();
    if (!raw) return getDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const defaults = getDefaultSave();
    const owned = Array.isArray(parsed.ownedGear)
      ? Array.from(new Set([...defaults.ownedGear, ...parsed.ownedGear]))
      : defaults.ownedGear;
    const dailyMissions =
      parsed.dailyMissions && parsed.dailyMissions.date === today
        ? parsed.dailyMissions
        : getFreshDailyMissions(today);
    return {
      ...defaults,
      ...parsed,
      progress: parsed.progress || {},
      ownedGear: owned,
      equippedGear: {
        ...defaults.equippedGear,
        ...(parsed.equippedGear || {}),
      },
      seenKhanIntros: Array.isArray(parsed.seenKhanIntros) ? parsed.seenKhanIntros : [],
      ownedHeroes: Array.isArray(parsed.ownedHeroes) && parsed.ownedHeroes.length > 0
        ? Array.from(new Set(['rostam', ...parsed.ownedHeroes]))
        : ['rostam'],
      equippedHero: typeof parsed.equippedHero === 'string' ? parsed.equippedHero : 'rostam',
      gearDurability:
        parsed.gearDurability && typeof parsed.gearDurability === 'object' && !Array.isArray(parsed.gearDurability)
          ? parsed.gearDurability
          : {},
      khanWelcomeClaimed: Array.isArray(parsed.khanWelcomeClaimed)
        ? parsed.khanWelcomeClaimed.filter((n): n is number => typeof n === 'number')
        : [],
      dailyMissions,
      // Strictly disable Test Mode in production builds so real players cannot bypass levels!
      testMode: import.meta.env.PROD ? false : Boolean(parsed.testMode),
    };
  } catch {
    return getDefaultSave();
  }
}

export function persistSave(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function getTotalStars(data: SaveData): number {
  return Object.values(data.progress).reduce((sum, p) => sum + (p?.stars || 0), 0);
}

export function toPersianDigits(val: number | string): string {
  const map = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(val).replace(/\d/g, (ch) => map[Number(ch)]);
}

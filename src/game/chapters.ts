import { ChapterDef } from '../types/game';

export const TOTAL_KHANS = 7;
export const LEVELS_PER_KHAN = 15;
export const TOTAL_LEVELS = TOTAL_KHANS * LEVELS_PER_KHAN; // 105
export const TOTAL_STARS = TOTAL_LEVELS * 3; // 315

export const CHAPTERS: ChapterDef[] = [
  {
    id: 1,
    title: 'نبرد با شیرِ درنده',
    subtitle: 'خوان اول — شیرهای جهنده، خشمگین و کمین‌گر + تله‌های آتشین و متحرک',
    startLevel: 1,
    endLevel: 15,
    accent: '#fbbf24',
    secondary: '#f97316',
    bgTint: '#23150b',
    mechanicTag: 'اکشن و کمین',
    bossName: 'شیرِ غرّانِ بیشه',
  },
  {
    id: 2,
    title: 'بیابانِ بی‌آب و تشنگی',
    subtitle: 'خوان دوم — کماندارانِ سراب و برش تیرها در هوا',
    startLevel: 16,
    endLevel: 30,
    accent: '#f97316',
    secondary: '#ef4444',
    bgTint: '#261209',
    mechanicTag: 'برش تیر',
    bossName: 'سرابِ سوزان',
  },
  {
    id: 3,
    title: 'اژدهای خفته',
    subtitle: 'خوان سوم — نگهبانانِ سپردار؛ از پشت کمانه کن و ضربه بزن',
    startLevel: 31,
    endLevel: 45,
    accent: '#dc2626',
    secondary: '#fbbf24',
    bgTint: '#240b0b',
    mechanicTag: 'زره و سپر',
    bossName: 'اژدهای دمان',
  },
  {
    id: 4,
    title: 'زنِ جادوگر',
    subtitle: 'خوان چهارم — طلسم‌های پورتال، خط‌های آتشین و کلیدهای جادویی',
    startLevel: 46,
    endLevel: 60,
    accent: '#c084fc',
    secondary: '#f472b6',
    bgTint: '#1c0f24',
    mechanicTag: 'پورتال و طلسم',
    bossName: 'جادوگرِ فریبکار',
  },
  {
    id: 5,
    title: 'اولادِ دلیر',
    subtitle: 'خوان پنجم — کوزه‌های آتشزا و دیوارهای سنگی شکننده',
    startLevel: 61,
    endLevel: 75,
    accent: '#f59e0b',
    secondary: '#34d399',
    bgTint: '#1f1709',
    mechanicTag: 'آتش و تخریب',
    bossName: 'اولادِ جنگجو',
  },
  {
    id: 6,
    title: 'ارژنگِ دیو',
    subtitle: 'خوان ششم — محدودیت نَفَسِ قهرمان و تیراندازانِ دقیق',
    startLevel: 76,
    endLevel: 90,
    accent: '#ef4444',
    secondary: '#fb923c',
    bgTint: '#220b0e',
    mechanicTag: 'نَفَس محدود',
    bossName: 'ارژنگِ دیو',
  },
  {
    id: 7,
    title: 'دیوِ سپیدِ مازندران',
    subtitle: 'خوان هفتم — همزادِ سایه و آزمونِ نهایی رستمِ دستان',
    startLevel: 91,
    endLevel: 105,
    accent: '#e2e8f0',
    secondary: '#fbbf24',
    bgTint: '#12151f',
    mechanicTag: 'نبرد نهایی',
    bossName: 'دیوِ سپید',
  },
];

export function getChapterForLevel(levelId: number): ChapterDef {
  const clamped = Math.max(1, Math.min(TOTAL_LEVELS, levelId));
  const idx = Math.floor((clamped - 1) / LEVELS_PER_KHAN);
  return CHAPTERS[idx] || CHAPTERS[0];
}

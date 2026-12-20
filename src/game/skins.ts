import { BladeSkin } from '../types/game';

export const BLADE_SKINS: BladeSkin[] = [
  {
    id: 'rostam_mace',
    name: 'گرزِ گاوسار رستم',
    description: 'هالهٔ زرین و جرقه‌های آتشین پهلوانِ سیستان',
    price: 0,
    primary: '#fbbf24',
    secondary: '#ea580c',
    core: '#fffbeb',
    glow: 'rgba(251, 191, 36, 0.85)',
    particleColors: ['#fbbf24', '#f97316', '#fde047', '#fffbeb'],
  },
  {
    id: 'azargoshnasb_flame',
    name: 'شعلهٔ آذرگشسب',
    description: 'آتشِ مقدس با ردِ گداخته و انفجار اخگرها',
    price: 250,
    primary: '#f97316',
    secondary: '#dc2626',
    core: '#fff7ed',
    glow: 'rgba(249, 115, 22, 0.88)',
    particleColors: ['#f97316', '#ef4444', '#facc15', '#fff7ed'],
  },
  {
    id: 'sohrab_blade',
    name: 'تیغِ سهراب',
    description: 'درخشش تند و برندهٔ پولادِ دلیران',
    price: 450,
    primary: '#38bdf8',
    secondary: '#fbbf24',
    core: '#f0f9ff',
    glow: 'rgba(56, 189, 248, 0.82)',
    particleColors: ['#38bdf8', '#fbbf24', '#e0f2fe', '#ffffff'],
  },
  {
    id: 'esfandiar_steel',
    name: 'شمشیرِ اسفندیار',
    description: 'پولاد رویین‌تن با درخشش سرخِ شاهانه',
    price: 700,
    primary: '#ef4444',
    secondary: '#991b1b',
    core: '#ffe4e6',
    glow: 'rgba(239, 68, 68, 0.85)',
    particleColors: ['#ef4444', '#fb7185', '#fbbf24', '#ffffff'],
  },
  {
    id: 'simorgh_feather',
    name: 'پَرِ سیمرغ',
    description: 'فروغِ فیروزه‌ای و افسونِ پرندهٔ اسطوره‌ای',
    price: 1000,
    primary: '#14b8a6',
    secondary: '#34d399',
    core: '#f0fdfa',
    glow: 'rgba(20, 184, 166, 0.85)',
    particleColors: ['#14b8a6', '#5eead4', '#fbbf24', '#ffffff'],
  },
  {
    id: 'farr_izadi',
    name: 'فَرِّ ایزدی',
    description: 'نورِ جاودان و طلایی مخصوص فاتحان هفت‌خوان',
    price: 1500,
    primary: '#fde047',
    secondary: '#d97706',
    core: '#ffffff',
    glow: 'rgba(253, 224, 71, 0.92)',
    particleColors: ['#fde047', '#fbbf24', '#f97316', '#ffffff'],
  },
];

export function getSkinById(id: string): BladeSkin {
  return BLADE_SKINS.find((s) => s.id === id) || BLADE_SKINS[0];
}

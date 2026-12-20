import { EquippedGear, GearItem, GearSlot, LoadoutStats } from '../types/game';
import { getHeroById } from './heroes';

export const GEAR_SLOTS: { id: GearSlot; label: string; icon: string }[] = [
  { id: 'weapon', label: 'سلاح', icon: '⚔️' },
  { id: 'shield', label: 'سپر', icon: '🛡️' },
  { id: 'helmet', label: 'کلاه‌خود', icon: '👑' },
  { id: 'armor', label: 'زره', icon: '🦺' },
  { id: 'boots', label: 'رخش', icon: '🐎' },
];

export const GEAR_ITEMS: GearItem[] = [
  // ===== WEAPONS (3) =====
  {
    id: 'mace_base',
    slot: 'weapon',
    name: 'گرزِ گاوسار',
    icon: '🔨',
    tier: 1,
    price: 0,
    description: 'سلاح پایهٔ پهلوان؛ متعادل و مطمئن برای شروع هفت‌خوان.',
    statBadges: ['آسیب عادی', 'هاله زرین'],
    primary: '#fbbf24',
    secondary: '#ea580c',
    core: '#fffbeb',
    glow: 'rgba(251, 191, 36, 0.85)',
    particleColors: ['#fbbf24', '#f97316', '#fde047', '#fffbeb'],
    effects: { bossDamage: 1, breaksShields: false },
  },
  {
    id: 'blade_azar',
    slot: 'weapon',
    name: 'تیغِ آذرگشسب',
    icon: '🔥',
    tier: 2,
    price: 350,
    description: 'تیغ آتشین که مستقیم از سپر دشمنان عبور می‌کند و آن را می‌شکند!',
    statBadges: ['سپرشکن', 'هاله آتشین'],
    recommendedKhans: [3, 5, 7],
    primary: '#f97316',
    secondary: '#dc2626',
    core: '#fff7ed',
    glow: 'rgba(249, 115, 22, 0.9)',
    particleColors: ['#f97316', '#ef4444', '#facc15', '#fff7ed'],
    effects: { bossDamage: 1, breaksShields: true },
  },
  {
    id: 'sword_esfandiar',
    slot: 'weapon',
    name: 'شمشیرِ اسفندیار',
    icon: '⚔️',
    tier: 3,
    price: 900,
    description: 'پولاد رویین‌تن؛ سپرها را در هم می‌شکند و ۲ برابر به سردسته‌های خوان آسیب می‌زند!',
    statBadges: ['سپرشکن', '۲× آسیب سردسته'],
    recommendedKhans: [1, 3, 6, 7],
    primary: '#ef4444',
    secondary: '#fbbf24',
    core: '#ffffff',
    glow: 'rgba(239, 68, 68, 0.9)',
    particleColors: ['#ef4444', '#fbbf24', '#fef08a', '#ffffff'],
    effects: { bossDamage: 2, breaksShields: true },
  },

  // ===== SHIELDS (3) =====
  {
    id: 'shield_none',
    slot: 'shield',
    name: 'بدون سپر',
    icon: '➖',
    tier: 1,
    price: 0,
    description: 'مبارزه فقط با مهارت و چابکی؛ هیچ ضربه‌ای را جذب نمی‌کند.',
    statBadges: ['دفاع ۰'],
    primary: '#94a3b8',
    secondary: '#475569',
    core: '#f8fafc',
    glow: 'rgba(148, 163, 184, 0.4)',
    particleColors: ['#cbd5e1'],
    effects: { shieldCharges: 0 },
  },
  {
    id: 'shield_bronze',
    slot: 'shield',
    name: 'سپرِ برنزی',
    icon: '🛡️',
    tier: 2,
    price: 300,
    description: 'در هر مرحله ۱ تیر، لیزر یا برخورد همزاد سایه را کاملاً دفع می‌کند.',
    statBadges: ['جذب ۱ ضربه'],
    recommendedKhans: [2, 4, 6],
    primary: '#f59e0b',
    secondary: '#92400e',
    core: '#fef3c7',
    glow: 'rgba(245, 158, 11, 0.8)',
    particleColors: ['#fbbf24', '#fcd34d'],
    effects: { shieldCharges: 1 },
  },
  {
    id: 'shield_rooyin',
    slot: 'shield',
    name: 'سپرِ رویین‌تن',
    icon: '🔰',
    tier: 3,
    price: 800,
    description: 'سپر افسانه‌ای؛ ۲ ضربهٔ مرگبار در هر مرحله را خنثی می‌کند!',
    statBadges: ['جذب ۲ ضربه'],
    recommendedKhans: [4, 6, 7],
    primary: '#38bdf8',
    secondary: '#0284c7',
    core: '#f0f9ff',
    glow: 'rgba(56, 189, 248, 0.88)',
    particleColors: ['#38bdf8', '#bae6fd', '#fbbf24'],
    effects: { shieldCharges: 2 },
  },

  // ===== HELMETS (3) =====
  {
    id: 'helm_base',
    slot: 'helmet',
    name: 'کلاه‌خودِ چرمی',
    icon: '🪖',
    tier: 1,
    price: 0,
    description: 'پیش‌نمایش ۳ کمانه و ظرفیت پایهٔ نَفَس در زمان آهسته.',
    statBadges: ['۳ کمانه دید'],
    primary: '#a16207',
    secondary: '#713f12',
    core: '#fef3c7',
    glow: 'rgba(161, 98, 7, 0.5)',
    particleColors: ['#d97706'],
    effects: { previewBounces: 3, slowMoBonus: 1 },
  },
  {
    id: 'helm_horned',
    slot: 'helmet',
    name: 'تاجِ شاخ‌دار',
    icon: '👑',
    tier: 2,
    price: 320,
    description: 'نشانه‌گیری تا ۴ کمانه و ۴۰٪ انرژی نَفَس بیشتر در خوان‌های سخت!',
    statBadges: ['۴ کمانه دید', '+۴۰٪ نَفَس'],
    recommendedKhans: [1, 4, 6],
    primary: '#eab308',
    secondary: '#a16207',
    core: '#fef9c3',
    glow: 'rgba(234, 179, 8, 0.82)',
    particleColors: ['#fde047', '#f59e0b'],
    effects: { previewBounces: 4, slowMoBonus: 1.4 },
  },
  {
    id: 'helm_simorgh',
    slot: 'helmet',
    name: 'کلاه‌خودِ سیمرغ',
    icon: '🦅',
    tier: 3,
    price: 750,
    description: 'بینش اسطوره‌ای: ۵ کمانهٔ کامل در پیش‌نمایش + ۹۰٪ نَفَس بیشتر!',
    statBadges: ['۵ کمانه دید', '+۹۰٪ نَفَس'],
    recommendedKhans: [6, 7],
    primary: '#14b8a6',
    secondary: '#fbbf24',
    core: '#f0fdfa',
    glow: 'rgba(20, 184, 166, 0.88)',
    particleColors: ['#2dd4bf', '#fbbf24', '#ffffff'],
    effects: { previewBounces: 5, slowMoBonus: 1.9 },
  },

  // ===== ARMOR (3) =====
  {
    id: 'armor_base',
    slot: 'armor',
    name: 'جوشنِ ساده',
    icon: '🥋',
    tier: 1,
    price: 0,
    description: 'تعداد برش‌های استاندارد هر مرحله بدون پاداش اضافی.',
    statBadges: ['برش پایه'],
    primary: '#9a3412',
    secondary: '#7c2d12',
    core: '#ffedd5',
    glow: 'rgba(154, 52, 18, 0.45)',
    particleColors: ['#ea580c'],
    effects: { extraMoves: 0, blastRadiusBonus: 0 },
  },
  {
    id: 'armor_steel',
    slot: 'armor',
    name: 'جوشنِ پولادین',
    icon: '🦺',
    tier: 2,
    price: 380,
    description: 'در شروع هر مرحله +۱ برش مجاز اضافی به رستم می‌دهد.',
    statBadges: ['+۱ برش مجاز'],
    recommendedKhans: [1, 2, 5, 6],
    primary: '#94a3b8',
    secondary: '#fbbf24',
    core: '#f8fafc',
    glow: 'rgba(203, 213, 225, 0.8)',
    particleColors: ['#e2e8f0', '#fbbf24'],
    effects: { extraMoves: 1, blastRadiusBonus: 12 },
  },
  {
    id: 'armor_babr',
    slot: 'armor',
    name: 'ببرِ بیانِ اصیل',
    icon: '🐅',
    tier: 3,
    price: 950,
    description: 'جامهٔ افسانه‌ای رستم: +۲ برش مجاز در هر مرحله + انفجار بزرگ‌تر!',
    statBadges: ['+۲ برش مجاز', '+۲۸ شعاع انفجار'],
    recommendedKhans: [5, 6, 7],
    primary: '#f59e0b',
    secondary: '#1c1917',
    core: '#fef3c7',
    glow: 'rgba(245, 158, 11, 0.9)',
    particleColors: ['#fbbf24', '#f97316', '#fde047'],
    effects: { extraMoves: 2, blastRadiusBonus: 28 },
  },

  // ===== BOOTS / RAKHSH (3) =====
  {
    id: 'boots_base',
    slot: 'boots',
    name: 'چکمهٔ رزم',
    icon: '🥾',
    tier: 1,
    price: 0,
    description: 'سرعت و تعداد کمانهٔ استاندارد در هر یورش.',
    statBadges: ['۴ کمانه پرتاب'],
    primary: '#78350f',
    secondary: '#451a03',
    core: '#fef3c7',
    glow: 'rgba(120, 53, 15, 0.45)',
    particleColors: ['#d97706'],
    effects: { extraDashBounces: 0, dashDurationMult: 1 },
  },
  {
    id: 'boots_wind',
    slot: 'boots',
    name: 'چکمهٔ بادپا',
    icon: '💨',
    tier: 2,
    price: 340,
    description: '+۱ کمانه بیشتر و ۱۵٪ طول یورش بلندتر برای کمبوهای پیاپی.',
    statBadges: ['+۱ کمانه یورش', '+۱۵٪ طول'],
    recommendedKhans: [1, 3, 4],
    primary: '#38bdf8',
    secondary: '#0369a1',
    core: '#e0f2fe',
    glow: 'rgba(56, 189, 248, 0.8)',
    particleColors: ['#7dd3fc', '#ffffff'],
    effects: { extraDashBounces: 1, dashDurationMult: 1.15 },
  },
  {
    id: 'boots_rakhsh',
    slot: 'boots',
    name: 'نعلِ رخش',
    icon: '🐎',
    tier: 3,
    price: 850,
    description: 'توان رخشِ تیزرو: +۲ کمانه بیشتر و ۲۵٪ طول یورش بلندتر!',
    statBadges: ['+۲ کمانه یورش', '+۲۵٪ طول'],
    recommendedKhans: [4, 7],
    primary: '#a855f7',
    secondary: '#fbbf24',
    core: '#faf5ff',
    glow: 'rgba(168, 85, 247, 0.86)',
    particleColors: ['#c084fc', '#fbbf24', '#ffffff'],
    effects: { extraDashBounces: 2, dashDurationMult: 1.25 },
  },
];

export const DEFAULT_EQUIPPED_GEAR: EquippedGear = {
  weapon: 'mace_base',
  shield: 'shield_none',
  helmet: 'helm_base',
  armor: 'armor_base',
  boots: 'boots_base',
};

export const CONSUMABLES = [
  {
    id: 'noshdaru' as const,
    name: 'نوشدارو (احیا)',
    icon: '🧪',
    price: 90,
    description: 'پس از شکست احیا شو و +۲ برش اضافی در همان لحظه بگیر!',
  },
  {
    id: 'simorgh_feather' as const,
    name: 'پَرِ سیمرغ (راهنما)',
    icon: '🪶',
    price: 60,
    description: 'خط مسیر طلایی را در مراحل سخت نمایان می‌کند.',
  },
];

export function getGearById(id: string): GearItem | undefined {
  return GEAR_ITEMS.find((g) => g.id === id);
}

export function getGearBySlot(slot: GearSlot): GearItem[] {
  return GEAR_ITEMS.filter((g) => g.slot === slot);
}

/** Unlimited durability (0) for base Tier 1 gear; 10 battles for Tier 2; 15 battles for Tier 3. */
export function getGearMaxDurability(item: GearItem): number {
  if (item.tier === 1) return 0;
  return item.tier === 2 ? 10 : 15;
}

/** Cheap 25% repair/recharge coin price for worn Tier 2/3 gear. */
export function getGearRepairPrice(item: GearItem): number {
  return Math.max(35, Math.round(item.price * 0.25));
}

export function computeLoadoutStats(equipped: EquippedGear, heroId = 'rostam'): LoadoutStats {
  const hero = getHeroById(heroId);
  const weapon = getGearById(equipped.weapon) || getGearBySlot('weapon')[0];
  const shield = getGearById(equipped.shield) || getGearBySlot('shield')[0];
  const helmet = getGearById(equipped.helmet) || getGearBySlot('helmet')[0];
  const armor = getGearById(equipped.armor) || getGearBySlot('armor')[0];
  const boots = getGearById(equipped.boots) || getGearBySlot('boots')[0];

  return {
    heroId: hero.id,
    maxHp: hero.bonuses.maxHp,
    damageReduction: hero.bonuses.damageReduction || 0,
    primary: weapon.id === 'mace_base' ? hero.primary : weapon.primary,
    secondary: weapon.id === 'mace_base' ? hero.secondary : weapon.secondary,
    core: weapon.core,
    glow: weapon.id === 'mace_base' ? hero.glow : weapon.glow,
    particleColors: weapon.particleColors,
    breaksShields: Boolean(weapon.effects.breaksShields || hero.bonuses.breaksShields),
    bossDamage: weapon.effects.bossDamage || 1,
    shieldCharges: (shield.effects.shieldCharges || 0) + (hero.bonuses.shieldCharges || 0),
    previewBounces: helmet.effects.previewBounces || 3,
    slowMoBonus: (helmet.effects.slowMoBonus || 1) * (hero.bonuses.slowMoBonus || 1),
    extraMoves: (armor.effects.extraMoves || 0) + (hero.bonuses.extraMoves || 0),
    blastRadiusBonus: armor.effects.blastRadiusBonus || 0,
    extraDashBounces: (boots.effects.extraDashBounces || 0) + (hero.bonuses.extraDashBounces || 0),
    dashDurationMult: (boots.effects.dashDurationMult || 1) * (hero.bonuses.dashDurationMult || 1),
  };
}

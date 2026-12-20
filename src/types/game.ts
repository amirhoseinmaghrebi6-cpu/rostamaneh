export interface Vec2 {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  /** If true, touching this wall with Rostam is lethal (red spiked wall) */
  lethal?: boolean;
}

export interface MovingWallDef {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  w: number;
  h: number;
  speed: number;
  phase?: number;
  lethal?: boolean;
}

export interface FirePitDef {
  id: string;
  x: number;
  y: number;
  radius: number;
}

export type EnemyType =
  | 'grunt'
  | 'pouncer'
  | 'brute'
  | 'charger'
  | 'shooter'
  | 'shield'
  | 'sniper'
  | 'bomber'
  | 'boss';

export interface EnemyDef {
  id: string;
  type: EnemyType;
  x: number;
  y: number;
  angle?: number;
  hp?: number;
  shieldSpin?: number;
  patrol?: Vec2[];
  fireRate?: number;
}

export interface PortalPair {
  id: string;
  a: Vec2;
  b: Vec2;
  color: string;
}

export interface LaserDef {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  pulsing?: boolean;
  cycle?: number;
  phase?: number;
  switchId?: string;
}

export interface SwitchDef {
  id: string;
  x: number;
  y: number;
  color: string;
}

export interface BarrelDef {
  id: string;
  x: number;
  y: number;
  radius: number;
}

export interface GlassWallDef extends Rect {
  id: string;
}

export interface ChapterDef {
  id: number;
  title: string;
  subtitle: string;
  startLevel: number;
  endLevel: number;
  accent: string;
  secondary: string;
  bgTint: string;
  mechanicTag: string;
  bossName: string;
}

export interface LevelData {
  id: number;
  chapter: number;
  title: string;
  isBoss: boolean;
  bossName?: string;
  playerStart: Vec2;
  walls: Rect[];
  movingWalls?: MovingWallDef[];
  firePits?: FirePitDef[];
  glassWalls: GlassWallDef[];
  enemies: EnemyDef[];
  portals: PortalPair[];
  lasers: LaserDef[];
  switches: SwitchDef[];
  barrels: BarrelDef[];
  slowMoLimit: number;
  hasShadowClone: boolean;
  parMoves: number;
  maxMoves: number;
  parTime: number;
  hintDir?: Vec2;
  tip?: string;
  rewardCoins: number;
}

export interface LevelProgress {
  stars: number;
  bestTime: number;
  bestMoves: number;
}

export interface BladeSkin {
  id: string;
  name: string;
  description: string;
  price: number;
  primary: string;
  secondary: string;
  core: string;
  glow: string;
  particleColors: string[];
}

export type GearSlot = 'weapon' | 'shield' | 'helmet' | 'armor' | 'boots';

export interface GearItem {
  id: string;
  slot: GearSlot;
  name: string;
  icon: string;
  tier: 1 | 2 | 3;
  price: number;
  description: string;
  statBadges: string[];
  recommendedKhans?: number[];
  primary: string;
  secondary: string;
  core: string;
  glow: string;
  particleColors: string[];
  effects: {
    breaksShields?: boolean;
    bossDamage?: number;
    shieldCharges?: number;
    previewBounces?: number;
    slowMoBonus?: number;
    extraMoves?: number;
    blastRadiusBonus?: number;
    extraDashBounces?: number;
    dashDurationMult?: number;
  };
}

export interface EquippedGear {
  weapon: string;
  shield: string;
  helmet: string;
  armor: string;
  boots: string;
}

export interface HeroDef {
  id: string;
  name: string;
  title: string;
  price: number;
  portraitUrl: string;
  description: string;
  statBadges: string[];
  primary: string;
  secondary: string;
  glow: string;
  bonuses: {
    maxHp: number;
    damageReduction?: number;
    shieldCharges?: number;
    extraMoves?: number;
    extraDashBounces?: number;
    dashDurationMult?: number;
    slowMoBonus?: number;
    breaksShields?: boolean;
  };
}

export interface LoadoutStats {
  heroId: string;
  maxHp: number;
  damageReduction: number;
  primary: string;
  secondary: string;
  core: string;
  glow: string;
  particleColors: string[];
  breaksShields: boolean;
  bossDamage: number;
  shieldCharges: number;
  previewBounces: number;
  slowMoBonus: number;
  extraMoves: number;
  blastRadiusBonus: number;
  extraDashBounces: number;
  dashDurationMult: number;
}

export interface DailyMissionState {
  date: string;
  wins: number;
  combos: number;
  kills: number;
  claimed: string[];
}

export interface SaveData {
  unlockedLevel: number;
  progress: Record<number, LevelProgress>;
  coins: number;
  ownedGear: string[];
  equippedGear: EquippedGear;
  ownedHeroes: string[];
  equippedHero: string;
  /** The Khan (1-7) that currently owned non-base gear belongs to */
  gearKhan: number;
  /** Remaining battle durability for owned Tier 2/3 gear items */
  gearDurability: Record<string, number>;
  /** Khan IDs where the one-time Khan welcome micro-offer has been claimed */
  khanWelcomeClaimed: number[];
  noshdaru: number;
  simorghFeathers: number;
  dailyCompletedDate: string | null;
  endlessBestWave: number;
  muted: boolean;
  musicMuted: boolean;
  seenKhanIntros: number[];
  dailyMissions: DailyMissionState;
  testMode: boolean;
}

export type GameMode = 'campaign' | 'daily' | 'endless';

export type Screen = 'home' | 'chapters' | 'game';

export type StoreProductSku =
  | 'rescue_pack'
  | 'khan_welcome_pack'
  | 'coins_small'
  | 'coins_medium'
  | 'coins_mega'
  | 'hero_pack'
  | 'hero_unlock_esfandiar'
  | 'hero_unlock_zal'
  | 'khan_armory_chest';

export interface HudSnapshot {
  status: 'playing' | 'won' | 'lost';
  moves: number;
  parMoves: number;
  maxMoves: number;
  movesLeft: number;
  shieldCharges: number;
  shieldMax: number;
  playerHp: number;
  playerMaxHp: number;
  elapsed: number;
  parTime: number;
  enemiesLeft: number;
  enemiesTotal: number;
  slowMoRatio: number;
  slowMoLimited: boolean;
  bossHp: number;
  bossMaxHp: number;
  bossName?: string;
  revivedOnce: boolean;
  hintUsed: boolean;
  comboMax: number;
  earnedStars: number;
  earnedCoins: number;
  lostReason: string;
  isFirstTimeWin: boolean;
}

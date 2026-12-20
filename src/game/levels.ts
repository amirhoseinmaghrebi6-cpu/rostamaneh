import {
  BarrelDef,
  EnemyDef,
  EnemyType,
  GlassWallDef,
  LaserDef,
  LevelData,
  PortalPair,
  Rect,
  SwitchDef,
  Vec2,
} from '../types/game';
import { getChapterForLevel, LEVELS_PER_KHAN, TOTAL_LEVELS } from './chapters';
import { createKhan2To7Level } from './khans2to7';

export const ARENA_W = 360;
export const ARENA_H = 640;
export const WALL_PAD = 18;
export const INNER_LEFT = WALL_PAD;
export const INNER_RIGHT = ARENA_W - WALL_PAD;
export const INNER_TOP = WALL_PAD;
export const INNER_BOTTOM = ARENA_H - WALL_PAD;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function toFaDigits(v: number | string): string {
  const map = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(v).replace(/\d/g, (ch) => map[Number(ch)]);
}

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}

function pointInRect(x: number, y: number, r: Rect, margin: number): boolean {
  return x >= r.x - margin && x <= r.x + r.w + margin && y >= r.y - margin && y <= r.y + r.h + margin;
}

function pointToSegmentDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function isPosFree(
  x: number,
  y: number,
  radius: number,
  walls: Rect[],
  glassWalls: GlassWallDef[],
  occupied: Vec2[],
  minSep: number,
  playerStart?: Vec2,
  minPlayerDist = 95
): boolean {
  if (
    x < INNER_LEFT + radius + 8 ||
    x > INNER_RIGHT - radius - 8 ||
    y < INNER_TOP + radius + 8 ||
    y > INNER_BOTTOM - radius - 8
  ) {
    return false;
  }
  for (const w of walls) {
    if (pointInRect(x, y, w, radius + 4)) return false;
  }
  for (const g of glassWalls) {
    if (pointInRect(x, y, g, radius + 4)) return false;
  }
  for (const o of occupied) {
    if (dist(x, y, o.x, o.y) < minSep) return false;
  }
  if (playerStart && dist(x, y, playerStart.x, playerStart.y) < minPlayerDist) {
    return false;
  }
  return true;
}

const WALL_TEMPLATES: Rect[][] = [
  [],
  [{ x: 112, y: 310, w: 136, h: 24 }],
  [
    { x: 24, y: 268, w: 86, h: 28 },
    { x: 250, y: 362, w: 86, h: 28 },
  ],
  [{ x: 152, y: 270, w: 56, h: 96 }],
  [
    { x: 88, y: 224, w: 46, h: 66 },
    { x: 226, y: 350, w: 46, h: 66 },
  ],
  [
    { x: 64, y: 175, w: 78, h: 26 },
    { x: 218, y: 432, w: 78, h: 26 },
  ],
  [
    { x: 82, y: 240, w: 38, h: 34 },
    { x: 240, y: 240, w: 38, h: 34 },
    { x: 82, y: 380, w: 38, h: 34 },
    { x: 240, y: 380, w: 38, h: 34 },
  ],
  [
    { x: 18, y: 312, w: 108, h: 26 },
    { x: 234, y: 312, w: 108, h: 26 },
  ],
  [
    { x: 112, y: 225, w: 26, h: 184 },
    { x: 222, y: 225, w: 26, h: 184 },
  ],
  [
    { x: 18, y: 222, w: 146, h: 26 },
    { x: 196, y: 388, w: 146, h: 26 },
  ],
  [
    { x: 120, y: 306, w: 120, h: 26 },
    { x: 167, y: 240, w: 26, h: 160 },
  ],
  [
    { x: 88, y: 185, w: 184, h: 26 },
    { x: 88, y: 426, w: 184, h: 26 },
  ],
];

const PLAYER_SPAWNS: Vec2[] = [
  { x: 180, y: 544 },
  { x: 78, y: 544 },
  { x: 282, y: 544 },
  { x: 180, y: 556 },
  { x: 92, y: 528 },
  { x: 268, y: 528 },
];

/**
 * 15 Completely Distinct Handcrafted Set-Piece Stages for Khan 1 (نبرد با شیرِ درنده)
 * Levels 1-5: Smooth engaging onboarding introducing ricochet, chain blast, fire pit & pouncing lion
 * Levels 6-14: Moving gates, lethal spiked walls, enraged 2-HP brutes, meteor chargers, tight slashes
 * Level 15: 2-Phase Boss Fight (شیرِ غرّانِ بیشه)
 */
function createKhan1Level(id: number): LevelData | null {
  switch (id) {
    case 1:
      return {
        id: 1,
        chapter: 1,
        title: 'بیشهٔ شیران',
        isBoss: false,
        playerStart: { x: 180, y: 538 },
        walls: [
          { x: 56, y: 274, w: 78, h: 34 },
          { x: 226, y: 358, w: 78, h: 34 },
        ],
        glassWalls: [],
        enemies: [
          { id: 'k1_1a', type: 'grunt', x: 180, y: 148 },
          { id: 'k1_1b', type: 'grunt', x: 92, y: 198 },
          { id: 'k1_1c', type: 'grunt', x: 266, y: 238 },
        ],
        portals: [],
        lasers: [],
        switches: [],
        barrels: [],
        slowMoLimit: 0,
        hasShadowClone: false,
        parMoves: 2,
        maxMoves: 4,
        parTime: 6.5,
        hintDir: { x: -0.42, y: -0.91 },
        tip: 'بکش و رها کن! با کمانه از دیوارها هر ۳ شیر را در هم بشکن.',
        rewardCoins: 8,
      };

    case 2:
      return {
        id: 2,
        chapter: 1,
        title: 'کمانهٔ دوتایی',
        isBoss: false,
        playerStart: { x: 76, y: 538 },
        walls: [{ x: 18, y: 300, w: 182, h: 28 }],
        glassWalls: [],
        enemies: [
          { id: 'k1_2a', type: 'grunt', x: 276, y: 268 },
          { id: 'k1_2b', type: 'grunt', x: 112, y: 176 },
        ],
        portals: [],
        lasers: [],
        switches: [],
        barrels: [],
        slowMoLimit: 0,
        hasShadowClone: false,
        parMoves: 1,
        maxMoves: 3,
        parTime: 5.0,
        hintDir: { x: 0.64, y: -0.77 },
        tip: 'از شکاف سمت راست وارد شو و از دیوار بالا به شیر دوم کمانه بزن!',
        rewardCoins: 8,
      };

    case 3:
      return {
        id: 3,
        chapter: 1,
        title: 'کمینِ مثلثی',
        isBoss: false,
        playerStart: { x: 180, y: 544 },
        walls: [{ x: 136, y: 356, w: 88, h: 26 }],
        glassWalls: [],
        enemies: [
          { id: 'k1_3a', type: 'grunt', x: 118, y: 215 },
          { id: 'k1_3b', type: 'grunt', x: 242, y: 215 },
          { id: 'k1_3c', type: 'grunt', x: 180, y: 138 },
        ],
        portals: [],
        lasers: [],
        switches: [],
        barrels: [{ id: 'k1_b3', x: 180, y: 222, radius: 15 }],
        slowMoLimit: 0,
        hasShadowClone: false,
        parMoves: 1,
        maxMoves: 3,
        parTime: 4.5,
        hintDir: { x: -0.76, y: -0.65 },
        tip: 'کوزهٔ آتشزا را بترکان تا هر ۳ شیر در یک انفجار بسوزند!',
        rewardCoins: 9,
      };

    case 4:
      return {
        id: 4,
        chapter: 1,
        title: 'گودالِ آتش',
        isBoss: false,
        playerStart: { x: 180, y: 544 },
        walls: [
          { x: 18, y: 256, w: 72, h: 26 },
          { x: 270, y: 256, w: 72, h: 26 },
        ],
        firePits: [{ id: 'fp_4a', x: 180, y: 300, radius: 44 }],
        glassWalls: [],
        enemies: [
          { id: 'k1_4a', type: 'grunt', x: 86, y: 168 },
          { id: 'k1_4b', type: 'grunt', x: 274, y: 168 },
          { id: 'k1_4c', type: 'grunt', x: 180, y: 136 },
        ],
        portals: [],
        lasers: [],
        switches: [],
        barrels: [],
        slowMoLimit: 0,
        hasShadowClone: false,
        parMoves: 2,
        maxMoves: 4,
        parTime: 6.5,
        hintDir: { x: -0.45, y: -0.89 },
        tip: 'مراقب گودالِ آتش وسط میدان باش! برخورد با آن کشنده است.',
        rewardCoins: 9,
      };

    case 5:
      return {
        id: 5,
        chapter: 1,
        title: 'شیرِ جهنده!',
        isBoss: false,
        playerStart: { x: 180, y: 544 },
        walls: [{ x: 120, y: 332, w: 120, h: 24 }],
        firePits: [{ id: 'fp_5a', x: 64, y: 332, radius: 28 }],
        glassWalls: [],
        enemies: [
          { id: 'k1_5a', type: 'pouncer', x: 180, y: 188, fireRate: 2.3 },
          { id: 'k1_5b', type: 'grunt', x: 96, y: 150 },
          { id: 'k1_5c', type: 'grunt', x: 268, y: 150 },
        ],
        portals: [],
        lasers: [],
        switches: [],
        barrels: [],
        slowMoLimit: 0,
        hasShadowClone: false,
        parMoves: 2,
        maxMoves: 4,
        parTime: 6.5,
        hintDir: { x: 0.45, y: -0.89 },
        tip: 'شیرِ جهنده به سمتت می‌پرد! پیش از پرش، از پهلو او را بزن.',
        rewardCoins: 10,
      };

    case 6:
      return {
        id: 6,
        chapter: 1,
        title: 'دروازهٔ متحرک',
        isBoss: false,
        playerStart: { x: 180, y: 548 },
        walls: [
          { x: 18, y: 320, w: 74, h: 28 },
          { x: 268, y: 320, w: 74, h: 28 },
        ],
        movingWalls: [
          {
            id: 'mw_6a',
            x1: 96,
            y1: 320,
            x2: 196,
            y2: 320,
            w: 68,
            h: 28,
            speed: 1.55,
          },
        ],
        glassWalls: [],
        enemies: [
          { id: 'k1_6a', type: 'pouncer', x: 96, y: 180, fireRate: 2.4 },
          { id: 'k1_6b', type: 'pouncer', x: 264, y: 180, fireRate: 2.9 },
          { id: 'k1_6c', type: 'grunt', x: 180, y: 132 },
        ],
        portals: [],
        lasers: [],
        switches: [],
        barrels: [{ id: 'k1_b6', x: 180, y: 205, radius: 14 }],
        slowMoLimit: 0,
        hasShadowClone: false,
        parMoves: 2,
        maxMoves: 3,
        parTime: 6.0,
        hintDir: { x: 0, y: -1 },
        tip: 'صبر کن دروازهٔ متحرک کنار برود و مستقیم کوزهٔ آتش را بزن!',
        rewardCoins: 10,
      };

    case 7:
      return {
        id: 7,
        chapter: 1,
        title: 'دالانِ تیغ‌های آتشین',
        isBoss: false,
        playerStart: { x: 180, y: 550 },
        walls: [
          { x: 18, y: 190, w: 40, h: 230, lethal: true },
          { x: 302, y: 190, w: 40, h: 230, lethal: true },
        ],
        firePits: [{ id: 'fp_7a', x: 180, y: 295, radius: 32 }],
        glassWalls: [],
        enemies: [
          { id: 'k1_7a', type: 'pouncer', x: 112, y: 215, fireRate: 2.2 },
          { id: 'k1_7b', type: 'pouncer', x: 248, y: 215, fireRate: 2.6 },
          { id: 'k1_7c', type: 'grunt', x: 180, y: 128 },
        ],
        portals: [],
        lasers: [],
        switches: [],
        barrels: [],
        slowMoLimit: 4.0,
        hasShadowClone: false,
        parMoves: 2,
        maxMoves: 3,
        parTime: 6.0,
        hintDir: { x: -0.35, y: -0.94 },
        tip: 'دیوارهای قرمز تیغ‌دار کشنده‌اند و نَفَس پهلوان هم محدود شده!',
        rewardCoins: 11,
      };

    case 8:
      return {
        id: 8,
        chapter: 1,
        title: 'محاصرهٔ جهنده‌ها',
        isBoss: false,
        playerStart: { x: 180, y: 392 },
        walls: [],
        firePits: [
          { id: 'fp_8a', x: 76, y: 392, radius: 30 },
          { id: 'fp_8b', x: 284, y: 392, radius: 30 },
        ],
        glassWalls: [],
        enemies: [
          { id: 'k1_8a', type: 'pouncer', x: 84, y: 180, fireRate: 2.1 },
          { id: 'k1_8b', type: 'pouncer', x: 276, y: 180, fireRate: 2.4 },
          { id: 'k1_8c', type: 'pouncer', x: 180, y: 136, fireRate: 2.7 },
          { id: 'k1_8d', type: 'grunt', x: 180, y: 540 },
        ],
        portals: [],
        lasers: [],
        switches: [],
        barrels: [],
        slowMoLimit: 3.8,
        hasShadowClone: false,
        parMoves: 2,
        maxMoves: 3,
        parTime: 6.5,
        hintDir: { x: 0, y: -1 },
        tip: 'محاصره شدی! سریع‌تر از جهش شیرها حرکت کن!',
        rewardCoins: 11,
      };

    case 9:
      return {
        id: 9,
        chapter: 1,
        title: 'شیرِ ۲ جانهٔ خشمگین',
        isBoss: false,
        playerStart: { x: 180, y: 546 },
        walls: [{ x: 146, y: 310, w: 68, h: 28 }],
        movingWalls: [
          {
            id: 'mw_9a',
            x1: 30,
            y1: 230,
            x2: 244,
            y2: 230,
            w: 86,
            h: 22,
            speed: 1.7,
          },
        ],
        glassWalls: [],
        enemies: [
          { id: 'k1_9a', type: 'brute', x: 180, y: 148, hp: 2, fireRate: 2.3 },
          { id: 'k1_9b', type: 'pouncer', x: 84, y: 376, fireRate: 2.6 },
          { id: 'k1_9c', type: 'pouncer', x: 276, y: 376, fireRate: 2.8 },
        ],
        portals: [],
        lasers: [],
        switches: [],
        barrels: [],
        slowMoLimit: 0,
        hasShadowClone: false,
        parMoves: 3,
        maxMoves: 4,
        parTime: 7.5,
        hintDir: { x: -0.6, y: -0.8 },
        tip: 'شیرِ زره‌پوش ۲ جان دارد! پس از ضربه اول خشمگین می‌شود.',
        rewardCoins: 12,
      };

    case 10:
      return {
        id: 10,
        chapter: 1,
        title: 'واکنشِ انفجاری',
        isBoss: false,
        playerStart: { x: 180, y: 550 },
        movingWalls: [
          {
            id: 'mw_10a',
            x1: 28,
            y1: 335,
            x2: 118,
            y2: 335,
            w: 76,
            h: 24,
            speed: 1.9,
          },
          {
            id: 'mw_10b',
            x1: 256,
            y1: 335,
            x2: 166,
            y2: 335,
            w: 76,
            h: 24,
            speed: 1.9,
            phase: Math.PI,
          },
        ],
        walls: [],
        glassWalls: [],
        enemies: [
          { id: 'k1_10a', type: 'brute', x: 180, y: 148, hp: 2, fireRate: 2.5 },
          { id: 'k1_10b', type: 'grunt', x: 78, y: 196 },
          { id: 'k1_10c', type: 'grunt', x: 282, y: 196 },
          { id: 'k1_10d', type: 'pouncer', x: 180, y: 252, fireRate: 2.5 },
        ],
        portals: [],
        lasers: [],
        switches: [],
        barrels: [
          { id: 'k1_b10a', x: 118, y: 186, radius: 15 },
          { id: 'k1_b10b', x: 242, y: 186, radius: 15 },
        ],
        slowMoLimit: 3.6,
        hasShadowClone: false,
        parMoves: 2,
        maxMoves: 3,
        parTime: 6.5,
        hintDir: { x: -0.25, y: -0.97 },
        tip: 'در لحظهٔ باز شدن دروازه، هر دو کوزه را منفجر کن!',
        rewardCoins: 12,
      };

    case 11:
      return {
        id: 11,
        chapter: 1,
        title: 'کمین‌گرِ شهابی',
        isBoss: false,
        playerStart: { x: 180, y: 548 },
        walls: [],
        firePits: [{ id: 'fp_11a', x: 180, y: 315, radius: 38 }],
        glassWalls: [],
        enemies: [
          { id: 'k1_11a', type: 'charger', x: 180, y: 138, fireRate: 2.4 },
          { id: 'k1_11b', type: 'pouncer', x: 76, y: 242, fireRate: 2.3 },
          { id: 'k1_11c', type: 'pouncer', x: 284, y: 242, fireRate: 2.7 },
        ],
        portals: [],
        lasers: [],
        switches: [],
        barrels: [],
        slowMoLimit: 3.6,
        hasShadowClone: false,
        parMoves: 2,
        maxMoves: 3,
        parTime: 6.5,
        hintDir: { x: 0.45, y: -0.89 },
        tip: 'کمین‌گرِ شهابی خط قرمز می‌کشد و مثل برق یورش می‌آورد!',
        rewardCoins: 13,
      };

    case 12:
      return {
        id: 12,
        chapter: 1,
        title: 'تیغ‌های متحرک',
        isBoss: false,
        playerStart: { x: 180, y: 550 },
        walls: [],
        movingWalls: [
          {
            id: 'mw_12a',
            x1: 24,
            y1: 270,
            x2: 204,
            y2: 270,
            w: 112,
            h: 22,
            speed: 1.85,
            lethal: true,
          },
          {
            id: 'mw_12b',
            x1: 214,
            y1: 388,
            x2: 34,
            y2: 388,
            w: 112,
            h: 22,
            speed: 1.85,
            phase: Math.PI * 0.5,
            lethal: true,
          },
        ],
        glassWalls: [],
        enemies: [
          { id: 'k1_12a', type: 'brute', x: 86, y: 152, hp: 2, fireRate: 2.4 },
          { id: 'k1_12b', type: 'brute', x: 274, y: 152, hp: 2, fireRate: 2.6 },
          { id: 'k1_12c', type: 'pouncer', x: 180, y: 332, fireRate: 2.2 },
        ],
        portals: [],
        lasers: [],
        switches: [],
        barrels: [],
        slowMoLimit: 3.4,
        hasShadowClone: false,
        parMoves: 3,
        maxMoves: 4,
        parTime: 8.0,
        hintDir: { x: -0.35, y: -0.94 },
        tip: 'مراقب تیغ‌های قرمزِ متحرک باش! با سپر می‌توانی ۱ ضربه را دفع کنی.',
        rewardCoins: 13,
      };

    case 13:
      return {
        id: 13,
        chapter: 1,
        title: 'میدانِ آتش',
        isBoss: false,
        playerStart: { x: 180, y: 550 },
        walls: [{ x: 144, y: 392, w: 72, h: 24, lethal: true }],
        firePits: [
          { id: 'fp_13a', x: 64, y: 320, radius: 30 },
          { id: 'fp_13b', x: 296, y: 320, radius: 30 },
          { id: 'fp_13c', x: 180, y: 215, radius: 28 },
        ],
        glassWalls: [],
        enemies: [
          { id: 'k1_13a', type: 'charger', x: 76, y: 152, fireRate: 2.2 },
          { id: 'k1_13b', type: 'charger', x: 284, y: 152, fireRate: 2.5 },
          { id: 'k1_13c', type: 'grunt', x: 180, y: 128 },
          { id: 'k1_13d', type: 'pouncer', x: 180, y: 310, fireRate: 2.1 },
        ],
        portals: [],
        lasers: [],
        switches: [],
        barrels: [
          { id: 'k1_b13a', x: 126, y: 156, radius: 15 },
          { id: 'k1_b13b', x: 234, y: 156, radius: 15 },
        ],
        slowMoLimit: 3.4,
        hasShadowClone: false,
        parMoves: 2,
        maxMoves: 3,
        parTime: 7.0,
        hintDir: { x: -0.58, y: -0.81 },
        tip: 'گوشه‌ها را هدف بگیر و هر دو کمین‌گر را با آتش نابود کن!',
        rewardCoins: 14,
      };

    case 14:
      return {
        id: 14,
        chapter: 1,
        title: 'آزمونِ پهلوان',
        isBoss: false,
        playerStart: { x: 180, y: 550 },
        walls: [
          { x: 18, y: 222, w: 34, h: 150, lethal: true },
          { x: 308, y: 222, w: 34, h: 150, lethal: true },
        ],
        movingWalls: [
          {
            id: 'mw_14a',
            x1: 72,
            y1: 318,
            x2: 204,
            y2: 318,
            w: 84,
            h: 22,
            speed: 2.1,
            lethal: true,
          },
        ],
        firePits: [
          { id: 'fp_14a', x: 96, y: 425, radius: 26 },
          { id: 'fp_14b', x: 264, y: 425, radius: 26 },
        ],
        glassWalls: [],
        enemies: [
          { id: 'k1_14a', type: 'charger', x: 180, y: 132, fireRate: 2.1 },
          { id: 'k1_14b', type: 'brute', x: 96, y: 192, hp: 2, fireRate: 2.3 },
          { id: 'k1_14c', type: 'brute', x: 264, y: 192, hp: 2, fireRate: 2.4 },
          { id: 'k1_14d', type: 'pouncer', x: 180, y: 248, fireRate: 2.0 },
        ],
        portals: [],
        lasers: [],
        switches: [],
        barrels: [{ id: 'k1_b14', x: 180, y: 192, radius: 15 }],
        slowMoLimit: 3.2,
        hasShadowClone: false,
        parMoves: 3,
        maxMoves: 4,
        parTime: 8.5,
        hintDir: { x: 0, y: -1 },
        tip: 'آزمون نهایی بیشه! همه چیز علیه توست — آمادهٔ نبرد با شیرِ غرّانِ بیشه باش!',
        rewardCoins: 15,
      };

    case 15:
      return {
        id: 15,
        chapter: 1,
        title: 'شیرِ غرّانِ بیشه',
        isBoss: true,
        bossName: 'شیرِ غرّانِ بیشه',
        playerStart: { x: 180, y: 550 },
        walls: [],
        movingWalls: [
          {
            id: 'mw_b1a',
            x1: 30,
            y1: 332,
            x2: 112,
            y2: 332,
            w: 66,
            h: 24,
            speed: 1.5,
          },
          {
            id: 'mw_b1b',
            x1: 264,
            y1: 332,
            x2: 182,
            y2: 332,
            w: 66,
            h: 24,
            speed: 1.5,
            phase: Math.PI,
          },
        ],
        firePits: [
          { id: 'fp_b1a', x: 64, y: 452, radius: 26 },
          { id: 'fp_b1b', x: 296, y: 452, radius: 26 },
        ],
        glassWalls: [],
        enemies: [
          {
            id: 'boss_1',
            type: 'boss',
            x: 180,
            y: 162,
            hp: 4,
            angle: Math.PI / 2,
            shieldSpin: 0.75,
            fireRate: 1.75,
            patrol: [
              { x: 96, y: 162 },
              { x: 264, y: 162 },
            ],
          },
        ],
        portals: [],
        lasers: [],
        switches: [],
        barrels: [
          { id: 'b1_bar1', x: 96, y: 242, radius: 14 },
          { id: 'b1_bar2', x: 264, y: 242, radius: 14 },
        ],
        slowMoLimit: 0,
        hasShadowClone: false,
        parMoves: 6,
        maxMoves: 9,
        parTime: 16,
        hintDir: { x: -0.35, y: -0.94 },
        tip: 'نبرد نهایی خوان ۱: شیرِ غرّانِ بیشه — در جانِ کم خشمگین شده و می‌پرد!',
        rewardCoins: 30,
      };

    default:
      return null;
  }
}

function createBossLevel(id: number): LevelData {
  if (id === 15) {
    return createKhan1Level(15)!;
  }
  const chapter = getChapterForLevel(id);
  const c = chapter.id;
  const bossHp = Math.min(7, 3 + Math.ceil(c * 0.6));
  const playerStart: Vec2 = { x: 180, y: 548 };
  const walls: Rect[] = [];
  const glassWalls: GlassWallDef[] = [];
  const portals: PortalPair[] = [];
  const lasers: LaserDef[] = [];
  const switches: SwitchDef[] = [];
  const barrels: BarrelDef[] = [];
  const enemies: EnemyDef[] = [];

  if (c === 2) {
    walls.push({ x: 140, y: 332, w: 80, h: 28 });
  } else if (c === 3) {
    walls.push({ x: 66, y: 275, w: 34, h: 90 }, { x: 260, y: 275, w: 34, h: 90 });
  } else if (c === 4) {
    portals.push({ id: 'bp4', a: { x: 62, y: 420 }, b: { x: 298, y: 150 }, color: '#c084fc' });
    switches.push({ id: 'bsw4', x: 70, y: 340, color: '#f472b6' });
    lasers.push({ id: 'bl4', x1: 18, y1: 270, x2: 342, y2: 270, switchId: 'bsw4' });
  } else if (c === 5) {
    barrels.push(
      { id: 'bb5a', x: 96, y: 245, radius: 15 },
      { id: 'bb5b', x: 264, y: 245, radius: 15 }
    );
    glassWalls.push({ id: 'bg5', x: 112, y: 310, w: 136, h: 20 });
  } else if (c === 6) {
    walls.push({ x: 112, y: 325, w: 136, h: 24, lethal: true });
    lasers.push({
      id: 'bl6',
      x1: 18,
      y1: 235,
      x2: 342,
      y2: 235,
      pulsing: true,
      cycle: 3.2,
      phase: 0.4,
    });
  } else if (c === 7) {
    portals.push({ id: 'bp7', a: { x: 60, y: 455 }, b: { x: 300, y: 140 }, color: '#fbbf24' });
    barrels.push(
      { id: 'bb7a', x: 84, y: 255, radius: 15 },
      { id: 'bb7b', x: 276, y: 255, radius: 15 }
    );
    glassWalls.push({ id: 'bg7', x: 126, y: 332, w: 108, h: 18 });
    lasers.push({
      id: 'bl7',
      x1: 18,
      y1: 392,
      x2: 342,
      y2: 392,
      pulsing: true,
      cycle: 3.0,
      phase: 1.0,
    });
  }

  enemies.push({
    id: `boss_${c}`,
    type: 'boss',
    x: 180,
    y: 162,
    hp: bossHp,
    angle: Math.PI / 2,
    shieldSpin: c >= 3 ? 0.85 + c * 0.16 : 0,
    fireRate: Math.max(0.88, 2.2 - c * 0.18),
    patrol: [
      { x: 104, y: 162 },
      { x: 256, y: 162 },
    ],
  });

  if (c >= 2) {
    enemies.push({
      id: 'bm1',
      type: c >= 6 ? 'sniper' : c >= 5 ? 'bomber' : 'shooter',
      x: 72,
      y: 395,
      fireRate: 2.5,
    });
  }
  if (c >= 4) {
    enemies.push({
      id: 'bm2',
      type: c >= 5 ? 'shield' : 'pouncer',
      x: 288,
      y: 395,
      angle: Math.PI / 2,
    });
  }

  const parMoves = bossHp + (c >= 4 ? 3 : 2);
  const totalTargets = bossHp + (enemies.length - 1) + switches.length;
  const buffer = Math.max(2, 5 - Math.floor(c / 2));
  const maxMoves = Math.max(parMoves + 2, totalTargets + buffer);

  return {
    id,
    chapter: c,
    title: chapter.bossName,
    isBoss: true,
    bossName: chapter.bossName,
    playerStart,
    walls,
    glassWalls,
    enemies,
    portals,
    lasers,
    switches,
    barrels,
    slowMoLimit: c >= 6 ? 5.2 : 0,
    hasShadowClone: c >= 7,
    parMoves,
    maxMoves,
    parTime: 11 + c * 2.5,
    hintDir: { x: 0, y: -1 },
    tip: `خوان ${toFaDigits(c)}: ${chapter.bossName} — ${toFaDigits(bossHp)} ضربه برای پیروزی!`,
    rewardCoins: 28 + c * 3,
  };
}

function generateProceduralLevel(
  id: number,
  seed: number,
  chapterOverride?: number,
  forcedBoss = false
): LevelData {
  const chapter = chapterOverride
    ? getChapterForLevel((chapterOverride - 1) * LEVELS_PER_KHAN + 1)
    : getChapterForLevel(id);
  const c = chapter.id;
  const sub = ((id - 1) % LEVELS_PER_KHAN) + 1;
  const rng = mulberry32(seed);

  if (forcedBoss) {
    return createBossLevel(c * LEVELS_PER_KHAN);
  }

  const templateIdx = Math.floor(rng() * WALL_TEMPLATES.length);
  const walls: Rect[] = WALL_TEMPLATES[templateIdx].map((w) => ({ ...w }));
  const glassWalls: GlassWallDef[] = [];
  const portals: PortalPair[] = [];
  const lasers: LaserDef[] = [];
  const switches: SwitchDef[] = [];
  const barrels: BarrelDef[] = [];
  const enemies: EnemyDef[] = [];
  const occupied: Vec2[] = [];

  const spawnIdx = Math.floor(rng() * PLAYER_SPAWNS.length);
  const playerStart: Vec2 = { ...PLAYER_SPAWNS[spawnIdx] };
  if (!isPosFree(playerStart.x, playerStart.y, 16, walls, glassWalls, [], 0)) {
    playerStart.x = 180;
    playerStart.y = 556;
  }

  const pickFreePos = (radius: number, minSep: number, minY = INNER_TOP + 54, maxY = INNER_BOTTOM - 125): Vec2 | null => {
    for (let attempt = 0; attempt < 90; attempt++) {
      const x = INNER_LEFT + radius + 14 + rng() * (INNER_RIGHT - INNER_LEFT - 2 * radius - 28);
      const y = minY + rng() * Math.max(40, maxY - minY);
      if (isPosFree(x, y, radius, walls, glassWalls, occupied, minSep, playerStart, 105)) {
        occupied.push({ x, y });
        return { x, y };
      }
    }
    return null;
  };

  if (c >= 5 && (c === 5 || rng() < 0.5)) {
    const glassCount = c === 5 ? 1 + (sub > 8 ? 1 : 0) : 1;
    for (let i = 0; i < glassCount; i++) {
      const horiz = rng() < 0.7;
      const w = horiz ? 88 + Math.floor(rng() * 64) : 18;
      const h = horiz ? 18 : 76 + Math.floor(rng() * 52);
      const x = INNER_LEFT + 28 + Math.floor(rng() * Math.max(10, ARENA_W - 2 * WALL_PAD - 56 - w));
      const y = 165 + Math.floor(rng() * 230);
      const candidate = { id: `gw_${i}`, x, y, w, h };
      const collidesWall = walls.some(
        (rw) => x < rw.x + rw.w + 10 && x + w + 10 > rw.x && y < rw.y + rw.h + 10 && y + h + 10 > rw.y
      );
      if (!collidesWall && !pointInRect(playerStart.x, playerStart.y, candidate, 42)) {
        glassWalls.push(candidate);
      }
    }
  }

  if (c >= 4 && (c === 4 || rng() < 0.45)) {
    const pa = pickFreePos(20, 62, 340, 480);
    const pb = pickFreePos(20, 90, 96, 220);
    if (pa && pb) {
      portals.push({
        id: `p_${id}_1`,
        a: pa,
        b: pb,
        color: c === 4 ? '#c084fc' : '#fbbf24',
      });
    }
  }

  if (c >= 4 && (c === 4 || rng() < 0.45)) {
    const laserCount = c === 4 ? (sub > 8 ? 2 : 1) : c === 7 ? 2 : 1;
    for (let i = 0; i < laserCount; i++) {
      const ly = i === 0 ? 270 + Math.floor(rng() * 88) : 168 + Math.floor(rng() * 58);
      if (Math.abs(ly - playerStart.y) < 75) continue;
      const useSwitch = i === 0 && (c === 4 ? sub % 2 === 1 : rng() < 0.5);
      const laserId = `l_${id}_${i}`;
      if (useSwitch) {
        const swPos = pickFreePos(18, 48, Math.max(125, ly + 45), 495);
        if (swPos) {
          const swId = `sw_${id}_${i}`;
          switches.push({ id: swId, x: swPos.x, y: swPos.y, color: '#f472b6' });
          lasers.push({ id: laserId, x1: INNER_LEFT, y1: ly, x2: INNER_RIGHT, y2: ly, switchId: swId });
          continue;
        }
      }
      lasers.push({
        id: laserId,
        x1: INNER_LEFT,
        y1: ly,
        x2: INNER_RIGHT,
        y2: ly,
        pulsing: true,
        cycle: Math.max(2.6, 3.8 - c * 0.12),
        phase: i * 1.4,
      });
    }
  }

  if (c >= 5 && (c === 5 || rng() < 0.5)) {
    const bCount = c === 5 ? 2 + (sub > 8 ? 1 : 0) : 1 + (rng() < 0.4 ? 1 : 0);
    for (let i = 0; i < bCount; i++) {
      const bp = pickFreePos(16, 62, 118, 435);
      if (bp) {
        const hitsLaser = lasers.some((l) => pointToSegmentDist(bp.x, bp.y, l.x1, l.y1, l.x2, l.y2) < 28);
        if (!hitsLaser) {
          barrels.push({ id: `br_${id}_${i}`, x: bp.x, y: bp.y, radius: 15 });
        }
      }
    }
  }

  const baseCount = Math.min(7, 3 + Math.floor(sub / 5) + Math.floor((c - 1) / 3));
  const pool: EnemyType[] = ['pouncer', 'grunt'];
  if (c >= 2) pool.push('shooter', 'shooter', 'charger');
  if (c >= 3) pool.push('shield', 'shield', 'brute');
  if (c >= 5) pool.push('bomber');
  if (c >= 6) pool.push('sniper', 'sniper');

  const guaranteed: EnemyType[] = [];
  if (c === 2) guaranteed.push('shooter');
  if (c === 3) guaranteed.push('shield');
  if (c === 5) guaranteed.push('bomber');
  if (c === 6) guaranteed.push('sniper');
  if (c === 7) guaranteed.push('sniper', 'shield', 'bomber');

  for (let i = 0; i < baseCount; i++) {
    const ep = pickFreePos(18, 56, 86, 430);
    if (!ep) break;
    const nearLaser = lasers.some((l) => pointToSegmentDist(ep.x, ep.y, l.x1, l.y1, l.x2, l.y2) < 26);
    if (nearLaser) continue;

    const eType: EnemyType = i < guaranteed.length ? guaranteed[i] : pool[Math.floor(rng() * pool.length)];
    const angle = Math.atan2(playerStart.y - ep.y, playerStart.x - ep.x);
    const enemy: EnemyDef = {
      id: `e_${id}_${i}`,
      type: eType,
      x: ep.x,
      y: ep.y,
      angle,
      hp: eType === 'brute' ? 2 : 1,
      fireRate:
        eType === 'shooter'
          ? Math.max(1.45, 2.7 - c * 0.14)
          : eType === 'sniper'
            ? Math.max(2.0, 3.0 - c * 0.1)
            : eType === 'pouncer' || eType === 'charger'
              ? Math.max(1.9, 2.6 - c * 0.08)
              : undefined,
    };

    enemies.push(enemy);
  }

  if (enemies.length === 0) {
    enemies.push({ id: `e_${id}_fallback`, type: 'pouncer', x: 180, y: 150, angle: Math.PI / 2 });
  }

  let nearest = enemies[0];
  let bestD = Infinity;
  for (const e of enemies) {
    const d = dist(playerStart.x, playerStart.y, e.x, e.y);
    if (d < bestD) {
      bestD = d;
      nearest = e;
    }
  }
  const hdx = nearest.x - playerStart.x;
  const hdy = nearest.y - playerStart.y;
  const hLen = Math.hypot(hdx, hdy) || 1;

  const khanTips: Record<number, string> = {
    16: 'خوان دوم: هنگام هجوم می‌توانی تیرهای دشمن را وسط هوا نصف کنی!',
    31: 'خوان سوم: حریف سپردار از جلو ضدضربه است؛ از پشت کمانه کن!',
    46: 'خوان چهارم: درگاه‌های جادویی و کلیدهای طلسم راه را باز می‌کنند!',
    61: 'خوان پنجم: کوزه‌های آتشزا را بترکان تا کل میدان را بسوزانی!',
    76: 'خوان ششم: نَفَس پهلوان محدود است؛ سریع‌تر هدف را بسنج!',
    91: 'خوان هفتم: همزادِ سایه مسیر تو را دنبال می‌کند! به او نخور!',
  };

  const parMoves = Math.max(2, Math.min(7, Math.ceil(enemies.length * 0.8) + (switches.length > 0 ? 1 : 0)));
  const cushion = c <= 2 ? 2 : 1;
  const maxMoves = Math.max(parMoves + cushion, enemies.length + switches.length);
  const parTime = Math.round((5.0 + enemies.length * 1.9 + c * 0.6) * 10) / 10;

  return {
    id,
    chapter: c,
    title: `خوان ${toFaDigits(c)} — مرحله ${toFaDigits(sub)}`,
    isBoss: false,
    playerStart,
    walls,
    glassWalls,
    enemies,
    portals,
    lasers,
    switches,
    barrels,
    slowMoLimit: c >= 6 ? Math.max(3.6, 5.2 - (c - 6) * 0.6) : 0,
    hasShadowClone: c >= 7,
    parMoves,
    maxMoves,
    parTime,
    hintDir: { x: hdx / hLen, y: hdy / hLen },
    tip: khanTips[id],
    rewardCoins: Math.min(18, 8 + c + (sub >= 10 ? 2 : 0)),
  };
}

export function getLevel(id: number): LevelData {
  const clamped = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(id)));
  if (clamped >= 1 && clamped <= LEVELS_PER_KHAN) {
    const crafted = createKhan1Level(clamped);
    if (crafted) return crafted;
  }
  const khanStage = createKhan2To7Level(clamped);
  if (khanStage) return khanStage;
  if (clamped % LEVELS_PER_KHAN === 0) return createBossLevel(clamped);
  return generateProceduralLevel(clamped, 10007 * clamped + 31337);
}

export function getDailyLevel(dateStr: string, alreadyClaimed = false): LevelData {
  const seed = hashString(`rostamaneh-daily-${dateStr}`);
  const chapter = 1 + (seed % 7);
  const lvl = generateProceduralLevel(9000 + (seed % 99), seed, chapter, false);
  return {
    ...lvl,
    id: 9001,
    title: 'نبرد روزانه',
    rewardCoins: alreadyClaimed ? 0 : 5,
    tip: alreadyClaimed
      ? 'پاداش امروز را گرفتی — این دست تمرینی است (جایزهٔ بعدی فردا)!'
      : 'نبرد ویژه امروز — با پیروزی ۵ سکه جایزه بگیر! (۱ بار در روز)',
  };
}

export function getEndlessWave(wave: number): LevelData {
  const c = Math.min(7, 1 + Math.floor((wave - 1) / 3));
  const isBoss = wave % 5 === 0;
  const seed = 77777 + wave * 4219;
  const lvl = generateProceduralLevel(10000 + wave, seed, c, isBoss);
  const bossTitle = getChapterForLevel((c - 1) * LEVELS_PER_KHAN + 1).bossName;
  return {
    ...lvl,
    id: 10000 + wave,
    title: isBoss ? `موج ${toFaDigits(wave)} — ${bossTitle}!` : `موج ${toFaDigits(wave)}`,
    bossName: isBoss ? bossTitle : lvl.bossName,
    rewardCoins: Math.min(25, 6 + wave * 2),
    tip: wave === 1 ? 'نبرد بی‌نهایت: تا جایی که می‌توانی موج‌ها را پشت سر بگذار!' : undefined,
  };
}

import {
  BarrelDef,
  EnemyDef,
  EnemyType,
  FirePitDef,
  GlassWallDef,
  LaserDef,
  LevelData,
  MovingWallDef,
  PortalPair,
  Rect,
  SwitchDef,
  Vec2,
} from '../types/game';
import { getChapterForLevel, LEVELS_PER_KHAN } from './chapters';

const KHAN_TITLES: Record<number, string[]> = {
  // Khan 2: بیابانِ بی‌آب و تشنگی (16-30)
  2: [
    'ریگزارِ تفتیده',
    'کماندارانِ سراب',
    'تیر و آفتاب',
    'چاهِ خشکیده',
    'توفانِ شن',
    'دروازهٔ ریگی',
    'دالانِ تشنگی',
    'سرابِ دوتایی',
    'کمین در تپه‌ها',
    'واحهٔ آتشین',
    'تیراندازِ شهابی',
    'تیغ‌های بیابان',
    'گودالِ سوزان',
    'آزمونِ تشنگی',
    'سرابِ سوزان',
  ],
  // Khan 3: اژدهای خفته (31-45)
  3: [
    'غارِ اژدها',
    'پوستِ پولادین',
    'شکستنِ سپر',
    'حوضچهٔ گدازه',
    'خشمِ نگهبانان',
    'پلِ آتشین',
    'دیوارِ مذاب',
    'محاصرهٔ سپرداران',
    'پهلوانِ دو جانه',
    'انفجار در غار',
    'تاختِ اژدها',
    'تیغ‌های گدازان',
    'کورهٔ آتش',
    'دروازهٔ نفسِ اژدها',
    'اژدهای دمان',
  ],
  // Khan 4: زنِ جادوگر (46-60)
  4: [
    'باغِ افسون',
    'درگاهِ بنفش',
    'طلسمِ آینه',
    'کلیدِ جادویی',
    'چشمِ فریب',
    'گذرگاهِ متحرک',
    'خطِ آتشِ بنفش',
    'دامِ دو درگاه',
    'سایهٔ جادو',
    'زنجیرهٔ طلسم',
    'حملهٔ ناگهانی',
    'تیغ‌های افسونگر',
    'محرابِ سحر',
    'آزمونِ طلسم‌شکن',
    'جادوگرِ فریبکار',
  ],
  // Khan 5: اولادِ دلیر (61-75)
  5: [
    'دژِ اولاد',
    'کوزه‌های آتشزا',
    'حصارِ شکننده',
    'بارانِ باروت',
    'نگهبانانِ دژ',
    'دروازهٔ قلعه',
    'دیوارِ تیغِ قلعه',
    'محاصره در برج',
    'سردارِ خشمگین',
    'آتش در انبار',
    'شهابِ دژبان',
    'تیغ‌های حصار',
    'انفجارِ زنجیره‌ای',
    'آزمونِ فتحِ دژ',
    'اولادِ جنگجو',
  ],
  // Khan 6: ارژنگِ دیو (76-90)
  6: [
    'کوهستانِ ارژنگ',
    'نَفَسِ تنگ',
    'تیراندازِ تاریکی',
    'کمین در صخره',
    'چشمِ سرخ',
    'گذرگاهِ تیز',
    'دالانِ خونین',
    'حملهٔ دیوان',
    'سرکردهٔ خشمگین',
    'انفجارِ صخره‌ای',
    'تاختِ بی‌امان',
    'تیغ‌های ارژنگ',
    'میدانِ قفل‌شده',
    'آزمونِ نفسِ آخر',
    'ارژنگِ دیو',
  ],
  // Khan 7: دیوِ سپیدِ مازندران (91-105)
  7: [
    'آستانهٔ هفت‌خوان',
    'همزادِ سایه',
    'یخ و آتش',
    'درگاهِ سرنوشت',
    'دیوانِ سپردار',
    'دروازهٔ مازندران',
    'دالانِ بلور و تیغ',
    'محاصرهٔ سایه‌ها',
    'نگهبانِ دیو',
    'طوفانِ انفجار',
    'شهابِ یخین',
    'تیغ‌های جاودان',
    'تالارِ واپسین',
    'پیش از دیوِ سپید',
    'دیوِ سپید',
  ],
};

function makeKhanBoss(id: number, c: number): LevelData {
  const ch = getChapterForLevel(id);
  const bossHpMap: Record<number, number> = { 2: 5, 3: 5, 4: 6, 5: 6, 6: 6, 7: 7 };
  const bossHp = bossHpMap[c] ?? 6;
  const playerStart: Vec2 = { x: 180, y: 550 };
  const walls: Rect[] = [];
  const movingWalls: MovingWallDef[] = [];
  const firePits: FirePitDef[] = [];
  const glassWalls: GlassWallDef[] = [];
  const portals: PortalPair[] = [];
  const lasers: LaserDef[] = [];
  const switches: SwitchDef[] = [];
  const barrels: BarrelDef[] = [];
  const enemies: EnemyDef[] = [];

  if (c === 2) {
    movingWalls.push({
      id: 'mw_b2',
      x1: 32,
      y1: 332,
      x2: 242,
      y2: 332,
      w: 86,
      h: 24,
      speed: 1.75,
    });
    firePits.push(
      { id: 'fp_b2a', x: 64, y: 452, radius: 28 },
      { id: 'fp_b2b', x: 296, y: 452, radius: 28 }
    );
    barrels.push({ id: 'br_b2', x: 180, y: 246, radius: 15 });
    enemies.push({ id: 'b2_m1', type: 'shooter', x: 74, y: 392, fireRate: 2.3 });
  } else if (c === 3) {
    walls.push(
      { x: 18, y: 248, w: 34, h: 150, lethal: true },
      { x: 308, y: 248, w: 34, h: 150, lethal: true }
    );
    firePits.push(
      { id: 'fp_b3a', x: 100, y: 382, radius: 26 },
      { id: 'fp_b3b', x: 260, y: 382, radius: 26 }
    );
    barrels.push(
      { id: 'br_b3a', x: 96, y: 238, radius: 14 },
      { id: 'br_b3b', x: 264, y: 238, radius: 14 }
    );
    enemies.push({ id: 'b3_m1', type: 'shield', x: 180, y: 326, angle: Math.PI / 2 });
  } else if (c === 4) {
    portals.push({
      id: 'bp4',
      a: { x: 62, y: 432 },
      b: { x: 298, y: 150 },
      color: '#c084fc',
    });
    switches.push({ id: 'bsw4', x: 70, y: 332, color: '#f472b6' });
    lasers.push({ id: 'bl4', x1: 18, y1: 274, x2: 342, y2: 274, switchId: 'bsw4' });
    movingWalls.push({
      id: 'mw_b4',
      x1: 180,
      y1: 378,
      x2: 256,
      y2: 378,
      w: 76,
      h: 22,
      speed: 1.85,
      lethal: true,
    });
    enemies.push({ id: 'b4_m1', type: 'pouncer', x: 278, y: 430, fireRate: 2.3 });
  } else if (c === 5) {
    glassWalls.push(
      { id: 'bg5a', x: 72, y: 296, w: 96, h: 18 },
      { id: 'bg5b', x: 192, y: 296, w: 96, h: 18 }
    );
    movingWalls.push({
      id: 'mw_b5',
      x1: 36,
      y1: 374,
      x2: 240,
      y2: 374,
      w: 84,
      h: 22,
      speed: 1.45,
      lethal: true,
    });
    barrels.push(
      { id: 'br_b5a', x: 86, y: 214, radius: 15 },
      { id: 'br_b5b', x: 274, y: 214, radius: 15 }
    );
    enemies.push(
      { id: 'b5_m1', type: 'bomber', x: 80, y: 438 },
      { id: 'b5_m2', type: 'shield', x: 280, y: 438, angle: Math.PI / 2 }
    );
  } else if (c === 6) {
    lasers.push({
      id: 'bl6',
      x1: 18,
      y1: 256,
      x2: 342,
      y2: 256,
      pulsing: true,
      cycle: 3.6,
      phase: 0.4,
    });
    movingWalls.push({
      id: 'mw_b6',
      x1: 42,
      y1: 396,
      x2: 232,
      y2: 396,
      w: 86,
      h: 20,
      speed: 1.5,
      lethal: true,
    });
    barrels.push(
      { id: 'br_b6a', x: 92, y: 204, radius: 15 },
      { id: 'br_b6b', x: 268, y: 204, radius: 15 }
    );
    enemies.push(
      { id: 'b6_m1', type: 'shooter', x: 64, y: 312, fireRate: 2.6 },
      { id: 'b6_m2', type: 'sniper', x: 296, y: 312, fireRate: 3.0 }
    );
  } else if (c === 7) {
    // Grand Finale: دیوِ سپیدِ مازندران
    portals.push({
      id: 'bp7',
      a: { x: 60, y: 448 },
      b: { x: 300, y: 140 },
      color: '#fbbf24',
    });
    glassWalls.push({ id: 'bg7', x: 120, y: 308, w: 120, h: 18 });
    lasers.push({
      id: 'bl7',
      x1: 18,
      y1: 382,
      x2: 342,
      y2: 382,
      pulsing: true,
      cycle: 3.5,
      phase: 0.8,
    });
    movingWalls.push({
      id: 'mw_b7',
      x1: 44,
      y1: 242,
      x2: 232,
      y2: 242,
      w: 84,
      h: 20,
      speed: 1.55,
      lethal: true,
    });
    barrels.push(
      { id: 'br_b7a', x: 86, y: 202, radius: 15 },
      { id: 'br_b7b', x: 274, y: 202, radius: 15 }
    );
    firePits.push({ id: 'fp_b7', x: 180, y: 448, radius: 26 });
    enemies.push(
      { id: 'b7_m1', type: 'sniper', x: 64, y: 332, fireRate: 2.9 },
      { id: 'b7_m2', type: 'shield', x: 296, y: 332, angle: Math.PI / 2 }
    );
  }

  enemies.unshift({
    id: `boss_${c}`,
    type: 'boss',
    x: 180,
    y: 158,
    hp: bossHp,
    angle: Math.PI / 2,
    shieldSpin: c >= 3 ? 0.65 + c * 0.1 : 0,
    fireRate: Math.max(1.35, 2.25 - c * 0.12),
    patrol: [
      { x: 96, y: 158 },
      { x: 264, y: 158 },
    ],
  });

  const parMoves = bossHp + (c >= 4 ? 3 : 2);
  const maxMoves = Math.max(parMoves + 4, bossHp + enemies.length + switches.length + 3);
  const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

  return {
    id,
    chapter: c,
    title: ch.bossName,
    isBoss: true,
    bossName: ch.bossName,
    playerStart,
    walls,
    movingWalls,
    firePits,
    glassWalls,
    enemies,
    portals,
    lasers,
    switches,
    barrels,
    slowMoLimit: c >= 6 ? 6.0 : 0,
    hasShadowClone: c >= 7,
    parMoves,
    maxMoves,
    parTime: 14 + c * 2.4,
    hintDir: { x: 0, y: -1 },
    tip: `نبرد نهایی خوان ${toFa(c)}: ${ch.bossName} — ${toFa(bossHp)} ضربه برای پیروزی!`,
    rewardCoins: 29 + c * 3,
  };
}

/**
 * Generates 14 distinct handcrafted set-piece arena blueprints tailored to Khans 2–7
 * (plus the 2-phase Boss Fight at sub === 15), giving all 90 stages unique layouts & titles!
 */
export function createKhan2To7Level(id: number): LevelData | null {
  if (id <= 15 || id > 105) return null;
  const c = Math.floor((id - 1) / LEVELS_PER_KHAN) + 1; // 2..7
  const sub = ((id - 1) % LEVELS_PER_KHAN) + 1; // 1..15

  if (sub === 15) {
    return makeKhanBoss(id, c);
  }

  const titleList = KHAN_TITLES[c] || [];
  const title = titleList[sub - 1] || `خوان ${c} — مرحله ${sub}`;
  const sigEnemy: EnemyType =
    c === 2
      ? 'shooter'
      : c === 3
        ? 'shield'
        : c === 4
          ? 'pouncer'
          : c === 5
            ? 'bomber'
            : c === 6
              ? 'sniper'
              : 'charger';

  const altEnemy: EnemyType =
    c === 2
      ? 'pouncer'
      : c === 3
        ? 'brute'
        : c === 4
          ? 'shooter'
          : c === 5
            ? 'shield'
            : c === 6
              ? 'charger'
              : 'brute';

  const thirdEnemy: EnemyType =
    c >= 6 ? 'shield' : c >= 4 ? 'brute' : c === 3 ? 'shooter' : 'grunt';

  let playerStart: Vec2 = { x: 180, y: 548 };
  const walls: Rect[] = [];
  const movingWalls: MovingWallDef[] = [];
  const firePits: FirePitDef[] = [];
  const glassWalls: GlassWallDef[] = [];
  const portals: PortalPair[] = [];
  const lasers: LaserDef[] = [];
  const switches: SwitchDef[] = [];
  const barrels: BarrelDef[] = [];
  const enemies: EnemyDef[] = [];
  let parMoves = 2;
  let tip: string | undefined;

  const addKhanIntroTip = (msg: string) => {
    if (sub === 1) tip = msg;
  };

  switch (sub) {
    case 1: // Chapter opener showcase
      walls.push(
        { x: 56, y: 282, w: 78, h: 30 },
        { x: 226, y: 364, w: 78, h: 30 }
      );
      enemies.push(
        { id: `e${id}_1`, type: sigEnemy, x: 180, y: 150, fireRate: 2.2 },
        { id: `e${id}_2`, type: 'grunt', x: 92, y: 204 },
        { id: `e${id}_3`, type: 'grunt', x: 268, y: 224 }
      );
      parMoves = 2;
      if (c === 2) addKhanIntroTip('خوان دوم: کمانداران سراب! هنگام یورش می‌توانی تیرها را نصف کنی.');
      if (c === 3) addKhanIntroTip('خوان سوم: نگهبان سپردار از جلو ضدضربه است؛ از پشت بزن!');
      if (c === 4) addKhanIntroTip('خوان چهارم: درگاه‌های جادویی و کلیدها راه را باز می‌کنند!');
      if (c === 5) addKhanIntroTip('خوان پنجم: کوزه‌های آتشزا و دیوارهای شکننده در اختیار توست!');
      if (c === 6) addKhanIntroTip('خوان ششم: نَفَس پهلوان محدود است؛ سریع‌تر هدف را بسنج!');
      if (c === 7) addKhanIntroTip('خوان هفتم: همزادِ سایه مسیر تو را دنبال می‌کند!');
      break;

    case 2: // Narrow gap ricochet + dual foes
      playerStart = { x: 76, y: 544 };
      walls.push({ x: 18, y: 308, w: 180, h: 28 });
      enemies.push(
        { id: `e${id}_1`, type: sigEnemy, x: 274, y: 262, fireRate: 2.2 },
        { id: `e${id}_2`, type: altEnemy, x: 110, y: 174, hp: altEnemy === 'brute' ? 2 : 1, fireRate: 2.4 },
        { id: `e${id}_3`, type: 'grunt', x: 254, y: 146 }
      );
      parMoves = 2;
      break;

    case 3: // Triangle barrel chain blast
      walls.push({ x: 132, y: 360, w: 96, h: 26 });
      barrels.push({ id: `br${id}`, x: 180, y: 218, radius: 15 });
      enemies.push(
        { id: `e${id}_1`, type: sigEnemy, x: 116, y: 204, fireRate: 2.3 },
        { id: `e${id}_2`, type: altEnemy, x: 244, y: 204, hp: altEnemy === 'brute' ? 2 : 1, fireRate: 2.4 },
        { id: `e${id}_3`, type: thirdEnemy, x: 180, y: 134, hp: thirdEnemy === 'brute' ? 2 : 1 }
      );
      if (c >= 5) {
        glassWalls.push({ id: `gw${id}`, x: 112, y: 290, w: 136, h: 18 });
      }
      parMoves = 1;
      break;

    case 4: // Central fire pit / lava pool
      walls.push(
        { x: 18, y: 258, w: 72, h: 26 },
        { x: 270, y: 258, w: 72, h: 26 }
      );
      firePits.push({ id: `fp${id}`, x: 180, y: 306, radius: 44 });
      if (c >= 4) {
        switches.push({ id: `sw${id}`, x: 64, y: 396, color: '#f472b6' });
        lasers.push({ id: `ls${id}`, x1: 18, y1: 214, x2: 342, y2: 214, switchId: `sw${id}` });
      }
      enemies.push(
        { id: `e${id}_1`, type: sigEnemy, x: 86, y: 160, fireRate: 2.2 },
        { id: `e${id}_2`, type: altEnemy, x: 274, y: 160, hp: altEnemy === 'brute' ? 2 : 1, fireRate: 2.4 },
        { id: `e${id}_3`, type: 'grunt', x: 180, y: 132 }
      );
      parMoves = 2;
      break;

    case 5: // Portal / flanking ambush
      if (c >= 4) {
        portals.push({
          id: `p${id}`,
          a: { x: 64, y: 424 },
          b: { x: 296, y: 168 },
          color: c === 4 ? '#c084fc' : '#fbbf24',
        });
      }
      walls.push({ x: 120, y: 326, w: 120, h: 24 });
      firePits.push({ id: `fp${id}`, x: 296, y: 326, radius: 28 });
      enemies.push(
        { id: `e${id}_1`, type: sigEnemy, x: 180, y: 158, fireRate: 2.1 },
        { id: `e${id}_2`, type: altEnemy, x: 90, y: 204, hp: altEnemy === 'brute' ? 2 : 1, fireRate: 2.3 },
        { id: `e${id}_3`, type: thirdEnemy, x: 270, y: 246, hp: thirdEnemy === 'brute' ? 2 : 1 }
      );
      parMoves = 2;
      break;

    case 6: // Sliding gate ambush
      walls.push(
        { x: 18, y: 324, w: 72, h: 26 },
        { x: 270, y: 324, w: 72, h: 26 }
      );
      movingWalls.push({
        id: `mw${id}`,
        x1: 94,
        y1: 324,
        x2: 198,
        y2: 324,
        w: 68,
        h: 26,
        speed: 1.55 + c * 0.08,
      });
      barrels.push({ id: `br${id}`, x: 180, y: 208, radius: 15 });
      enemies.push(
        { id: `e${id}_1`, type: sigEnemy, x: 96, y: 176, fireRate: 2.1 },
        { id: `e${id}_2`, type: sigEnemy, x: 264, y: 176, fireRate: 2.4 },
        { id: `e${id}_3`, type: altEnemy, x: 180, y: 132, hp: altEnemy === 'brute' ? 2 : 1, fireRate: 2.3 }
      );
      parMoves = 2;
      break;

    case 7: // Spiked lethal corridor
      walls.push(
        { x: 18, y: 196, w: 36, h: 220, lethal: true },
        { x: 306, y: 196, w: 36, h: 220, lethal: true }
      );
      firePits.push({ id: `fp${id}`, x: 180, y: 300, radius: 32 });
      enemies.push(
        { id: `e${id}_1`, type: sigEnemy, x: 112, y: 206, fireRate: 2.1 },
        { id: `e${id}_2`, type: altEnemy, x: 248, y: 206, hp: altEnemy === 'brute' ? 2 : 1, fireRate: 2.3 },
        { id: `e${id}_3`, type: thirdEnemy, x: 180, y: 132, hp: thirdEnemy === 'brute' ? 2 : 1 }
      );
      parMoves = 2;
      break;

    case 8: // Surrounded center spawn!
      playerStart = { x: 180, y: 392 };
      firePits.push(
        { id: `fp${id}a`, x: 76, y: 392, radius: 28 },
        { id: `fp${id}b`, x: 284, y: 392, radius: 28 }
      );
      enemies.push(
        { id: `e${id}_1`, type: sigEnemy, x: 84, y: 176, fireRate: 2.0 },
        { id: `e${id}_2`, type: sigEnemy, x: 276, y: 176, fireRate: 2.3 },
        { id: `e${id}_3`, type: altEnemy, x: 180, y: 136, hp: altEnemy === 'brute' ? 2 : 1, fireRate: 2.4 },
        { id: `e${id}_4`, type: 'grunt', x: 180, y: 544 }
      );
      parMoves = 3;
      break;

    case 9: // Armored brute + sweeping wall
      walls.push({ x: 146, y: 314, w: 68, h: 26 });
      movingWalls.push({
        id: `mw${id}`,
        x1: 30,
        y1: 232,
        x2: 242,
        y2: 232,
        w: 88,
        h: 22,
        speed: 1.7 + c * 0.08,
        lethal: c >= 5,
      });
      enemies.push(
        { id: `e${id}_1`, type: 'brute', x: 180, y: 148, hp: 2, fireRate: 2.1 },
        { id: `e${id}_2`, type: sigEnemy, x: 84, y: 378, fireRate: 2.2 },
        { id: `e${id}_3`, type: altEnemy, x: 276, y: 378, hp: altEnemy === 'brute' ? 2 : 1, fireRate: 2.3 }
      );
      parMoves = 3;
      break;

    case 10: // Dual moving gates + double barrels
      movingWalls.push(
        { id: `mw${id}a`, x1: 28, y1: 334, x2: 118, y2: 334, w: 76, h: 24, speed: 1.9 },
        {
          id: `mw${id}b`,
          x1: 256,
          y1: 334,
          x2: 166,
          y2: 334,
          w: 76,
          h: 24,
          speed: 1.9,
          phase: Math.PI,
        }
      );
      barrels.push(
        { id: `br${id}a`, x: 116, y: 188, radius: 15 },
        { id: `br${id}b`, x: 244, y: 188, radius: 15 }
      );
      if (c >= 4) {
        lasers.push({
          id: `ls${id}`,
          x1: 18,
          y1: 268,
          x2: 342,
          y2: 268,
          pulsing: true,
          cycle: 3.2,
          phase: 0.5,
        });
      }
      enemies.push(
        { id: `e${id}_1`, type: 'brute', x: 180, y: 146, hp: 2, fireRate: 2.2 },
        { id: `e${id}_2`, type: sigEnemy, x: 78, y: 204, fireRate: 2.1 },
        { id: `e${id}_3`, type: altEnemy, x: 282, y: 204, hp: altEnemy === 'brute' ? 2 : 1, fireRate: 2.2 },
        { id: `e${id}_4`, type: 'grunt', x: 180, y: 222 }
      );
      parMoves = 2;
      break;

    case 11: // Meteor charger rush lane
      firePits.push({ id: `fp${id}`, x: 180, y: 318, radius: 38 });
      if (c >= 5) {
        glassWalls.push(
          { id: `gw${id}a`, x: 46, y: 210, w: 68, h: 18 },
          { id: `gw${id}b`, x: 246, y: 210, w: 68, h: 18 }
        );
      }
      enemies.push(
        { id: `e${id}_1`, type: 'charger', x: 180, y: 136, fireRate: 2.2 },
        { id: `e${id}_2`, type: sigEnemy, x: 76, y: 256, fireRate: 2.1 },
        { id: `e${id}_3`, type: altEnemy, x: 284, y: 256, hp: altEnemy === 'brute' ? 2 : 1, fireRate: 2.3 }
      );
      parMoves = 2;
      break;

    case 12: // Scissor lethal blades
      movingWalls.push(
        {
          id: `mw${id}a`,
          x1: 24,
          y1: 270,
          x2: 206,
          y2: 270,
          w: 112,
          h: 22,
          speed: 1.9 + c * 0.08,
          lethal: true,
        },
        {
          id: `mw${id}b`,
          x1: 214,
          y1: 388,
          x2: 34,
          y2: 388,
          w: 112,
          h: 22,
          speed: 1.9 + c * 0.08,
          phase: Math.PI * 0.5,
          lethal: true,
        }
      );
      enemies.push(
        { id: `e${id}_1`, type: 'brute', x: 86, y: 152, hp: 2, fireRate: 2.2 },
        { id: `e${id}_2`, type: 'brute', x: 274, y: 152, hp: 2, fireRate: 2.4 },
        { id: `e${id}_3`, type: sigEnemy, x: 180, y: 332, fireRate: 2.0 }
      );
      parMoves = 3;
      break;

    case 13: // Infernal triple fire pit gauntlet
      walls.push({ x: 144, y: 392, w: 72, h: 24, lethal: true });
      firePits.push(
        { id: `fp${id}a`, x: 64, y: 320, radius: 28 },
        { id: `fp${id}b`, x: 296, y: 320, radius: 28 },
        { id: `fp${id}c`, x: 180, y: 215, radius: 26 }
      );
      barrels.push(
        { id: `br${id}a`, x: 126, y: 156, radius: 15 },
        { id: `br${id}b`, x: 234, y: 156, radius: 15 }
      );
      enemies.push(
        { id: `e${id}_1`, type: 'charger', x: 76, y: 152, fireRate: 2.0 },
        { id: `e${id}_2`, type: sigEnemy, x: 284, y: 152, fireRate: 2.0 },
        { id: `e${id}_3`, type: altEnemy, x: 180, y: 128, hp: altEnemy === 'brute' ? 2 : 1, fireRate: 2.1 },
        { id: `e${id}_4`, type: 'pouncer', x: 180, y: 310, fireRate: 2.0 }
      );
      parMoves = 3;
      break;

    case 14: // Pre-boss ultimate trial
      walls.push(
        { x: 18, y: 222, w: 34, h: 150, lethal: true },
        { x: 308, y: 222, w: 34, h: 150, lethal: true }
      );
      movingWalls.push({
        id: `mw${id}`,
        x1: 72,
        y1: 318,
        x2: 204,
        y2: 318,
        w: 84,
        h: 22,
        speed: 2.15,
        lethal: true,
      });
      if (c >= 4) {
        portals.push({
          id: `p${id}`,
          a: { x: 64, y: 454 },
          b: { x: 296, y: 138 },
          color: '#fbbf24',
        });
      }
      firePits.push(
        { id: `fp${id}a`, x: 96, y: 425, radius: 24 },
        { id: `fp${id}b`, x: 264, y: 425, radius: 24 }
      );
      barrels.push({ id: `br${id}`, x: 180, y: 192, radius: 15 });
      enemies.push(
        { id: `e${id}_1`, type: 'charger', x: 180, y: 132, fireRate: 2.0 },
        { id: `e${id}_2`, type: 'brute', x: 96, y: 192, hp: 2, fireRate: 2.1 },
        { id: `e${id}_3`, type: 'brute', x: 264, y: 192, hp: 2, fireRate: 2.2 },
        { id: `e${id}_4`, type: sigEnemy, x: 180, y: 248, fireRate: 2.0 }
      );
      parMoves = 3;
      break;
  }

  const maxMoves =
    Math.max(parMoves + (sub <= 5 ? 2 : 1), enemies.length + switches.length) +
    (c >= 5 ? 1 : 0);
  const slowMoLimit = c >= 6 ? (c === 6 ? 6.0 : 5.6) : sub >= 12 ? 4.8 : 0;

  return {
    id,
    chapter: c,
    title,
    isBoss: false,
    playerStart,
    walls,
    movingWalls,
    firePits,
    glassWalls,
    enemies,
    portals,
    lasers,
    switches,
    barrels,
    slowMoLimit,
    hasShadowClone: c >= 7,
    parMoves,
    maxMoves,
    parTime: Math.round((5.5 + enemies.length * 1.8 + c * 0.5) * 10) / 10,
    hintDir: { x: 0, y: -1 },
    tip,
    rewardCoins: Math.min(18, 8 + c + (sub >= 10 ? 2 : 0)),
  };
}

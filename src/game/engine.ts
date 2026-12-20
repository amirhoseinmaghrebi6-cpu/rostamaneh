import {
  BarrelDef,
  EnemyDef,
  FirePitDef,
  GlassWallDef,
  HudSnapshot,
  LaserDef,
  LevelData,
  LoadoutStats,
  MovingWallDef,
  PortalPair,
  Rect,
  SwitchDef,
  Vec2,
} from '../types/game';
import { getChapterForLevel, LEVELS_PER_KHAN } from './chapters';
import { soundEngine } from './audio';
import { ARENA_H, ARENA_W, INNER_BOTTOM, INNER_LEFT, INNER_RIGHT, INNER_TOP, WALL_PAD } from './levels';

const PLAYER_RADIUS = 16;
const ENEMY_RADIUS = 18;
const BOSS_RADIUS = 29;
const DASH_SPEED = 780;
const DASH_DURATION = 0.52;
const MAX_BOUNCES = 4;

interface ActiveEnemy extends EnemyDef {
  alive: boolean;
  radius: number;
  maxHp: number;
  currentHp: number;
  fireTimer: number;
  sniperLock: number;
  hitFlash: number;
  invulnTimer: number;
  patrolT: number;
  baseX: number;
  baseY: number;
  shieldAngle: number;
  // Aggressive predator AI states
  aiState: 'idle' | 'telegraph' | 'lunge';
  aiTimer: number;
  lungeVx: number;
  lungeVy: number;
  enraged: boolean;
  bossPhase2: boolean;
  summonedMinion: boolean;
}

interface ActiveMovingWall extends MovingWallDef {
  x: number;
  y: number;
  t: number;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  portalCooldown: number;
  life: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  shape: 'circle' | 'shard' | 'ring';
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

interface ActiveBarrel extends BarrelDef {
  alive: boolean;
}

interface ActiveGlass extends GlassWallDef {
  alive: boolean;
}

interface ActiveSwitch extends SwitchDef {
  pressed: boolean;
}

interface ActiveLaser extends LaserDef {
  disabled: boolean;
  active: boolean;
}

interface TrailSample {
  x: number;
  y: number;
  t: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onWin: (stars: number, coins: number, elapsed: number, moves: number) => void;
  onLose: (reason: string) => void;
  onEnemySlain?: (combo: number) => void;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function pointToSegDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function circleRectCollision(
  cx: number,
  cy: number,
  r: number,
  rect: Rect
): { nx: number; ny: number; pen: number } | null {
  const closestX = clamp(cx, rect.x, rect.x + rect.w);
  const closestY = clamp(cy, rect.y, rect.y + rect.h);
  const dx = cx - closestX;
  const dy = cy - closestY;
  const distSq = dx * dx + dy * dy;
  if (distSq >= r * r) return null;

  const dist = Math.sqrt(distSq);
  if (dist > 0.0001) {
    return { nx: dx / dist, ny: dy / dist, pen: r - dist };
  }
  // Inside rectangle: push out via nearest edge
  const left = Math.abs(cx - rect.x);
  const right = Math.abs(rect.x + rect.w - cx);
  const top = Math.abs(cy - rect.y);
  const bottom = Math.abs(rect.y + rect.h - cy);
  const m = Math.min(left, right, top, bottom);
  if (m === left) return { nx: -1, ny: 0, pen: left + r };
  if (m === right) return { nx: 1, ny: 0, pen: right + r };
  if (m === top) return { nx: 0, ny: -1, pen: top + r };
  return { nx: 0, ny: 1, pen: bottom + r };
}

export class ChronoEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private level: LevelData;
  private loadout: LoadoutStats;
  private callbacks: EngineCallbacks;
  private accent = '#00f5ff';
  private secondary = '#38bdf8';
  private bgTint = '#061322';

  private rafId: number | null = null;
  private lastTs = 0;
  private hudTimer = 0;

  // Player state
  private px = 180;
  private py = 520;
  private pvx = 0;
  private pvy = 0;
  private facing = -Math.PI / 2;
  private dashing = false;
  private dashTimer = 0;
  private bouncesLeft = MAX_BOUNCES;
  private portalCooldown = 0;
  private invulnTimer = 0;
  private trail: Vec2[] = [];
  private history: TrailSample[] = [];
  private cloneActive = false;
  private clonePos: Vec2 = { x: 180, y: 520 };

  // Input & Slow-mo
  private aiming = false;
  private pointerStart: Vec2 = { x: 0, y: 0 };
  private pointerCurr: Vec2 = { x: 0, y: 0 };
  private aimDir: Vec2 = { x: 0, y: -1 };
  private aimValid = false;
  private slowMoEnergy = 1;
  private slowMoActive = false;

  // World entities
  private walls: Rect[] = [];
  private movingWalls: ActiveMovingWall[] = [];
  private firePits: FirePitDef[] = [];
  private glassWalls: ActiveGlass[] = [];
  private enemies: ActiveEnemy[] = [];
  private portals: PortalPair[] = [];
  private lasers: ActiveLaser[] = [];
  private switches: ActiveSwitch[] = [];
  private barrels: ActiveBarrel[] = [];
  private bullets: Bullet[] = [];
  private particles: Particle[] = [];
  private popups: FloatingText[] = [];

  // Game loop status
  private status: 'playing' | 'won' | 'lost' = 'playing';
  private elapsed = 0;
  private worldTime = 0;
  private moves = 0;
  private maxMoves = 5;
  private playerMaxHp = 100;
  private playerHp = 100;
  private playerHitFlash = 0;
  private shieldCharges = 0;
  private shieldMax = 0;
  private healthChalice: { x: number; y: number; timer: number; maxTimer: number } | null = null;
  private chaliceCooldown = 0;
  private chaliceSpawnCount = 0;
  private combo = 0;
  private comboMax = 0;
  private hitStop = 0;
  private shake = 0;
  private revivedOnce = false;
  private showHint = false;
  private hintTimer = 0;
  private lostReason = '';
  private tipAlpha = 1;

  // Viewport transform
  private scale = 1;
  private offsetX = 0;
  private offsetY = 0;

  // Illustrated sprite assets wired across all 105 levels
  private khanBgs: Record<number, HTMLImageElement> = {};
  private bossImgs: Record<number, HTMLImageElement> = {};
  private mythSprites: Record<string, HTMLImageElement> = {};
  private rostamImg: HTMLImageElement;
  private lionImg: HTMLImageElement;
  private rockImg: HTMLImageElement;
  private embers: { x: number; y: number; r: number; spd: number; phase: number }[] = [];

  constructor(
    canvas: HTMLCanvasElement,
    level: LevelData,
    loadout: LoadoutStats,
    callbacks: EngineCallbacks
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
    this.level = level;
    this.loadout = loadout;
    this.callbacks = callbacks;

    for (let k = 1; k <= 7; k++) {
      this.khanBgs[k] = this.loadImage(`./assets/khan${k}-bg.jpg`);
      this.bossImgs[k] = this.loadImage(`./assets/boss${k}.jpg`);
    }
    const ifritImg = this.loadImage('./assets/enemy-ifrit.jpg');
    this.mythSprites = {
      sohrab: this.loadImage('./assets/hero-sohrab.jpg'),
      gordafarid: this.loadImage('./assets/hero-gordafarid.jpg'),
      esfandiar: this.loadImage('./assets/hero-esfandiar.jpg'),
      zal_simorgh: this.loadImage('./assets/hero-zal.jpg'),
      k2_ifrit: ifritImg,
      k2_archer: this.bossImgs[2],
      k3_drake: this.bossImgs[3],
      k3_guard: this.bossImgs[5],
      k4_witch: this.bossImgs[4],
      k5_soldier: this.bossImgs[5],
      k5_bomber: ifritImg,
      k6_demon: this.bossImgs[6],
      k6_sniper: this.bossImgs[6],
      k7_frostdiv: this.bossImgs[7],
    };
    this.rostamImg = this.loadImage('./assets/rostam-token.jpg');
    this.lionImg = this.loadImage('./assets/lion-enemy.jpg');
    this.rockImg = this.loadImage('./assets/rock-obstacle.jpg');

    for (let i = 0; i < 24; i++) {
      this.embers.push({
        x: Math.random() * ARENA_W,
        y: Math.random() * ARENA_H,
        r: 1.2 + Math.random() * 2.2,
        spd: 14 + Math.random() * 28,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.loadLevel(level);
    this.bindEvents();
    this.resize();
  }

  private loadImage(src: string): HTMLImageElement {
    const img = new Image();
    img.src = src;
    return img;
  }

  private isIllustratedLevel(): boolean {
    return true;
  }

  private getActiveBg(): HTMLImageElement | undefined {
    const k = Math.max(1, Math.min(7, this.level.chapter || 1));
    return this.khanBgs[k] || this.khanBgs[1];
  }

  public setLoadout(loadout: LoadoutStats) {
    const oldMax = this.playerMaxHp;
    this.loadout = loadout;
    this.playerMaxHp = loadout.maxHp;
    if (this.playerMaxHp > oldMax && this.playerHp === oldMax) {
      this.playerHp = this.playerMaxHp;
    } else {
      this.playerHp = Math.min(this.playerHp, this.playerMaxHp);
    }
    this.shieldMax = loadout.shieldCharges;
    this.shieldCharges = Math.min(Math.max(this.shieldCharges, 0), loadout.shieldCharges);
    this.emitHud();
  }

  public loadLevel(level: LevelData) {
    this.level = level;
    const ch = getChapterForLevel((level.chapter - 1) * LEVELS_PER_KHAN + 1);
    this.accent = ch.accent;
    this.secondary = ch.secondary;
    this.bgTint = ch.bgTint;

    this.px = level.playerStart.x;
    this.py = level.playerStart.y;
    this.pvx = 0;
    this.pvy = 0;
    this.facing = -Math.PI / 2;
    this.dashing = false;
    this.dashTimer = 0;
    this.bouncesLeft = MAX_BOUNCES + this.loadout.extraDashBounces;
    this.portalCooldown = 0;
    this.invulnTimer = 0.25;
    this.trail = [];
    this.history = [];
    this.cloneActive = false;
    this.clonePos = { x: this.px, y: this.py };

    this.aiming = false;
    this.aimValid = false;
    this.slowMoActive = false;
    this.slowMoEnergy =
      level.slowMoLimit > 0 ? level.slowMoLimit * this.loadout.slowMoBonus : 1;

    this.walls = level.walls.map((w) => ({ ...w }));
    this.movingWalls = (level.movingWalls || []).map((mw) => ({
      ...mw,
      x: mw.x1,
      y: mw.y1,
      t: mw.phase || 0,
    }));
    this.firePits = (level.firePits || []).map((fp) => ({ ...fp }));
    this.glassWalls = level.glassWalls.map((g) => ({ ...g, alive: true }));
    this.portals = level.portals.map((p) => ({
      ...p,
      a: { ...p.a },
      b: { ...p.b },
    }));
    this.switches = level.switches.map((s) => ({ ...s, pressed: false }));
    this.lasers = level.lasers.map((l) => ({ ...l, disabled: false, active: true }));
    this.barrels = level.barrels.map((b) => ({ ...b, alive: true }));
    this.bullets = [];
    this.particles = [];
    this.popups = [];

    this.enemies = level.enemies.map((e, idx) => {
      const isBoss = e.type === 'boss';
      const maxHp = isBoss ? e.hp || 4 : e.type === 'brute' ? e.hp || 2 : 1;
      const startAngle = e.angle ?? Math.atan2(this.py - e.y, this.px - e.x);
      return {
        ...e,
        alive: true,
        radius: isBoss ? BOSS_RADIUS : e.type === 'brute' ? ENEMY_RADIUS + 3 : ENEMY_RADIUS,
        maxHp,
        currentHp: maxHp,
        fireTimer: isBoss ? 1.5 : 1.2 + idx * 0.45,
        sniperLock: 0,
        hitFlash: 0,
        invulnTimer: 0,
        patrolT: idx * 1.1,
        baseX: e.x,
        baseY: e.y,
        shieldAngle: startAngle,
        aiState: 'idle',
        aiTimer: 1.4 + idx * 0.55,
        lungeVx: 0,
        lungeVy: 0,
        enraged: false,
        bossPhase2: false,
        summonedMinion: false,
      };
    });

    this.status = 'playing';
    this.elapsed = 0;
    this.worldTime = 0;
    this.moves = 0;
    this.maxMoves = Math.max(1, (level.maxMoves || level.parMoves + 2) + this.loadout.extraMoves);
    this.playerMaxHp = this.loadout.maxHp;
    this.playerHp = this.loadout.maxHp;
    this.playerHitFlash = 0;
    this.shieldMax = this.loadout.shieldCharges;
    this.shieldCharges = this.loadout.shieldCharges;
    this.healthChalice = null;
    this.chaliceCooldown = 0;
    this.chaliceSpawnCount = 0;
    this.combo = 0;
    this.comboMax = 0;
    this.hitStop = 0;
    this.shake = 0;
    this.revivedOnce = false;
    this.showHint = false;
    this.hintTimer = 0;
    this.lostReason = '';
    this.tipAlpha = 1;

    this.emitHud();
  }

  public restart() {
    this.loadLevel(this.level);
  }

  public activateHint() {
    this.showHint = true;
    this.hintTimer = 12;
    this.spawnBurst(this.px, this.py, 16, '#fbbf24', 180);
    this.emitHud();
  }

  public revive() {
    if (this.status !== 'lost') return;
    this.status = 'playing';
    this.revivedOnce = true;
    this.playerHp = this.playerMaxHp;
    this.playerHitFlash = 0;
    this.invulnTimer = 2.0;
    this.pvx = 0;
    this.pvy = 0;
    this.dashing = false;
    this.aiming = false;
    this.slowMoActive = false;
    // Clear lethal threats around the player
    this.bullets = this.bullets.filter((b) => Math.hypot(b.x - this.px, b.y - this.py) > 170);
    for (const e of this.enemies) {
      e.sniperLock = 0;
      e.fireTimer = Math.max(e.fireTimer, 1.4);
    }
    this.clonePos = { x: this.level.playerStart.x, y: this.level.playerStart.y };
    this.history = [];
    this.cloneActive = false;
    if (this.level.slowMoLimit > 0) {
      this.slowMoEnergy = Math.max(this.slowMoEnergy, this.level.slowMoLimit * 0.6);
    }
    const grantedMoves = this.maxMoves - this.moves < 2;
    if (grantedMoves) {
      this.maxMoves += 2;
    }
    // Push back slightly if sitting on a laser or fire pit
    for (const l of this.lasers) {
      if (l.active && !l.disabled && pointToSegDist(this.px, this.py, l.x1, l.y1, l.x2, l.y2) < 28) {
        this.py = clamp(this.py + 38, INNER_TOP + 24, INNER_BOTTOM - 24);
      }
    }
    for (const fp of this.firePits) {
      if (Math.hypot(this.px - fp.x, this.py - fp.y) < fp.radius + PLAYER_RADIUS + 8) {
        this.px = this.level.playerStart.x;
        this.py = this.level.playerStart.y;
      }
    }
    this.spawnBurst(this.px, this.py, 26, '#00f5ff', 240);
    this.addPopup(
      this.px,
      this.py - 28,
      grantedMoves ? 'شانس دوم! +۲ برش' : 'شانس دوم!',
      '#00f5ff',
      17
    );
    this.emitHud();
  }

  public start() {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    const tick = (ts: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      this.update(rawDt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.unbindEvents();
  }

  private resize = () => {
    const parent = this.canvas.parentElement;
    const width = parent ? parent.clientWidth : window.innerWidth;
    const height = parent ? parent.clientHeight : window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.max(1, Math.floor(width * dpr));
    this.canvas.height = Math.max(1, Math.floor(height * dpr));
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const padX = 8;
    const padY = 8;
    this.scale = Math.min((width - padX * 2) / ARENA_W, (height - padY * 2) / ARENA_H);
    this.offsetX = (width - ARENA_W * this.scale) / 2;
    this.offsetY = (height - ARENA_H * this.scale) / 2;
  };

  private toArena(clientX: number, clientY: number): Vec2 {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - this.offsetX) / this.scale,
      y: (clientY - rect.top - this.offsetY) / this.scale,
    };
  }

  private onPointerDown = (e: PointerEvent) => {
    soundEngine.unlock();
    if (this.status !== 'playing') return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    this.canvas.setPointerCapture?.(e.pointerId);
    const p = this.toArena(e.clientX, e.clientY);
    this.aiming = true;
    this.pointerStart = p;
    this.pointerCurr = p;
    this.aimValid = false;
    soundEngine.playSlowMoEnter();
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.aiming || this.status !== 'playing') return;
    this.pointerCurr = this.toArena(e.clientX, e.clientY);
    // Slingshot: pull back to aim forward
    const dx = this.pointerStart.x - this.pointerCurr.x;
    const dy = this.pointerStart.y - this.pointerCurr.y;
    const len = Math.hypot(dx, dy);
    if (len >= 12) {
      this.aimDir = { x: dx / len, y: dy / len };
      this.facing = Math.atan2(this.aimDir.y, this.aimDir.x);
      this.aimValid = true;
    } else {
      this.aimValid = false;
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.aiming) return;
    this.canvas.releasePointerCapture?.(e.pointerId);
    this.aiming = false;
    this.slowMoActive = false;
    if (this.status !== 'playing' || !this.aimValid) return;

    this.launchDash(this.aimDir.x, this.aimDir.y);
    this.aimValid = false;
  };

  private launchDash(dx: number, dy: number) {
    if (this.moves >= this.maxMoves) return;
    this.dashing = true;
    this.dashTimer = DASH_DURATION * this.loadout.dashDurationMult;
    this.bouncesLeft = MAX_BOUNCES + this.loadout.extraDashBounces;
    this.pvx = dx * DASH_SPEED;
    this.pvy = dy * DASH_SPEED;
    this.facing = Math.atan2(dy, dx);
    this.moves += 1;
    this.combo = 0;
    this.tipAlpha = 0.0;
    if (this.level.hasShadowClone && !this.cloneActive && this.moves >= 1) {
      this.clonePos = { x: this.px, y: this.py };
    }
    this.spawnBurst(this.px, this.py, 10, this.loadout.primary, 150);
    soundEngine.playDash();
    this.emitHud();
  }

  private bindEvents() {
    window.addEventListener('resize', this.resize);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
  }

  private unbindEvents() {
    window.removeEventListener('resize', this.resize);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
  }

  private update(rawDt: number) {
    // Decay shake and hit-stop in real time
    this.shake = Math.max(0, this.shake - rawDt * 28);
    if (this.hitStop > 0) {
      this.hitStop -= rawDt;
      return;
    }

    // Update particles & popups smoothly
    this.updateParticles(rawDt);
    this.updatePopups(rawDt);
    for (const em of this.embers) {
      em.y -= em.spd * rawDt;
      em.x += Math.sin(this.worldTime * 1.4 + em.phase) * 10 * rawDt;
      if (em.y < INNER_TOP) {
        em.y = INNER_BOTTOM;
        em.x = INNER_LEFT + Math.random() * (INNER_RIGHT - INNER_LEFT);
      }
    }

    if (this.status !== 'playing') return;

    if (this.hintTimer > 0) {
      this.hintTimer -= rawDt;
      if (this.hintTimer <= 0) this.showHint = false;
    }

    // Slow-motion energy handling
    const canSlowMo = this.level.slowMoLimit <= 0 || this.slowMoEnergy > 0.05;
    this.slowMoActive = this.aiming && canSlowMo;
    const maxSlowMo = this.level.slowMoLimit * this.loadout.slowMoBonus;
    if (this.slowMoActive && this.level.slowMoLimit > 0) {
      this.slowMoEnergy = Math.max(0, this.slowMoEnergy - rawDt);
    } else if (!this.aiming && this.level.slowMoLimit > 0) {
      this.slowMoEnergy = Math.min(maxSlowMo, this.slowMoEnergy + rawDt * 0.25);
    }

    const timeScale = this.slowMoActive ? 0.08 : 1.0;
    const dt = rawDt * timeScale;
    this.worldTime += dt;
    this.elapsed += rawDt * (this.slowMoActive ? 0.25 : 1.0);

    if (this.invulnTimer > 0) this.invulnTimer -= rawDt;
    if (this.playerHitFlash > 0) this.playerHitFlash -= rawDt;
    if (this.portalCooldown > 0) this.portalCooldown -= dt;
    if (this.chaliceCooldown > 0) this.chaliceCooldown -= rawDt;

    // 5-second Health Chalice (جامِ خون) spawning & countdown on hard levels
    this.updateHealthChalice(rawDt);

    // Update player dash movement with sub-stepping to prevent tunneling
    if (this.dashing) {
      const steps = 4;
      const subDt = dt / steps;
      for (let i = 0; i < steps; i++) {
        this.stepPlayer(subDt);
        if (!this.dashing || this.status !== 'playing') break;
      }
      this.dashTimer -= dt;
      // Record shadow clone history while dashing
      this.history.push({ x: this.px, y: this.py, t: this.worldTime });
      if (this.dashTimer <= 0) {
        this.dashing = false;
        this.pvx = 0;
        this.pvy = 0;
        this.checkOutOfMoves();
      }
    }

    // Trim trail
    this.trail.unshift({ x: this.px, y: this.py });
    const maxTrail = this.dashing ? 20 : 6;
    if (this.trail.length > maxTrail) this.trail.length = maxTrail;

    // Update Shadow Clone (Chapter 9+)
    if (this.level.hasShadowClone && this.moves >= 1) {
      const delay = 1.0;
      const targetSample = this.history.find((s) => this.worldTime - s.t <= delay);
      if (this.worldTime > delay && targetSample) {
        this.cloneActive = true;
        this.clonePos.x = targetSample.x;
        this.clonePos.y = targetSample.y;
        // Prune old samples
        while (this.history.length > 0 && this.worldTime - this.history[0].t > delay + 0.5) {
          this.history.shift();
        }
      }
      if (this.cloneActive && this.invulnTimer <= 0) {
        const dClone = Math.hypot(this.px - this.clonePos.x, this.py - this.clonePos.y);
        if (dClone < PLAYER_RADIUS + 11) {
          this.applyPlayerDamage(28, 'برخورد با همزادِ سایه!');
          return;
        }
      }
    }

    // Update moving walls
    for (const mw of this.movingWalls) {
      mw.t += dt * mw.speed;
      const frac = (Math.sin(mw.t) + 1) / 2;
      mw.x = mw.x1 + (mw.x2 - mw.x1) * frac;
      mw.y = mw.y1 + (mw.y2 - mw.y1) * frac;
      if (!this.dashing && this.invulnTimer <= 0) {
        const col = circleRectCollision(this.px, this.py, PLAYER_RADIUS, mw);
        if (col) {
          if (mw.lethal) {
            this.px += col.nx * (col.pen + 6);
            this.py += col.ny * (col.pen + 6);
            if (this.applyPlayerDamage(22, 'برخورد با تیغِ متحرک!')) return;
          } else {
            this.px += col.nx * col.pen;
            this.py += col.ny * col.pen;
          }
        }
      }
    }

    // Check floor fire pits hazard
    if (this.invulnTimer <= 0) {
      for (const fp of this.firePits) {
        if (Math.hypot(this.px - fp.x, this.py - fp.y) < fp.radius + PLAYER_RADIUS - 8) {
          if (this.applyPlayerDamage(20, 'سقوط در گودالِ آتش!')) return;
          break;
        }
      }
    }

    // Update pulsing lasers
    for (const l of this.lasers) {
      if (l.disabled) {
        l.active = false;
      } else if (l.pulsing) {
        const cycle = l.cycle || 3.4;
        const phase = ((this.worldTime + (l.phase || 0)) % cycle) / cycle;
        l.active = phase < 0.6;
      } else {
        l.active = true;
      }
      if (l.active && this.invulnTimer <= 0) {
        const ld = pointToSegDist(this.px, this.py, l.x1, l.y1, l.x2, l.y2);
        if (ld < PLAYER_RADIUS - 1) {
          if (this.applyPlayerDamage(24, 'برخورد با لیزر مرگبار!')) return;
        }
      }
    }

    // Update enemies
    this.updateEnemies(dt);

    // Update bullets
    this.updateBullets(dt);

    // Defensive safety check: killing all enemies always triggers victory
    if (this.status === 'playing' && this.enemies.length > 0 && this.enemies.every((e) => !e.alive)) {
      this.triggerVictory();
      return;
    }

    // Throttled HUD updates
    this.hudTimer += rawDt;
    if (this.hudTimer >= 0.08) {
      this.hudTimer = 0;
      this.emitHud();
    }
  }

  private stepPlayer(dt: number) {
    this.px += this.pvx * dt;
    this.py += this.pvy * dt;

    // Arena outer wall reflections
    let bounced = false;
    if (this.px - PLAYER_RADIUS < INNER_LEFT) {
      this.px = INNER_LEFT + PLAYER_RADIUS;
      this.pvx = Math.abs(this.pvx);
      bounced = true;
    } else if (this.px + PLAYER_RADIUS > INNER_RIGHT) {
      this.px = INNER_RIGHT - PLAYER_RADIUS;
      this.pvx = -Math.abs(this.pvx);
      bounced = true;
    }
    if (this.py - PLAYER_RADIUS < INNER_TOP) {
      this.py = INNER_TOP + PLAYER_RADIUS;
      this.pvy = Math.abs(this.pvy);
      bounced = true;
    } else if (this.py + PLAYER_RADIUS > INNER_BOTTOM) {
      this.py = INNER_BOTTOM - PLAYER_RADIUS;
      this.pvy = -Math.abs(this.pvy);
      bounced = true;
    }

    // Grab active Health Chalice during dash!
    if (this.healthChalice) {
      if (Math.hypot(this.px - this.healthChalice.x, this.py - this.healthChalice.y) < PLAYER_RADIUS + 20) {
        this.collectHealthChalice();
      }
    }

    // Solid interior walls & lethal spiked walls
    for (const w of this.walls) {
      const col = circleRectCollision(this.px, this.py, PLAYER_RADIUS, w);
      if (col) {
        if (w.lethal && this.invulnTimer <= 0) {
          this.px += col.nx * (col.pen + 4);
          this.py += col.ny * (col.pen + 4);
          const dot = this.pvx * col.nx + this.pvy * col.ny;
          if (dot < 0) {
            this.pvx -= 2 * dot * col.nx;
            this.pvy -= 2 * dot * col.ny;
          }
          if (this.applyPlayerDamage(22, 'برخورد با دیوارِ تیغ‌دار!')) return;
          continue;
        }
        this.px += col.nx * col.pen;
        this.py += col.ny * col.pen;
        const dot = this.pvx * col.nx + this.pvy * col.ny;
        if (dot < 0) {
          this.pvx -= 2 * dot * col.nx;
          this.pvy -= 2 * dot * col.ny;
          bounced = true;
        }
      }
    }

    // Moving walls (normal bounce or lethal spiked bounce)
    for (const mw of this.movingWalls) {
      const col = circleRectCollision(this.px, this.py, PLAYER_RADIUS, mw);
      if (col) {
        this.px += col.nx * (col.pen + 2);
        this.py += col.ny * (col.pen + 2);
        const dot = this.pvx * col.nx + this.pvy * col.ny;
        if (dot < 0) {
          this.pvx -= 2 * dot * col.nx;
          this.pvy -= 2 * dot * col.ny;
          bounced = true;
        }
        if (mw.lethal && this.invulnTimer <= 0) {
          if (this.applyPlayerDamage(22, 'برخورد با تیغِ متحرک!')) return;
        }
      }
    }

    // Breakable glass walls (Chapter 7+)
    for (const g of this.glassWalls) {
      if (!g.alive) continue;
      const col = circleRectCollision(this.px, this.py, PLAYER_RADIUS, g);
      if (col) {
        g.alive = false;
        soundEngine.playGlassBreak();
        this.shake = Math.max(this.shake, 7);
        this.hitStop = 0.03;
        this.spawnBurst(g.x + g.w / 2, g.y + g.h / 2, 18, '#67e8f9', 230, 'shard');
        this.addPopup(g.x + g.w / 2, g.y, 'خرد شد!', '#67e8f9', 13);
      }
    }

    if (bounced) {
      this.facing = Math.atan2(this.pvy, this.pvx);
      this.spawnBurst(this.px, this.py, 7, this.loadout.primary, 130);
      soundEngine.playRicochet(MAX_BOUNCES + this.loadout.extraDashBounces - this.bouncesLeft);
      this.bouncesLeft -= 1;
      if (this.bouncesLeft < 0) {
        this.dashing = false;
        this.pvx = 0;
        this.pvy = 0;
        this.checkOutOfMoves();
      }
    }

    // Switches (Chapter 5+)
    for (const s of this.switches) {
      if (s.pressed) continue;
      if (Math.hypot(this.px - s.x, this.py - s.y) < PLAYER_RADIUS + 16) {
        s.pressed = true;
        for (const l of this.lasers) {
          if (l.switchId === s.id) {
            l.disabled = true;
            l.active = false;
          }
        }
        soundEngine.playSwitch();
        this.shake = Math.max(this.shake, 5);
        this.spawnBurst(s.x, s.y, 16, s.color, 190);
        this.addPopup(s.x, s.y - 18, 'لیزر قطع شد!', s.color, 13);
      }
    }

    // Portals (Chapter 4+)
    if (this.portalCooldown <= 0) {
      for (const p of this.portals) {
        if (Math.hypot(this.px - p.a.x, this.py - p.a.y) < PLAYER_RADIUS + 16) {
          this.px = p.b.x;
          this.py = p.b.y;
          this.portalCooldown = 0.16;
          this.trail = [];
          soundEngine.playPortal();
          this.spawnBurst(p.a.x, p.a.y, 12, p.color, 160);
          this.spawnBurst(p.b.x, p.b.y, 14, p.color, 180);
          break;
        }
        if (Math.hypot(this.px - p.b.x, this.py - p.b.y) < PLAYER_RADIUS + 16) {
          this.px = p.a.x;
          this.py = p.a.y;
          this.portalCooldown = 0.16;
          this.trail = [];
          soundEngine.playPortal();
          this.spawnBurst(p.b.x, p.b.y, 12, p.color, 160);
          this.spawnBurst(p.a.x, p.a.y, 14, p.color, 180);
          break;
        }
      }
    }

    // Explosive Barrels (Chapter 6+)
    for (const b of this.barrels) {
      if (!b.alive) continue;
      if (Math.hypot(this.px - b.x, this.py - b.y) < PLAYER_RADIUS + b.radius) {
        this.detonateBarrel(b);
      }
    }

    // Enemy hits
    for (const e of this.enemies) {
      if (!e.alive || e.invulnTimer > 0) continue;
      const dx = this.px - e.x;
      const dy = this.py - e.y;
      const d = Math.hypot(dx, dy);
      if (d < PLAYER_RADIUS + e.radius) {
        // Check directional shield (shield enemy or boss with rotating shield)
        const hasShield = e.type === 'shield' || (e.type === 'boss' && (e.shieldSpin || 0) > 0);
        if (hasShield) {
          const hitAngle = Math.atan2(dy, dx);
          const diff = Math.abs(normalizeAngle(hitAngle - e.shieldAngle));
          const shieldHalfArc = e.type === 'boss' ? 0.62 : 0.92;
          if (diff < shieldHalfArc) {
            if (this.loadout.breaksShields) {
              this.spawnBurst(e.x, e.y, 14, '#fde047', 190);
              this.addPopup(e.x, e.y - 30, 'سپر شکسته شد!', '#fde047', 13);
            } else {
              // Bounce off shield!
              const nx = dx / (d || 1);
              const ny = dy / (d || 1);
              this.px = e.x + nx * (PLAYER_RADIUS + e.radius + 3);
              this.py = e.y + ny * (PLAYER_RADIUS + e.radius + 3);
              const dot = this.pvx * nx + this.pvy * ny;
              if (dot < 0) {
                this.pvx -= 2 * dot * nx;
                this.pvy -= 2 * dot * ny;
              }
              this.facing = Math.atan2(this.pvy, this.pvx);
              this.shake = Math.max(this.shake, 6);
              soundEngine.playShieldBounce();
              this.spawnBurst(this.px, this.py, 10, '#e879f9', 160);
              this.addPopup(e.x, e.y - 26, 'سپر! از پشت بزن', '#e879f9', 12);
              continue;
            }
          }
        }

        if (e.type === 'boss') {
          const dmg = this.loadout.bossDamage;
          e.currentHp -= dmg;
          e.invulnTimer = 0.45;
          e.hitFlash = 0.2;
          this.shake = Math.max(this.shake, 11);
          this.hitStop = 0.055;
          const nx = dx / (d || 1);
          const ny = dy / (d || 1);
          this.pvx = nx * DASH_SPEED * 0.82;
          this.pvy = ny * DASH_SPEED * 0.82;
          this.facing = Math.atan2(this.pvy, this.pvx);
          this.spawnBurst(e.x, e.y, 20, this.loadout.primary, 250);
          if (e.currentHp <= 0) {
            e.alive = false;
            this.onEnemyKilled(e);
          } else {
            soundEngine.playBossHit();
            // Boss Phase 2 enrage at <= 40% HP (all 7 Shahnameh bosses!)
            const phase2Threshold = Math.max(2, Math.floor(e.maxHp * 0.4));
            if (e.currentHp <= phase2Threshold && !e.bossPhase2) {
              e.bossPhase2 = true;
              e.enraged = true;
              e.fireRate = Math.max(0.78, (e.fireRate || 1.7) * 0.72);
              this.shake = Math.max(this.shake, 16);
              this.spawnRing(e.x, e.y, 102, '#ef4444');
              this.addPopup(e.x, e.y - 44, 'فاز ۲: خشمِ غرّان!', '#ef4444', 15);
              if (!e.summonedMinion) {
                e.summonedMinion = true;
                const ch = this.level.chapter;
                const summonType =
                  ch === 2
                    ? 'shooter'
                    : ch === 3 || ch === 7
                      ? 'charger'
                      : ch === 5
                        ? 'bomber'
                        : ch === 6
                          ? 'sniper'
                          : 'pouncer';
                const spawnSpot = this.findSafeSpawnSpot(
                  clamp(e.x + (e.x > 180 ? -90 : 90), INNER_LEFT + 32, INNER_RIGHT - 32),
                  232,
                  ENEMY_RADIUS
                );
                this.enemies.push({
                  id: `summon_${Date.now()}`,
                  type: summonType,
                  x: spawnSpot.x,
                  y: spawnSpot.y,
                  alive: true,
                  radius: ENEMY_RADIUS,
                  maxHp: 1,
                  currentHp: 1,
                  fireTimer: 1.9,
                  sniperLock: 0,
                  hitFlash: 0,
                  invulnTimer: 0.4,
                  patrolT: 0,
                  baseX: spawnSpot.x,
                  baseY: spawnSpot.y,
                  shieldAngle: Math.PI / 2,
                  aiState: 'idle',
                  aiTimer: 1.4,
                  lungeVx: 0,
                  lungeVy: 0,
                  enraged: false,
                  bossPhase2: false,
                  summonedMinion: false,
                });
              }
            } else {
              this.addPopup(
                e.x,
                e.y - 38,
                dmg > 1 ? `-${dmg} ضربه سنگین!` : `-1 ضربه (${e.currentHp})`,
                '#fbbf24',
                15
              );
            }
          }
        } else if (e.type === 'brute' && e.currentHp > this.loadout.bossDamage) {
          e.currentHp -= this.loadout.bossDamage;
          e.enraged = true;
          e.invulnTimer = 0.35;
          e.hitFlash = 0.22;
          e.aiState = 'idle';
          e.aiTimer = 0.9;
          const nx = dx / (d || 1);
          const ny = dy / (d || 1);
          this.pvx = nx * DASH_SPEED * 0.8;
          this.pvy = ny * DASH_SPEED * 0.8;
          this.facing = Math.atan2(this.pvy, this.pvx);
          this.shake = Math.max(this.shake, 9);
          this.hitStop = 0.04;
          soundEngine.playBossHit();
          this.spawnBurst(e.x, e.y, 16, '#ef4444', 200);
          this.addPopup(e.x, e.y - 30, 'خشمگین شد!', '#ef4444', 14);
        } else {
          if (e.aiState === 'lunge') {
            this.addPopup(e.x, e.y - 26, 'ضدحمله!', '#fde047', 14);
          }
          e.alive = false;
          this.onEnemyKilled(e);
        }
      }
    }
  }

  private detonateBarrel(barrel: ActiveBarrel) {
    if (!barrel.alive) return;
    barrel.alive = false;
    soundEngine.playExplosion();
    this.shake = Math.max(this.shake, 14);
    this.hitStop = 0.05;
    const blastR = 88 + this.loadout.blastRadiusBonus;
    this.spawnRing(barrel.x, barrel.y, blastR - 6, '#facc15');
    this.spawnBurst(barrel.x, barrel.y, 26, '#f97316', 280);
    this.spawnBurst(barrel.x, barrel.y, 16, '#facc15', 200);
    // Destroy nearby glass walls
    for (const g of this.glassWalls) {
      if (!g.alive) continue;
      if (Math.hypot(g.x + g.w / 2 - barrel.x, g.y + g.h / 2 - barrel.y) < blastR + 24) {
        g.alive = false;
        this.spawnBurst(g.x + g.w / 2, g.y + g.h / 2, 12, '#67e8f9', 200, 'shard');
      }
    }
    // Clear nearby bullets
    this.bullets = this.bullets.filter((b) => Math.hypot(b.x - barrel.x, b.y - barrel.y) > blastR);
    // Damage enemies in blast radius
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (Math.hypot(e.x - barrel.x, e.y - barrel.y) < blastR + e.radius) {
        if (e.type === 'boss') {
          e.currentHp = Math.max(0, e.currentHp - 1);
          e.hitFlash = 0.2;
          if (e.currentHp <= 0) {
            e.alive = false;
            this.onEnemyKilled(e);
          } else {
            this.addPopup(e.x, e.y - 36, 'انفجار -1!', '#facc15', 15);
          }
        } else {
          e.alive = false;
          this.onEnemyKilled(e);
        }
      }
    }
    // Chain-detonate neighboring barrels
    for (const other of this.barrels) {
      if (other.alive && Math.hypot(other.x - barrel.x, other.y - barrel.y) < blastR + other.radius) {
        this.detonateBarrel(other);
      }
    }
  }

  private findSafeSpawnSpot(prefX: number, prefY: number, radius: number): Vec2 {
    const minX = INNER_LEFT + radius + 6;
    const maxX = INNER_RIGHT - radius - 6;
    const minY = INNER_TOP + radius + 48;
    const maxY = INNER_BOTTOM - radius - 6;

    const isSafe = (x: number, y: number): boolean => {
      if (x < minX || x > maxX || y < minY || y > maxY) return false;
      if (Math.hypot(x - this.px, y - this.py) < 64) return false;
      if (this.walls.some((w) => circleRectCollision(x, y, radius + 2, w))) return false;
      if (this.movingWalls.some((mw) => circleRectCollision(x, y, radius + 2, mw))) return false;
      if (this.firePits.some((fp) => Math.hypot(x - fp.x, y - fp.y) < fp.radius + radius + 4)) return false;
      return true;
    };

    const clampedPrefX = clamp(prefX, minX, maxX);
    const clampedPrefY = clamp(prefY, minY, maxY);
    if (isSafe(clampedPrefX, clampedPrefY)) {
      return { x: clampedPrefX, y: clampedPrefY };
    }

    const offsets = [0, 36, -36, 72, -72, 108, -108];
    for (const dy of offsets) {
      for (const dx of offsets) {
        const cx = clamp(clampedPrefX + dx, minX, maxX);
        const cy = clamp(clampedPrefY + dy, minY, maxY);
        if (isSafe(cx, cy)) return { x: cx, y: cy };
      }
    }

    // Fallback scan across arena interior
    for (let y = minY + 12; y <= maxY - 12; y += 32) {
      for (let x = minX + 12; x <= maxX - 12; x += 32) {
        if (isSafe(x, y)) return { x, y };
      }
    }

    return { x: clampedPrefX, y: clampedPrefY };
  }

  private triggerVictory() {
    if (this.status !== 'playing') return;
    this.status = 'won';
    this.dashing = false;
    this.aiming = false;
    this.slowMoActive = false;
    soundEngine.playVictory();
    let stars = 1;
    if (this.moves <= this.level.parMoves) stars += 1;
    if (this.elapsed <= this.level.parTime) stars += 1;
    const bonus = this.comboMax >= 2 ? Math.min(4, this.comboMax) : 0;
    const starBonus = stars === 3 ? 3 : 0;
    const isDaily = this.level.id === 9001;
    const coins =
      this.level.rewardCoins <= 0
        ? 0
        : isDaily
          ? this.level.rewardCoins
          : this.level.rewardCoins + starBonus + bonus;
    this.emitHud(stars, coins);
    this.callbacks.onWin(stars, coins, this.elapsed, this.moves);
  }

  private onEnemyKilled(e: ActiveEnemy) {
    this.combo += 1;
    this.comboMax = Math.max(this.comboMax, this.combo);
    this.callbacks.onEnemySlain?.(this.combo);
    this.hitStop = 0.045;
    this.shake = Math.max(this.shake, e.type === 'boss' ? 16 : 8.5);
    soundEngine.playKill(this.combo);

    this.spawnBurst(e.x, e.y, e.type === 'boss' ? 38 : 18, e.type === 'boss' ? '#ff2d78' : this.loadout.primary, 240);
    this.spawnRing(e.x, e.y, e.type === 'boss' ? 92 : 46, this.loadout.primary);

    if (e.type === 'bomber') {
      // Bomber explodes on death, clearing nearby bullets/enemies
      this.spawnRing(e.x, e.y, 70, '#facc15');
      this.bullets = this.bullets.filter((b) => Math.hypot(b.x - e.x, b.y - e.y) > 74);
    }

    if (this.combo >= 3) {
      this.spawnRing(this.px, this.py, 115, '#fde047');
      this.shake = Math.max(this.shake, 15);
      this.addPopup(e.x, e.y - 32, `خشمِ رستم! ${this.combo}×`, '#fde047', 18);
    } else if (this.combo >= 2) {
      this.addPopup(e.x, e.y - 24, `${this.combo}× کمبو!`, '#facc15', 16);
    } else if (e.type === 'boss') {
      this.addPopup(
        e.x,
        e.y - 30,
        this.level.bossName ? `${this.level.bossName} شکست خورد!` : 'سردسته شکست خورد!',
        '#00f5ff',
        17
      );
    }

    // Check Victory
    const remaining = this.enemies.filter((x) => x.alive).length;
    if (remaining === 0 && this.status === 'playing') {
      this.triggerVictory();
    }
  }

  private updateEnemies(dt: number) {
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.invulnTimer > 0) e.invulnTimer -= dt;

      // Patrol movement
      if (e.patrol && e.patrol.length >= 2) {
        e.patrolT += dt * (e.type === 'boss' ? 1.15 : 1.0);
        const t = (Math.sin(e.patrolT) + 1) / 2;
        e.x = e.patrol[0].x + (e.patrol[1].x - e.patrol[0].x) * t;
        e.y = e.patrol[0].y + (e.patrol[1].y - e.patrol[0].y) * t;
      }

      // Shield rotation for bosses
      if (e.type === 'boss' && (e.shieldSpin || 0) > 0) {
        e.shieldAngle = normalizeAngle(e.shieldAngle + (e.shieldSpin || 0) * dt);
      }

      // Aggressive Predator AI: Pouncer, Enraged Brute, and Meteor Charger
      if (
        e.type === 'pouncer' ||
        e.type === 'charger' ||
        (e.type === 'brute' && e.enraged) ||
        (e.type === 'boss' && e.bossPhase2)
      ) {
        const isCharger = e.type === 'charger';
        e.aiTimer -= dt;
        if (e.aiState === 'idle') {
          if (e.aiTimer <= 0) {
            e.aiState = 'telegraph';
            e.aiTimer = isCharger ? 1.05 : 0.65;
            e.angle = Math.atan2(this.py - e.y, this.px - e.x);
          }
        } else if (e.aiState === 'telegraph') {
          if (e.type !== 'charger') {
            e.angle = Math.atan2(this.py - e.y, this.px - e.x);
          }
          if (e.aiTimer <= 0) {
            const ang = e.angle ?? Math.atan2(this.py - e.y, this.px - e.x);
            const spd = isCharger ? 440 : e.type === 'boss' ? 280 : 255;
            e.lungeVx = Math.cos(ang) * spd;
            e.lungeVy = Math.sin(ang) * spd;
            e.aiState = 'lunge';
            e.aiTimer = isCharger ? 0.56 : 0.42;
            this.spawnBurst(e.x, e.y, 8, isCharger ? '#ef4444' : '#f97316', 110);
          }
        } else if (e.aiState === 'lunge') {
          e.x += e.lungeVx * dt;
          e.y += e.lungeVy * dt;
          if (e.x - e.radius < INNER_LEFT) {
            e.x = INNER_LEFT + e.radius;
            e.lungeVx = Math.abs(e.lungeVx) * 0.6;
          } else if (e.x + e.radius > INNER_RIGHT) {
            e.x = INNER_RIGHT - e.radius;
            e.lungeVx = -Math.abs(e.lungeVx) * 0.6;
          }
          if (e.y - e.radius < INNER_TOP) {
            e.y = INNER_TOP + e.radius;
            e.lungeVy = Math.abs(e.lungeVy) * 0.6;
          } else if (e.y + e.radius > INNER_BOTTOM) {
            e.y = INNER_BOTTOM - e.radius;
            e.lungeVy = -Math.abs(e.lungeVy) * 0.6;
          }
          // Collide lunging enemy with solid interior walls & moving walls
          for (const w of this.walls) {
            const col = circleRectCollision(e.x, e.y, e.radius, w);
            if (col) {
              e.x += col.nx * (col.pen + 1);
              e.y += col.ny * (col.pen + 1);
              const dot = e.lungeVx * col.nx + e.lungeVy * col.ny;
              if (dot < 0) {
                e.lungeVx = (e.lungeVx - 2 * dot * col.nx) * 0.6;
                e.lungeVy = (e.lungeVy - 2 * dot * col.ny) * 0.6;
              }
            }
          }
          for (const mw of this.movingWalls) {
            const col = circleRectCollision(e.x, e.y, e.radius, mw);
            if (col) {
              e.x += col.nx * (col.pen + 1);
              e.y += col.ny * (col.pen + 1);
              const dot = e.lungeVx * col.nx + e.lungeVy * col.ny;
              if (dot < 0) {
                e.lungeVx = (e.lungeVx - 2 * dot * col.nx) * 0.6;
                e.lungeVy = (e.lungeVy - 2 * dot * col.ny) * 0.6;
              }
            }
          }
          // Damage player if NOT dashing
          if (!this.dashing && this.invulnTimer <= 0) {
            const pd = Math.hypot(this.px - e.x, this.py - e.y);
            if (pd < PLAYER_RADIUS + e.radius - 2) {
              if (
                this.applyPlayerDamage(
                  isCharger ? 24 : 20,
                  isCharger ? 'یورش شهابی کمین‌گر!' : 'حملهٔ ناگهانی شیر!'
                )
              ) {
                return;
              }
            }
          }
          if (e.aiTimer <= 0) {
            // Safety push-out so an enemy can never rest inside a wall or out of bounds
            for (const w of this.walls) {
              const col = circleRectCollision(e.x, e.y, e.radius, w);
              if (col) {
                e.x += col.nx * (col.pen + 1);
                e.y += col.ny * (col.pen + 1);
              }
            }
            e.x = clamp(e.x, INNER_LEFT + e.radius, INNER_RIGHT - e.radius);
            e.y = clamp(e.y, INNER_TOP + e.radius, INNER_BOTTOM - e.radius);
            e.aiState = 'idle';
            e.aiTimer = isCharger
              ? e.fireRate || 2.1
              : e.type === 'boss'
                ? 2.2
                : e.fireRate || 2.2;
          }
        }
      }

      // Aiming / shooting logic
      if (e.type === 'shooter' || e.type === 'boss') {
        e.fireTimer -= dt;
        if (e.fireTimer <= 0) {
          e.fireTimer = e.fireRate || 2.1;
          const ang = Math.atan2(this.py - e.y, this.px - e.x);
          if (e.type === 'boss') {
            const count = this.level.chapter >= 7 ? 3 : 2;
            const spread = 0.34;
            for (let k = 0; k < count; k++) {
              const a = ang + (k - (count - 1) / 2) * spread;
              const spd = 190 + this.level.chapter * 7;
              this.bullets.push({
                x: e.x + Math.cos(a) * (e.radius + 6),
                y: e.y + Math.sin(a) * (e.radius + 6),
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd,
                radius: 6,
                color: '#ff2d78',
                portalCooldown: 0,
                life: 5,
              });
            }
          } else {
            const spd = 225;
            this.bullets.push({
              x: e.x + Math.cos(ang) * (e.radius + 6),
              y: e.y + Math.sin(ang) * (e.radius + 6),
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              radius: 5.5,
              color: '#ff6b35',
              portalCooldown: 0,
              life: 4.5,
            });
          }
        }
      }

      // Sniper tracking laser & high-speed shot
      if (e.type === 'sniper') {
        e.angle = Math.atan2(this.py - e.y, this.px - e.x);
        e.fireTimer -= dt;
        if (e.fireTimer < 1.15 && e.fireTimer > 0) {
          e.sniperLock = 1 - e.fireTimer / 1.15;
        } else {
          e.sniperLock = 0;
        }
        if (e.fireTimer <= 0) {
          e.fireTimer = e.fireRate || 2.6;
          const a = e.angle;
          this.bullets.push({
            x: e.x + Math.cos(a) * (e.radius + 6),
            y: e.y + Math.sin(a) * (e.radius + 6),
            vx: Math.cos(a) * 420,
            vy: Math.sin(a) * 420,
            radius: 5,
            color: '#ef4444',
            portalCooldown: 0,
            life: 2.5,
          });
          this.spawnBurst(e.x + Math.cos(a) * 18, e.y + Math.sin(a) * 18, 6, '#ef4444', 120);
        }
      }
    }
  }

  private updateBullets(dt: number) {
    const alive: Bullet[] = [];
    for (const b of this.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.portalCooldown > 0) b.portalCooldown -= dt;

      if (
        b.life <= 0 ||
        b.x < INNER_LEFT ||
        b.x > INNER_RIGHT ||
        b.y < INNER_TOP ||
        b.y > INNER_BOTTOM
      ) {
        this.spawnBurst(b.x, b.y, 4, b.color, 70);
        continue;
      }

      let hitWall = false;
      for (const w of this.walls) {
        if (circleRectCollision(b.x, b.y, b.radius, w)) {
          hitWall = true;
          break;
        }
      }
      if (!hitWall) {
        for (const mw of this.movingWalls) {
          if (circleRectCollision(b.x, b.y, b.radius, mw)) {
            hitWall = true;
            break;
          }
        }
      }
      if (hitWall) {
        this.spawnBurst(b.x, b.y, 4, b.color, 80);
        continue;
      }

      // Portal teleport for bullets
      if (b.portalCooldown <= 0) {
        for (const p of this.portals) {
          if (Math.hypot(b.x - p.a.x, b.y - p.a.y) < 18) {
            b.x = p.b.x;
            b.y = p.b.y;
            b.portalCooldown = 0.25;
            break;
          }
          if (Math.hypot(b.x - p.b.x, b.y - p.b.y) < 18) {
            b.x = p.a.x;
            b.y = p.a.y;
            b.portalCooldown = 0.25;
            break;
          }
        }
      }

      // Player collision: slicing while dashing, death while idle!
      const dPlayer = Math.hypot(b.x - this.px, b.y - this.py);
      if (dPlayer < PLAYER_RADIUS + b.radius + (this.dashing ? 5 : 0)) {
        if (this.dashing) {
          soundEngine.playBulletSlice();
          this.spawnBurst(b.x, b.y, 10, '#ffffff', 160);
          this.addPopup(b.x, b.y - 12, 'برش!', this.loadout.primary, 11);
          continue;
        } else if (this.invulnTimer <= 0) {
          if (this.applyPlayerDamage(16, 'اصابت گلوله!')) return;
          continue;
        }
      }

      alive.push(b);
    }
    this.bullets = alive;
  }

  private checkOutOfMoves() {
    if (this.status !== 'playing') return;
    const remaining = this.enemies.filter((e) => e.alive).length;
    if (remaining > 0 && this.moves >= this.maxMoves) {
      this.triggerLoss('تعداد برش‌های مجاز تمام شد!', false);
    }
  }

  private applyPlayerDamage(amount: number, reason: string): boolean {
    if (this.status !== 'playing' || this.invulnTimer > 0) return false;
    // Armory shield absorbs hit completely first!
    if (this.shieldCharges > 0) {
      this.shieldCharges -= 1;
      this.invulnTimer = 1.1;
      soundEngine.playShieldBounce();
      this.shake = Math.max(this.shake, 9);
      this.spawnRing(this.px, this.py, 56, '#38bdf8');
      this.spawnBurst(this.px, this.py, 18, '#fbbf24', 210);
      this.addPopup(this.px, this.py - 30, 'سپر ضربه را دفع کرد!', '#fde047', 14);
      this.bullets = this.bullets.filter((b) => Math.hypot(b.x - this.px, b.y - this.py) > 85);
      this.emitHud();
      return false;
    }

    const reducedAmount = Math.max(
      5,
      Math.round(amount * (1 - (this.loadout.damageReduction || 0)))
    );
    this.playerHp = Math.max(0, this.playerHp - reducedAmount);
    this.playerHitFlash = 0.28;
    this.invulnTimer = 0.95;
    this.shake = Math.max(this.shake, 11);
    this.spawnBurst(this.px, this.py, 16, '#ef4444', 190);
    this.spawnRing(this.px, this.py, 48, '#ef4444');
    this.bullets = this.bullets.filter((b) => Math.hypot(b.x - this.px, b.y - this.py) > 75);

    if (this.playerHp <= 0) {
      this.triggerLoss(reason, false);
      return true;
    }

    soundEngine.playHurt();
    this.addPopup(this.px, this.py - 30, `-${reducedAmount} جان!`, '#fb7185', 15);
    this.emitHud();
    return false;
  }

  private updateHealthChalice(rawDt: number) {
    if (this.healthChalice) {
      this.healthChalice.timer -= rawDt;
      if (Math.hypot(this.px - this.healthChalice.x, this.py - this.healthChalice.y) < PLAYER_RADIUS + 20) {
        this.collectHealthChalice();
        return;
      }
      if (this.healthChalice.timer <= 0) {
        this.spawnBurst(this.healthChalice.x, this.healthChalice.y, 10, '#ef4444', 100);
        this.healthChalice = null;
        this.chaliceCooldown = 6;
      }
      return;
    }

    const isCampaignFinalThree =
      this.level.id >= 1 &&
      this.level.id <= 105 &&
      ((this.level.id - 1) % LEVELS_PER_KHAN) + 1 >= 13;
    const isHighStakes = isCampaignFinalThree || this.level.isBoss;
    const eligible = isHighStakes || this.level.id >= 6 || this.level.chapter >= 2;
    const maxSpawns = isHighStakes ? 3 : 1;
    const lowHpThreshold = this.playerMaxHp * 0.4;
    if (
      !eligible ||
      this.chaliceSpawnCount >= maxSpawns ||
      this.chaliceCooldown > 0 ||
      this.playerHp <= 0 ||
      this.playerHp >= lowHpThreshold
    ) {
      return;
    }

    // Find a clear safe spot for the 5-second Health Chalice
    for (let attempt = 0; attempt < 40; attempt++) {
      const cx = INNER_LEFT + 44 + Math.random() * (INNER_RIGHT - INNER_LEFT - 88);
      const cy = INNER_TOP + 96 + Math.random() * (INNER_BOTTOM - INNER_TOP - 190);
      if (Math.hypot(cx - this.px, cy - this.py) < 92) continue;
      if (this.walls.some((w) => circleRectCollision(cx, cy, 24, w))) continue;
      if (this.movingWalls.some((mw) => circleRectCollision(cx, cy, 24, mw))) continue;
      if (this.firePits.some((fp) => Math.hypot(cx - fp.x, cy - fp.y) < fp.radius + 28)) continue;

      this.healthChalice = { x: cx, y: cy, timer: 5.0, maxTimer: 5.0 };
      this.chaliceSpawnCount += 1;
      soundEngine.playHeal();
      this.spawnRing(cx, cy, 42, '#fbbf24');
      const countText =
        maxSpawns === 3 ? ` (${this.chaliceSpawnCount}/۳)` : '';
      this.addPopup(cx, cy - 28, `جامِ خون${countText}! (۵ ثانیه)`, '#fde047', 13);
      break;
    }
  }

  private collectHealthChalice() {
    if (!this.healthChalice) return;
    const { x, y } = this.healthChalice;
    const missing = Math.max(0, this.playerMaxHp - this.playerHp);
    const heal = Math.max(10, Math.round(missing * 0.5));
    this.playerHp = Math.min(this.playerMaxHp, this.playerHp + heal);
    this.healthChalice = null;
    this.chaliceCooldown = 6;
    soundEngine.playHeal();
    this.spawnRing(x, y, 54, '#34d399');
    this.spawnBurst(x, y, 20, '#ef4444', 180);
    this.spawnBurst(x, y, 12, '#fde047', 150);
    this.addPopup(x, y - 28, `+${heal} جان (جامِ خون)!`, '#6ee7b7', 15);
    this.emitHud();
  }

  private triggerLoss(reason: string, canBlockWithShield = true) {
    if (this.status !== 'playing') return;
    if (canBlockWithShield && this.shieldCharges > 0) {
      this.shieldCharges -= 1;
      this.invulnTimer = 1.3;
      soundEngine.playShieldBounce();
      this.shake = Math.max(this.shake, 9);
      this.spawnRing(this.px, this.py, 56, '#38bdf8');
      this.spawnBurst(this.px, this.py, 18, '#fbbf24', 210);
      this.addPopup(this.px, this.py - 30, 'سپر ضربه را دفع کرد!', '#fde047', 14);
      this.bullets = this.bullets.filter((b) => Math.hypot(b.x - this.px, b.y - this.py) > 95);
      this.emitHud();
      return;
    }
    this.status = 'lost';
    this.lostReason = reason;
    this.dashing = false;
    this.aiming = false;
    this.slowMoActive = false;
    this.shake = 14;
    soundEngine.playDeath();
    this.spawnBurst(this.px, this.py, 26, '#ff2d78', 240);
    this.emitHud();
    this.callbacks.onLose(reason);
  }

  private emitHud(earnedStars = 0, earnedCoins = 0) {
    const boss = this.enemies.find((e) => e.type === 'boss');
    const maxSlowMo = this.level.slowMoLimit * this.loadout.slowMoBonus;
    this.callbacks.onHudUpdate({
      status: this.status,
      moves: this.moves,
      parMoves: this.level.parMoves,
      maxMoves: this.maxMoves,
      movesLeft: Math.max(0, this.maxMoves - this.moves),
      shieldCharges: this.shieldCharges,
      shieldMax: this.shieldMax,
      playerHp: this.playerHp,
      playerMaxHp: this.playerMaxHp,
      elapsed: this.elapsed,
      parTime: this.level.parTime,
      enemiesLeft: this.enemies.filter((e) => e.alive).length,
      enemiesTotal: this.enemies.length,
      slowMoRatio: this.level.slowMoLimit > 0 ? this.slowMoEnergy / maxSlowMo : 1,
      slowMoLimited: this.level.slowMoLimit > 0,
      bossHp: boss ? boss.currentHp : 0,
      bossMaxHp: boss ? boss.maxHp : 0,
      bossName: boss ? this.level.bossName : undefined,
      revivedOnce: this.revivedOnce,
      hintUsed: this.showHint,
      comboMax: this.comboMax,
      earnedStars,
      earnedCoins,
      lostReason: this.lostReason,
      isFirstTimeWin: false,
    });
  }

  private spawnBurst(
    x: number,
    y: number,
    count: number,
    color: string,
    speed: number,
    shape: 'circle' | 'shard' = 'circle'
  ) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.75) * speed;
      const maxLife = 0.25 + Math.random() * 0.35;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: shape === 'shard' ? 4 + Math.random() * 4 : 2 + Math.random() * 3.5,
        color: this.loadout.particleColors.includes(color)
          ? color
          : i % 3 === 0
            ? '#ffffff'
            : color,
        life: maxLife,
        maxLife,
        shape,
      });
    }
  }

  private spawnRing(x: number, y: number, radius: number, color: string) {
    this.particles.push({
      x,
      y,
      vx: radius,
      vy: 0,
      size: 6,
      color,
      life: 0.32,
      maxLife: 0.32,
      shape: 'ring',
    });
  }

  private addPopup(x: number, y: number, text: string, color: string, size = 14) {
    this.popups.push({
      x,
      y,
      vy: -38,
      text,
      color,
      life: 0.85,
      maxLife: 0.85,
      size,
    });
  }

  private updateParticles(dt: number) {
    const alive: Particle[] = [];
    for (const p of this.particles) {
      p.life -= dt;
      if (p.life <= 0) continue;
      if (p.shape !== 'ring') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
      alive.push(p);
    }
    this.particles = alive;
  }

  private updatePopups(dt: number) {
    const alive: FloatingText[] = [];
    for (const f of this.popups) {
      f.life -= dt;
      if (f.life <= 0) continue;
      f.y += f.vy * dt;
      alive.push(f);
    }
    this.popups = alive;
  }

  /** Simulates the raycast trajectory with wall bounces & portal pass-through */
  private computeTrajectory(startDir: Vec2, maxBounces = 3): Vec2[][] {
    const segments: Vec2[][] = [];
    let currentSeg: Vec2[] = [{ x: this.px, y: this.py }];
    let x = this.px;
    let y = this.py;
    let dx = startDir.x;
    let dy = startDir.y;
    const step = 6;
    let bounces = 0;
    let pCd = 0;

    for (let i = 0; i < 160; i++) {
      x += dx * step;
      y += dy * step;
      if (pCd > 0) pCd -= step;

      let hit = false;
      if (x - PLAYER_RADIUS < INNER_LEFT) {
        x = INNER_LEFT + PLAYER_RADIUS;
        dx = Math.abs(dx);
        hit = true;
      } else if (x + PLAYER_RADIUS > INNER_RIGHT) {
        x = INNER_RIGHT - PLAYER_RADIUS;
        dx = -Math.abs(dx);
        hit = true;
      }
      if (y - PLAYER_RADIUS < INNER_TOP) {
        y = INNER_TOP + PLAYER_RADIUS;
        dy = Math.abs(dy);
        hit = true;
      } else if (y + PLAYER_RADIUS > INNER_BOTTOM) {
        y = INNER_BOTTOM - PLAYER_RADIUS;
        dy = -Math.abs(dy);
        hit = true;
      }

      if (!hit) {
        for (const w of this.walls) {
          const col = circleRectCollision(x, y, PLAYER_RADIUS, w);
          if (col) {
            x += col.nx * col.pen;
            y += col.ny * col.pen;
            const dot = dx * col.nx + dy * col.ny;
            if (dot < 0) {
              dx -= 2 * dot * col.nx;
              dy -= 2 * dot * col.ny;
              hit = true;
              break;
            }
          }
        }
      }
      if (!hit) {
        for (const mw of this.movingWalls) {
          const col = circleRectCollision(x, y, PLAYER_RADIUS, mw);
          if (col) {
            x += col.nx * col.pen;
            y += col.ny * col.pen;
            const dot = dx * col.nx + dy * col.ny;
            if (dot < 0) {
              dx -= 2 * dot * col.nx;
              dy -= 2 * dot * col.ny;
              hit = true;
              break;
            }
          }
        }
      }

      currentSeg.push({ x, y });

      // Portal jump in preview
      if (pCd <= 0) {
        for (const p of this.portals) {
          if (Math.hypot(x - p.a.x, y - p.a.y) < PLAYER_RADIUS + 14) {
            segments.push(currentSeg);
            x = p.b.x;
            y = p.b.y;
            currentSeg = [{ x, y }];
            pCd = 42;
            break;
          }
          if (Math.hypot(x - p.b.x, y - p.b.y) < PLAYER_RADIUS + 14) {
            segments.push(currentSeg);
            x = p.a.x;
            y = p.a.y;
            currentSeg = [{ x, y }];
            pCd = 42;
            break;
          }
        }
      }

      if (hit) {
        bounces += 1;
        if (bounces > maxBounces) break;
      }
    }
    segments.push(currentSeg);
    return segments;
  }

  private render() {
    const ctx = this.ctx;
    const vw = this.canvas.clientWidth;
    const vh = this.canvas.clientHeight;
    ctx.clearRect(0, 0, vw, vh);

    ctx.save();
    const sx = (Math.random() - 0.5) * this.shake;
    const sy = (Math.random() - 0.5) * this.shake;
    ctx.translate(this.offsetX + sx, this.offsetY + sy);
    ctx.scale(this.scale, this.scale);

    // Arena backdrop (dedicated Khan 1–7 illustrated artwork)
    const illustrated = this.isIllustratedLevel();
    const bgImg = this.getActiveBg();
    if (illustrated && bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      const imgRatio = bgImg.naturalWidth / bgImg.naturalHeight;
      const arenaRatio = ARENA_W / ARENA_H;
      let sw = bgImg.naturalWidth;
      let sh = bgImg.naturalHeight;
      let sx0 = 0;
      let sy0 = 0;
      if (imgRatio > arenaRatio) {
        sw = sh * arenaRatio;
        sx0 = (bgImg.naturalWidth - sw) / 2;
      } else {
        sh = sw / arenaRatio;
        sy0 = (bgImg.naturalHeight - sh) / 2;
      }
      ctx.drawImage(bgImg, sx0, sy0, sw, sh, 0, 0, ARENA_W, ARENA_H);
      // Subtle atmospheric contrast veil so tokens & aim line pop clearly
      ctx.fillStyle = 'rgba(14, 8, 5, 0.24)';
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    } else {
      const grad = ctx.createRadialGradient(ARENA_W / 2, ARENA_H * 0.42, 30, ARENA_W / 2, ARENA_H / 2, 420);
      grad.addColorStop(0, this.bgTint);
      grad.addColorStop(1, '#0b0705');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);

      // Subtle warm geometric grid
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = INNER_LEFT; x <= INNER_RIGHT; x += 36) {
        ctx.moveTo(x, INNER_TOP);
        ctx.lineTo(x, INNER_BOTTOM);
      }
      for (let y = INNER_TOP; y <= INNER_BOTTOM; y += 36) {
        ctx.moveTo(INNER_LEFT, y);
        ctx.lineTo(INNER_RIGHT, y);
      }
      ctx.stroke();
    }

    // Floating warm ember motes
    ctx.save();
    for (const em of this.embers) {
      ctx.globalAlpha = 0.28 + 0.35 * Math.sin(this.worldTime * 3 + em.phase);
      ctx.fillStyle = em.phase > 3 ? '#fde047' : '#f97316';
      ctx.beginPath();
      ctx.arc(em.x, em.y, em.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Slow-mo golden pulse overlay
    if (this.slowMoActive) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.08)';
      ctx.fillRect(INNER_LEFT, INNER_TOP, INNER_RIGHT - INNER_LEFT, INNER_BOTTOM - INNER_TOP);
    }

    // Outer ornate bronze-gold border frame
    if (!illustrated) {
      ctx.fillStyle = '#140c08';
      ctx.fillRect(0, 0, ARENA_W, WALL_PAD);
      ctx.fillRect(0, ARENA_H - WALL_PAD, ARENA_W, WALL_PAD);
      ctx.fillRect(0, 0, WALL_PAD, ARENA_H);
      ctx.fillRect(ARENA_W - WALL_PAD, 0, WALL_PAD, ARENA_H);
    }

    ctx.strokeStyle = this.slowMoActive ? '#fde047' : this.accent;
    ctx.lineWidth = illustrated ? 3 : 2.5;
    ctx.shadowColor = this.slowMoActive ? '#fde047' : this.accent;
    ctx.shadowBlur = this.slowMoActive ? 16 : 9;
    ctx.strokeRect(INNER_LEFT, INNER_TOP, INNER_RIGHT - INNER_LEFT, INNER_BOTTOM - INNER_TOP);
    ctx.shadowBlur = 0;

    // Portals
    for (const p of this.portals) {
      this.drawPortal(p.a.x, p.a.y, p.color);
      this.drawPortal(p.b.x, p.b.y, p.color);
    }

    // Switches
    for (const s of this.switches) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(s.x, s.y, 13, 0, Math.PI * 2);
      ctx.fillStyle = s.pressed ? 'rgba(52, 211, 153, 0.25)' : `${s.color}33`;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = s.pressed ? '#34d399' : s.color;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 10;
      ctx.stroke();
      ctx.fillStyle = ctx.strokeStyle;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.pressed ? 4 : 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Lasers
    for (const l of this.lasers) {
      if (l.disabled) continue;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      if (l.active) {
        ctx.strokeStyle = '#ff2d78';
        ctx.lineWidth = 5;
        ctx.shadowColor = '#ff2d78';
        ctx.shadowBlur = 14;
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else {
        ctx.setLineDash([6, 8]);
        ctx.strokeStyle = 'rgba(255, 45, 120, 0.35)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Floor Fire Pits (animated glowing lava pools)
    for (const fp of this.firePits) {
      const pulse = 1 + Math.sin(this.worldTime * 6 + fp.x) * 0.06;
      ctx.save();
      const fg = ctx.createRadialGradient(fp.x, fp.y, 4, fp.x, fp.y, fp.radius * pulse);
      fg.addColorStop(0, '#fef08a');
      fg.addColorStop(0.45, '#f97316');
      fg.addColorStop(0.85, 'rgba(185, 28, 28, 0.85)');
      fg.addColorStop(1, 'rgba(127, 29, 29, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(fp.x, fp.y, fp.radius * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(fp.x, fp.y, fp.radius, this.worldTime * 1.5, this.worldTime * 1.5 + Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Solid interior walls & lethal spiked walls
    for (const w of this.walls) {
      ctx.save();
      if (w.lethal) {
        ctx.fillStyle = '#450a0a';
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#dc2626';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.roundRect(w.x, w.y, w.w, w.h, 6);
        ctx.fill();
        ctx.stroke();
        // Diagonal warning stripes / spikes shimmer
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let sx = w.x + 6; sx < w.x + w.w; sx += 14) {
          ctx.moveTo(sx, w.y + 3);
          ctx.lineTo(sx - 5, w.y + w.h - 3);
        }
        ctx.stroke();
      } else if (illustrated && this.rockImg.complete && this.rockImg.naturalWidth > 0) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 6;
        ctx.beginPath();
        ctx.roundRect(w.x, w.y, w.w, w.h, 8);
        ctx.fillStyle = '#1c120b';
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(w.x, w.y, w.w, w.h, 8);
        ctx.clip();
        const nw = this.rockImg.naturalWidth;
        const nh = this.rockImg.naturalHeight;
        ctx.drawImage(
          this.rockImg,
          nw * 0.14,
          nh * 0.22,
          nw * 0.72,
          nh * 0.56,
          w.x,
          w.y,
          w.w,
          w.h
        );
        ctx.restore();

        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(w.x, w.y, w.w, w.h, 8);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#241710';
        ctx.strokeStyle = this.accent;
        ctx.lineWidth = 2;
        ctx.shadowColor = this.accent;
        ctx.shadowBlur = 6;
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.strokeRect(w.x, w.y, w.w, w.h);
      }
      ctx.restore();
    }

    // Moving walls (stone gates or red lethal spiked blades)
    for (const mw of this.movingWalls) {
      ctx.save();
      if (mw.lethal) {
        ctx.fillStyle = '#5f0d0d';
        ctx.strokeStyle = '#ff2d55';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.roundRect(mw.x, mw.y, mw.w, mw.h, 7);
        ctx.fill();
        ctx.stroke();
        // Spiked teeth along top & bottom
        ctx.fillStyle = '#fbbf24';
        ctx.shadowBlur = 0;
        for (let tx = mw.x + 8; tx < mw.x + mw.w - 6; tx += 14) {
          ctx.beginPath();
          ctx.moveTo(tx - 4, mw.y);
          ctx.lineTo(tx, mw.y - 6);
          ctx.lineTo(tx + 4, mw.y);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(tx - 4, mw.y + mw.h);
          ctx.lineTo(tx, mw.y + mw.h + 6);
          ctx.lineTo(tx + 4, mw.y + mw.h);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = '#2a1a10';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.roundRect(mw.x, mw.y, mw.w, mw.h, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
        ctx.fillRect(mw.x + 6, mw.y + mw.h / 2 - 2, mw.w - 12, 4);
      }
      ctx.restore();
    }

    // Breakable glass walls
    for (const g of this.glassWalls) {
      if (!g.alive) continue;
      ctx.save();
      ctx.fillStyle = 'rgba(103, 232, 249, 0.25)';
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2;
      ctx.fillRect(g.x, g.y, g.w, g.h);
      ctx.strokeRect(g.x, g.y, g.w, g.h);
      ctx.beginPath();
      ctx.moveTo(g.x + 4, g.y + 4);
      ctx.lineTo(g.x + g.w - 4, g.y + g.h - 4);
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }

    // Explosive barrels
    for (const b of this.barrels) {
      if (!b.alive) continue;
      ctx.save();
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fillStyle = '#7c2d12';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#facc15';
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 10;
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', b.x, b.y + 1);
      ctx.restore();
    }

    // Golden Hint trajectory line
    if (this.showHint && this.level.hintDir && this.status === 'playing') {
      const segs = this.computeTrajectory(this.level.hintDir, 2);
      ctx.save();
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 10;
      for (const seg of segs) {
        if (seg.length < 2) continue;
        ctx.beginPath();
        ctx.moveTo(seg[0].x, seg[0].y);
        for (let i = 1; i < seg.length; i++) ctx.lineTo(seg[i].x, seg[i].y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Aim trajectory preview (scaled by equipped Helmet previewBounces)
    if (this.aiming && this.aimValid && this.status === 'playing') {
      const segs = this.computeTrajectory(this.aimDir, this.loadout.previewBounces);
      ctx.save();
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = this.loadout.primary;
      ctx.shadowColor = this.loadout.primary;
      ctx.shadowBlur = 12;
      for (const seg of segs) {
        if (seg.length < 2) continue;
        ctx.beginPath();
        ctx.moveTo(seg[0].x, seg[0].y);
        for (let i = 1; i < seg.length; i++) ctx.lineTo(seg[i].x, seg[i].y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Shadow clone
    if (this.cloneActive) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.clonePos.x, this.clonePos.y, 12, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(129, 140, 248, 0.35)';
      ctx.fill();
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#818cf8';
      ctx.shadowBlur = 14;
      ctx.stroke();
      ctx.restore();
    }

    // Enemies
    for (const e of this.enemies) {
      if (!e.alive) continue;
      this.drawEnemy(e);
    }

    // Bullets
    for (const b of this.bullets) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = b.color;
      ctx.stroke();
      ctx.restore();
    }

    // Player blade ribbon trail
    if (this.trail.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 0; i < this.trail.length - 1; i++) {
        const a = 1 - i / this.trail.length;
        ctx.beginPath();
        ctx.moveTo(this.trail[i].x, this.trail[i].y);
        ctx.lineTo(this.trail[i + 1].x, this.trail[i + 1].y);
        ctx.strokeStyle = this.loadout.primary;
        ctx.globalAlpha = a * (this.dashing ? 0.85 : 0.35);
        ctx.lineWidth = Math.max(1.5, a * (this.dashing ? 16 : 7));
        ctx.stroke();
      }
      ctx.restore();
    }

    // Player avatar (uses active Shahnameh Hero portrait!)
    const activeHeroImg =
      this.loadout.heroId !== 'rostam' && this.mythSprites[this.loadout.heroId]
        ? this.mythSprites[this.loadout.heroId]
        : this.rostamImg;
    if (this.status !== 'lost') {
      ctx.save();
      ctx.translate(this.px, this.py);
      if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 14) % 2 === 0) {
        ctx.globalAlpha = 0.55;
      }

      if (illustrated && activeHeroImg.complete && activeHeroImg.naturalWidth > 0) {
        const tokenR = 23;
        // Directional spear/mace arrow indicator around token
        ctx.save();
        ctx.rotate(this.facing + Math.PI / 2);
        ctx.fillStyle = '#fde047';
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(0, -tokenR - 11);
        ctx.lineTo(7, -tokenR + 1);
        ctx.lineTo(-7, -tokenR + 1);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Ground shadow
        ctx.beginPath();
        ctx.arc(0, 5, tokenR + 2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.58)';
        ctx.fill();

        // Golden aura ring
        ctx.beginPath();
        ctx.arc(0, 0, tokenR + 2, 0, Math.PI * 2);
        ctx.fillStyle = '#1c120a';
        ctx.fill();

        // Circularly clipped active hero portrait
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, tokenR, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(activeHeroImg, -tokenR - 3, -tokenR - 2, (tokenR + 3) * 2, (tokenR + 3) * 2);
        ctx.restore();

        if (this.playerHitFlash > 0) {
          ctx.beginPath();
          ctx.arc(0, 0, tokenR, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(239, 68, 68, 0.55)';
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(0, 0, tokenR + 1, 0, Math.PI * 2);
        ctx.strokeStyle = this.dashing ? '#fef08a' : this.loadout.primary;
        ctx.lineWidth = this.dashing ? 3.5 : 3;
        ctx.shadowColor = this.loadout.primary;
        ctx.shadowBlur = this.dashing ? 22 : 14;
        ctx.stroke();

        // Active shield outer glowing ring when player has shield charges
        if (this.shieldCharges > 0) {
          ctx.beginPath();
          ctx.arc(0, 0, tokenR + 6, 0, Math.PI * 2);
          ctx.strokeStyle = this.shieldCharges >= 2 ? '#38bdf8' : '#fbbf24';
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      } else {
        ctx.rotate(this.facing + Math.PI / 2);
        ctx.shadowColor = this.loadout.primary;
        ctx.shadowBlur = this.dashing ? 22 : 14;
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(13, 9);
        ctx.lineTo(0, 4);
        ctx.lineTo(-13, 9);
        ctx.closePath();
        ctx.fillStyle = this.loadout.primary;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = this.loadout.core;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Particles
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      if (p.shape === 'ring') {
        const r = p.vx * (1 - a);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3 * a + 1;
        ctx.stroke();
      } else if (p.shape === 'shard') {
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 10);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.55);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating popups
    for (const f of this.popups) {
      const a = Math.max(0, f.life / f.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `800 ${f.size}px Vazirmatn, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = f.color;
      ctx.shadowColor = '#000';
      ctx.shadowBlur = 6;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    // Active 5-second Health Chalice (جامِ خون) with countdown arc
    if (this.healthChalice) {
      const ch = this.healthChalice;
      const bob = Math.sin(this.worldTime * 7) * 3.5;
      const ratio = Math.max(0, ch.timer / ch.maxTimer);
      ctx.save();
      ctx.translate(ch.x, ch.y + bob);

      // Pulsing golden-crimson aura
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
      aura.addColorStop(0, 'rgba(239, 68, 68, 0.75)');
      aura.addColorStop(0.6, 'rgba(251, 191, 36, 0.35)');
      aura.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();

      // Shrinking 5-second countdown ring
      ctx.beginPath();
      ctx.arc(0, 0, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.strokeStyle = ratio < 0.35 ? '#ef4444' : '#fde047';
      ctx.lineWidth = 3.5;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 10;
      ctx.stroke();

      // Medallion background & ruby chalice icon
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fillStyle = '#3b0712';
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = '18px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🍷', 0, 1);

      ctx.restore();
    }

    // Adrenaline crimson edge pulse when on final slash, low HP, or under imminent lunge
    const movesLeft = this.maxMoves - this.moves;
    const dangerActive =
      this.status === 'playing' &&
      (movesLeft <= 1 ||
        this.playerHp <= 35 ||
        this.enemies.some((e) => e.alive && e.aiState !== 'idle'));
    if (dangerActive) {
      const alpha = 0.08 + 0.08 * Math.abs(Math.sin(this.worldTime * 5.5));
      ctx.save();
      ctx.strokeStyle = `rgba(239, 68, 68, ${alpha * 2.4})`;
      ctx.lineWidth = 10;
      ctx.strokeRect(INNER_LEFT + 5, INNER_TOP + 5, INNER_RIGHT - INNER_LEFT - 10, INNER_BOTTOM - INNER_TOP - 10);
      ctx.restore();
    }

    // Tutorial / Boss tip overlay in top clear zone above enemies & boss HP bar
    if (this.level.tip && this.tipAlpha > 0.05 && this.status === 'playing') {
      ctx.save();
      ctx.fillStyle = 'rgba(7, 9, 19, 0.84)';
      ctx.strokeStyle = this.accent;
      ctx.lineWidth = 1.5;
      const boxW = ARENA_W - 48;
      const boxX = 24;
      const boxY = INNER_TOP + 8;
      const boxH = 36;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 11.5px Vazirmatn, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.level.tip, ARENA_W / 2, boxY + boxH / 2 + 1, boxW - 18);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawPortal(x: number, y: number, color: string) {
    const ctx = this.ctx;
    const t = this.worldTime * 3.5;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 17, 0, Math.PI * 2);
    ctx.fillStyle = `${color}22`;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 10, t, t + Math.PI * 1.3);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  private getEnemySprite(e: ActiveEnemy): HTMLImageElement {
    const c = this.level.chapter;
    if (e.type === 'boss') {
      return this.bossImgs[c] || this.lionImg;
    }
    if (c === 1) return this.lionImg;
    if (c === 2) return e.type === 'shooter' || e.type === 'sniper' ? this.mythSprites.k2_archer : this.mythSprites.k2_ifrit;
    if (c === 3) return e.type === 'shield' ? this.mythSprites.k3_guard : this.mythSprites.k3_drake;
    if (c === 4) return e.type === 'shield' ? this.mythSprites.k3_guard : this.mythSprites.k4_witch;
    if (c === 5) return e.type === 'bomber' ? this.mythSprites.k5_bomber : this.mythSprites.k5_soldier;
    if (c === 6) return e.type === 'sniper' || e.type === 'shooter' ? this.mythSprites.k6_sniper : this.mythSprites.k6_demon;
    return e.type === 'shield' ? this.mythSprites.k3_guard : this.mythSprites.k7_frostdiv;
  }

  private drawEnemy(e: ActiveEnemy) {
    const ctx = this.ctx;
    const enemiesRemaining = this.enemies.filter((x) => x.alive).length;
    const isLastTarget = enemiesRemaining === 1;

    // 1) Illustrated boss portrait medallion for ALL 7 Shahnameh Bosses
    const bossImg = e.type === 'boss' ? this.bossImgs[this.level.chapter] : undefined;
    if (e.type === 'boss' && bossImg && bossImg.complete && bossImg.naturalWidth > 0) {
      const pulse = 1 + Math.sin(this.worldTime * 3.5) * 0.035;
      const r = e.radius * 1.18 * pulse;
      ctx.save();
      ctx.translate(e.x, e.y);

      // Ground drop shadow
      ctx.beginPath();
      ctx.arc(0, 6, r + 3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.68)';
      ctx.fill();

      // Circular clipped boss portrait
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(bossImg, -r - 3, -r - 3, (r + 3) * 2, (r + 3) * 2);
      ctx.restore();

      if (e.hitFlash > 0) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(0, 0, r + 1.5, 0, Math.PI * 2);
      ctx.strokeStyle = e.bossPhase2 ? '#ef4444' : this.accent;
      ctx.lineWidth = 3.5;
      ctx.shadowColor = e.bossPhase2 ? '#ef4444' : this.accent;
      ctx.shadowBlur = 20;
      ctx.stroke();

      if ((e.shieldSpin || 0) > 0) {
        ctx.beginPath();
        ctx.arc(0, 0, r + 7, e.shieldAngle - 0.62, e.shieldAngle + 0.62);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 5;
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 14;
        ctx.stroke();
      }

      const bw = 68;
      const bh = 7;
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(0,0,0,0.72)';
      ctx.fillRect(-bw / 2, -r - 16, bw, bh);
      ctx.fillStyle = '#ff006e';
      ctx.fillRect(-bw / 2, -r - 16, bw * Math.max(0, e.currentHp / e.maxHp), bh);
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.7)';
      ctx.lineWidth = 1;
      ctx.strokeRect(-bw / 2, -r - 16, bw, bh);

      ctx.restore();
      return;
    }

    // 2) Distinct Shahnameh illustrated medallion token for ALL non-boss enemy types across ALL 7 Khans!
    // Sniper warning laser line (rendered behind token)
    if (e.type === 'sniper' && e.sniperLock > 0) {
      const a = e.angle || 0;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x + Math.cos(a) * 650, e.y + Math.sin(a) * 650);
      ctx.strokeStyle = `rgba(239, 68, 68, ${0.28 + e.sniperLock * 0.7})`;
      ctx.lineWidth = 2 + e.sniperLock * 2;
      ctx.stroke();
      ctx.restore();
    }

    // Telegraph warning line before pounce / meteor charge!
    if (e.aiState === 'telegraph') {
      const a = e.angle ?? Math.atan2(this.py - e.y, this.px - e.x);
      const len = e.type === 'charger' ? 320 : 120;
      ctx.save();
      ctx.strokeStyle = e.type === 'charger' ? 'rgba(239, 68, 68, 0.92)' : 'rgba(251, 146, 60, 0.85)';
      ctx.lineWidth = e.type === 'charger' ? 4 : 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x + Math.cos(a) * len, e.y + Math.sin(a) * len);
      ctx.stroke();
      ctx.restore();
    }

    const sprite = this.getEnemySprite(e);
    const pulse = 1 + Math.sin(this.worldTime * (e.enraged ? 9 : 4) + e.baseX * 0.05) * (e.aiState === 'telegraph' ? 0.1 : 0.04);
    const baseR = e.type === 'brute' ? 27 : 23;
    const r = baseR * pulse;

    const ringColor =
      e.type === 'charger'
        ? '#ff0044'
        : e.type === 'brute'
          ? e.enraged
            ? '#ef4444'
            : '#fbbf24'
          : e.type === 'shooter'
            ? '#ff6b35'
            : e.type === 'shield'
              ? '#c084fc'
              : e.type === 'sniper'
                ? '#ef4444'
                : e.type === 'bomber'
                  ? '#facc15'
                  : e.type === 'pouncer'
                    ? '#f97316'
                    : '#ef4444';

    ctx.save();
    ctx.translate(e.x, e.y);

    // Pulsing golden last-target beacon ring so the player never misses the final enemy!
    if (isLastTarget) {
      const beaconR = r + 9 + Math.sin(this.worldTime * 8) * 3;
      ctx.beginPath();
      ctx.arc(0, 0, beaconR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Ground drop shadow
    ctx.beginPath();
    ctx.arc(0, 5, r + 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.68)';
    ctx.fill();

    // Solid dark backing inside medallion
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = '#140c08';
    ctx.fill();

    // Circular clipped creature portrait
    if (sprite && sprite.complete && sprite.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(sprite, -r - 2, -r - 2, (r + 2) * 2, (r + 2) * 2);
      ctx.restore();
    }

    if (e.hitFlash > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fill();
    }

    // Crisp outer ring
    ctx.beginPath();
    ctx.arc(0, 0, r + 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = e.type === 'brute' ? 4 : 3;
    ctx.shadowColor = ringColor;
    ctx.shadowBlur = e.aiState !== 'idle' || e.enraged ? 20 : 12;
    ctx.stroke();

    // Directional shield arc for shield guardians
    if (e.type === 'shield') {
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, e.shieldAngle - 0.92, e.shieldAngle + 0.92);
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 4.5;
      ctx.shadowColor = '#e879f9';
      ctx.shadowBlur = 12;
      ctx.stroke();
    }

    // Clear role icon badge / HP pips above enemy
    ctx.shadowBlur = 0;
    if (e.type === 'brute') {
      for (let hpIdx = 0; hpIdx < e.maxHp; hpIdx++) {
        ctx.beginPath();
        ctx.arc((hpIdx - (e.maxHp - 1) / 2) * 12, -r - 9, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = hpIdx < e.currentHp ? '#fbbf24' : '#292524';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    } else {
      const badge =
        e.type === 'shooter'
          ? '🏹'
          : e.type === 'shield'
            ? '🛡️'
            : e.type === 'sniper'
              ? '🎯'
              : e.type === 'bomber'
                ? '💣'
                : e.type === 'charger'
                  ? '⚡'
                  : e.type === 'pouncer'
                    ? '🔥'
                    : '';
      if (badge) {
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(badge, 0, -r - 7);
      }
    }

    ctx.restore();
    return;
  }
}

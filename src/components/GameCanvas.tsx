import { useEffect, useRef, useState } from 'react';
import { computeLoadoutStats } from '../game/armory';
import { ChronoEngine } from '../game/engine';
import { TOTAL_LEVELS } from '../game/chapters';
import { GameMode, HudSnapshot, LevelData, SaveData } from '../types/game';
import { toPersianDigits } from '../services/storage';

interface GameCanvasProps {
  level: LevelData;
  mode: GameMode;
  save: SaveData;
  onExit: () => void;
  onNext: () => void;
  onOpenArmory: () => void;
  onLevelWon: (stars: number, coins: number, elapsed: number, moves: number) => void;
  onEnemySlain: (combo: number) => void;
  onUseHint: () => boolean;
  onUseRevive: () => boolean;
  onBattleDurabilityWear: () => void;
  onQuickRescuePurchase: () => Promise<boolean>;
}

const INITIAL_HUD: HudSnapshot = {
  status: 'playing',
  moves: 0,
  parMoves: 2,
  maxMoves: 5,
  movesLeft: 5,
  shieldCharges: 0,
  shieldMax: 0,
  playerHp: 100,
  playerMaxHp: 100,
  elapsed: 0,
  parTime: 10,
  enemiesLeft: 1,
  enemiesTotal: 1,
  slowMoRatio: 1,
  slowMoLimited: false,
  bossHp: 0,
  bossMaxHp: 0,
  revivedOnce: false,
  hintUsed: false,
  comboMax: 0,
  earnedStars: 0,
  earnedCoins: 0,
  lostReason: '',
  isFirstTimeWin: false,
};

function getSmartGearTip(reason: string, chapter: number): string {
  if (reason.includes('برش')) {
    return 'پیشنهاد زرادخانه: «جوشنِ پولادین» یا «ببرِ بیان» +۱ تا +۲ برش مجاز اضافه می‌کند!';
  }
  if (reason.includes('گلوله') || reason.includes('لیزر') || reason.includes('سایه')) {
    return 'پیشنهاد زرادخانه: «سپرِ برنزی» یا «سپرِ رویین‌تن» ضربه‌های مرگبار را دفع می‌کند!';
  }
  if (chapter === 3) {
    return 'پیشنهاد زرادخانه: «تیغِ آذرگشسب» سپر دشمنان را مستقیم می‌شکند!';
  }
  return 'پیشنهاد زرادخانه: با سلاح و زره قوی‌تر، این خوان را خیلی راحت‌تر فتح می‌کنی!';
}

export function GameCanvas({
  level,
  mode,
  save,
  onExit,
  onNext,
  onOpenArmory,
  onLevelWon,
  onEnemySlain,
  onUseHint,
  onUseRevive,
  onBattleDurabilityWear,
  onQuickRescuePurchase,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ChronoEngine | null>(null);
  const durabilityChargedRef = useRef(false);
  const [rescueBusy, setRescueBusy] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);

  const loadout = computeLoadoutStats(save.equippedGear, save.equippedHero);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    durabilityChargedRef.current = false;

    const engine = new ChronoEngine(canvas, level, loadout, {
      onHudUpdate: (snapshot) => setHud({ ...snapshot }),
      onWin: (stars, coins, elapsed, moves) => {
        if (!durabilityChargedRef.current) {
          durabilityChargedRef.current = true;
          onBattleDurabilityWear();
        }
        onLevelWon(stars, coins, elapsed, moves);
      },
      onLose: () => {
        if (!durabilityChargedRef.current) {
          durabilityChargedRef.current = true;
          onBattleDurabilityWear();
        }
      },
      onEnemySlain: (combo) => {
        onEnemySlain(combo);
      },
    });
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [level.id, level.title]);

  useEffect(() => {
    engineRef.current?.setLoadout(loadout);
  }, [
    save.equippedHero,
    save.equippedGear.weapon,
    save.equippedGear.shield,
    save.equippedGear.helmet,
    save.equippedGear.armor,
    save.equippedGear.boots,
  ]);

  const handleRestart = () => {
    durabilityChargedRef.current = false;
    engineRef.current?.restart();
  };

  const handleHint = () => {
    if (hud.hintUsed || hud.status !== 'playing') return;
    if (onUseHint()) {
      engineRef.current?.activateHint();
    }
  };

  const handleRevive = () => {
    if (hud.revivedOnce || hud.status !== 'lost') return;
    if (onUseRevive()) {
      engineRef.current?.revive();
    }
  };

  const handleQuickRescue = async () => {
    if (rescueBusy || hud.revivedOnce || hud.status !== 'lost') return;
    setRescueBusy(true);
    try {
      const ok = await onQuickRescuePurchase();
      if (ok && onUseRevive()) {
        engineRef.current?.revive();
      }
    } finally {
      setRescueBusy(false);
    }
  };

  const canRevive = save.noshdaru > 0 || save.coins >= 90;
  const canHint = save.simorghFeathers > 0 || save.coins >= 60;

  return (
    <div className="game-screen">
      {/* Top Game HUD */}
      <div className="game-hud">
        <button className="icon-btn" onClick={onExit} aria-label="خانه">
          🏠
        </button>

        <div className="hud-center">
          <div className="hud-title">
            {mode === 'campaign'
              ? level.isBoss && level.bossName
                ? `👑 خوان ${toPersianDigits(level.chapter)} — ${level.bossName}`
                : `${level.title}`
              : level.title}
          </div>
          <div className="hud-metrics">
            <span>
              🎯 {toPersianDigits(hud.enemiesTotal - hud.enemiesLeft)}/{toPersianDigits(hud.enemiesTotal)}
            </span>
            <span
              style={{
                fontWeight: hud.movesLeft <= 2 ? 800 : 600,
                color:
                  hud.movesLeft <= 1
                    ? '#fb7185'
                    : hud.movesLeft <= 2
                      ? '#fde047'
                      : '#fef3c7',
              }}
            >
              ⚔️ {toPersianDigits(hud.movesLeft)}/{toPersianDigits(hud.maxMoves)}
            </span>
            {hud.shieldMax > 0 && (
              <span style={{ color: hud.shieldCharges > 0 ? '#7dd3fc' : '#64748b' }}>
                🛡️ {toPersianDigits(hud.shieldCharges)}
              </span>
            )}
            <span>⏱ {toPersianDigits(hud.elapsed.toFixed(1))}s</span>
          </div>
        </div>

        <div className="hud-actions">
          <button
            className="icon-btn"
            onClick={handleHint}
            disabled={!canHint && !hud.hintUsed}
            title="پَرِ سیمرغ (مسیر طلایی)"
            style={{
              position: 'relative',
              borderColor: hud.hintUsed ? '#fbbf24' : undefined,
            }}
          >
            <span>🪶</span>
            {save.simorghFeathers > 0 && (
              <span
                style={{
                  position: 'absolute',
                  bottom: -4,
                  right: -4,
                  fontSize: 9.5,
                  fontWeight: 900,
                  background: '#fbbf24',
                  color: '#1c0f06',
                  borderRadius: 999,
                  padding: '0 4px',
                  lineHeight: '14px',
                }}
              >
                {toPersianDigits(save.simorghFeathers)}
              </span>
            )}
          </button>
          <button className="icon-btn" onClick={handleRestart} title="شروع مجدد">
            ↻
          </button>
        </div>
      </div>

      {/* Rostam Health Bar (HP) */}
      <div className="hp-bar-row">
        <span className="hp-label">
          ❤️ {toPersianDigits(hud.playerHp)} / {toPersianDigits(hud.playerMaxHp)}
        </span>
        <div className="hp-bar-track">
          <div
            className={`hp-bar-fill ${hud.playerHp <= 30 ? 'low' : ''}`}
            style={{ width: `${Math.max(0, Math.min(100, (hud.playerHp / hud.playerMaxHp) * 100))}%` }}
          />
        </div>
      </div>

      {/* Slow-mo Breath Energy Bar */}
      <div className="slowmo-bar-wrap">
        <div
          className="slowmo-bar-fill"
          style={{
            width: `${Math.round(hud.slowMoRatio * 100)}%`,
            background: hud.slowMoLimited
              ? hud.slowMoRatio < 0.3
                ? '#ef4444'
                : 'linear-gradient(90deg, #facc15, #ef4444)'
              : 'linear-gradient(90deg, #fde047, #f97316)',
          }}
        />
      </div>

      {/* Interactive Game Canvas */}
      <div className="canvas-holder">
        <canvas ref={canvasRef} />
      </div>

      {/* Victory Modal (No Ads) */}
      {hud.status === 'won' && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 13, color: '#fbbf24', fontWeight: 800 }}>
              {level.isBoss
                ? level.bossName
                  ? `👑 ${level.bossName} شکست خورد!`
                  : '👑 سردستهٔ این خوان شکست خورد!'
                : 'مرحله فتح شد!'}
            </div>
            <h2 className="modal-title">پیروزی پهلوان</h2>

            <div className="star-row">
              {[1, 2, 3].map((s) => (
                <span key={s} className={s <= hud.earnedStars ? 'star-lit' : 'star-dim'}>
                  ★
                </span>
              ))}
            </div>

            {level.isBoss && mode === 'campaign' && level.id < TOTAL_LEVELS && (
              <div
                style={{
                  fontSize: 11.5,
                  lineHeight: 1.6,
                  padding: '8px 10px',
                  borderRadius: 12,
                  background: 'rgba(249, 115, 22, 0.14)',
                  border: '1px solid rgba(249, 115, 22, 0.38)',
                  color: '#fed7aa',
                }}
              >
                🔥 خوان {toPersianDigits(level.chapter)} فتح شد! با ورود به خوان{' '}
                {toPersianDigits(level.chapter + 1)}، ادوات این خوان مصرف شده و نبرد با تجهیزات تازه
                آغاز می‌شود.
              </div>
            )}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                gap: 8,
                background: 'rgba(15, 10, 7, 0.78)',
                padding: 12,
                borderRadius: 14,
              }}
            >
              <div>
                <div style={{ fontSize: 11, color: '#d6c5ae' }}>برش</div>
                <div style={{ fontWeight: 800 }}>{toPersianDigits(hud.moves)}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: '#d6c5ae' }}>زمان</div>
                <div style={{ fontWeight: 800 }}>{toPersianDigits(hud.elapsed.toFixed(1))}s</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: '#d6c5ae' }}>سکه</div>
                {mode === 'daily' && hud.earnedCoins === 0 ? (
                  <div style={{ fontWeight: 800, color: '#6ee7b7', fontSize: 12 }}>
                    دریافت‌شده ✓
                  </div>
                ) : (
                  <div style={{ fontWeight: 800, color: '#fde047' }}>
                    +{toPersianDigits(hud.earnedCoins)}
                  </div>
                )}
              </div>
            </div>

            <button className="btn-primary" onClick={onNext}>
              {mode === 'endless'
                ? 'موج بعدی ←'
                : mode === 'daily'
                  ? 'بازگشت به خانه'
                  : level.id >= TOTAL_LEVELS
                    ? 'فتح هفت‌خوان!'
                    : `مرحله ${toPersianDigits(level.id + 1)} ←`}
            </button>

            <div className="grid-2">
              <button className="btn-secondary" onClick={onOpenArmory}>
                ⚔️ زرادخانه
              </button>
              <button className="btn-secondary" onClick={handleRestart}>
                ↻ تکرار ۳ ستاره
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Defeat Modal (Ad-free: Noshdaru revive + direct Armory access) */}
      {hud.status === 'lost' && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 40 }}>⚔️</div>
            <h2 className="modal-title" style={{ color: '#fb7185' }}>
              نبرد ناتمام ماند!
            </h2>
            <p style={{ margin: 0, fontSize: 13.5, color: '#e7d8c5' }}>
              {hud.lostReason || 'کمی دقیق‌تر نشانه بگیر و دوباره امتحان کن.'}
            </p>
            <div
              style={{
                fontSize: 11.5,
                color: '#fde68a',
                background: 'rgba(251, 191, 36, 0.1)',
                border: '1px solid rgba(251, 191, 36, 0.3)',
                borderRadius: 12,
                padding: '8px 10px',
                lineHeight: 1.65,
              }}
            >
              💡 {getSmartGearTip(hud.lostReason, level.chapter)}
            </div>

            {!hud.revivedOnce && (
              <>
                <button className="btn-gold" disabled={!canRevive} onClick={handleRevive}>
                  <span>🧪</span>
                  <span>
                    {save.noshdaru > 0
                      ? `نوشدارو: احیا + ۲ برش (موجودی: ${toPersianDigits(save.noshdaru)})`
                      : 'احیا با ۹۰ سکه (+۲ برش)'}
                  </span>
                </button>
                <button
                  className="btn-secondary"
                  disabled={rescueBusy}
                  style={{
                    background: 'linear-gradient(135deg, rgba(249,115,22,0.28), rgba(234,179,8,0.22))',
                    borderColor: 'rgba(251, 191, 36, 0.72)',
                    color: '#fef08a',
                    fontSize: 12,
                    lineHeight: 1.5,
                    padding: '10px 12px',
                  }}
                  onClick={handleQuickRescue}
                >
                  {rescueBusy
                    ? 'در حال بازگشت به نبرد...'
                    : '⚡ بستهٔ نجات سریع (۱۲,۰۰۰ تومان) — ۲ نوشدارو + ۲ پَر + ۱۵۰ سکه'}
                </button>
              </>
            )}

            <button className="btn-pink" onClick={onOpenArmory}>
              🛡️ رفتن به زرادخانه و خرید ادوات
            </button>

            <button className="btn-primary" onClick={handleRestart}>
              ↻ تلاش مجدد (فوری)
            </button>
            <button className="btn-secondary" onClick={onExit}>
              بازگشت به منو
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

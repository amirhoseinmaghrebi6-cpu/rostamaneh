import { countClaimableMissions } from '../game/missions';
import { TOTAL_LEVELS, TOTAL_STARS } from '../game/chapters';
import { SaveData } from '../types/game';
import { getTodayKey, getTotalStars, toPersianDigits } from '../services/storage';

interface HomeScreenProps {
  save: SaveData;
  onContinue: () => void;
  onOpenChapters: () => void;
  onStartDaily: () => void;
  onStartEndless: () => void;
  onOpenShop: () => void;
  onOpenMissions: () => void;
  onOpenLeaderboard: () => void;
  onOpenSettings: () => void;
}

export function HomeScreen({
  save,
  onContinue,
  onOpenChapters,
  onStartDaily,
  onStartEndless,
  onOpenShop,
  onOpenMissions,
  onOpenLeaderboard,
  onOpenSettings,
}: HomeScreenProps) {
  const totalStars = getTotalStars(save);
  const dailyDone = save.dailyCompletedDate === getTodayKey();
  const nextLevel = Math.min(TOTAL_LEVELS, save.unlockedLevel);
  const claimable = countClaimableMissions(save.dailyMissions);

  return (
    <div className="scroll-screen">
      <div className="container-narrow">
        {/* Top Stats & Settings */}
        <div className="top-bar">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <div className="stat-pill" style={{ borderColor: 'rgba(251, 191, 36, 0.48)' }}>
              <span>🪙</span>
              <span style={{ color: '#fde047' }}>{toPersianDigits(save.coins)}</span>
            </div>
            <div className="stat-pill" style={{ borderColor: 'rgba(249, 115, 22, 0.4)' }}>
              <span>⭐</span>
              <span>
                {toPersianDigits(totalStars)} / {toPersianDigits(TOTAL_STARS)}
              </span>
            </div>
            <div className="stat-pill" style={{ borderColor: 'rgba(56, 189, 248, 0.35)' }}>
              <span>🧪</span>
              <span>{toPersianDigits(save.noshdaru)}</span>
            </div>
          </div>
          <button className="icon-btn" onClick={onOpenSettings} aria-label="تنظیمات">
            ⚙️
          </button>
        </div>

        {/* Original Generated Shahnameh Cover Banner */}
        <div className="hero-box">
          <img src="./assets/hero-banner.jpg" alt="رستمانه — هفت‌خوان" className="hero-art" />
          <div className="hero-overlay">
            <h1 className="hero-title">رستمانه</h1>
            <div style={{ fontSize: 15, fontWeight: 800, color: '#fde68a', marginTop: 2 }}>
              هفت‌خوان
            </div>
            <p className="hero-sub">
              با مهارت یا با ادوات زرادخانه، ۷ خوانِ اسطوره‌ای را
              <br />
              از شیرِ بیشه تا دیوِ سپیدِ مازندران فتح کن!
            </p>
            <div className="hero-badges">
              <span className="mini-badge">🏛️ ۷ خوان</span>
              <span className="mini-badge">⚔️ {toPersianDigits(TOTAL_LEVELS)} مرحله</span>
              <span className="mini-badge">🛡️ بدون تبلیغات</span>
            </div>
          </div>
        </div>

        {/* Main CTA */}
        <button className="btn-primary" onClick={onContinue}>
          <span>▶</span>
          <span>
            {nextLevel === 1
              ? 'شروع خوان اول — بیشهٔ شیران'
              : `ادامه از مرحله ${toPersianDigits(nextLevel)}`}
          </span>
        </button>

        {/* Secondary Modes */}
        <div className="grid-2">
          <button className="mode-card" onClick={onOpenChapters}>
            <span className="mode-icon">🗺️</span>
            <span className="mode-title">نقشه هفت‌خوان</span>
            <span className="mode-sub">انتخاب از {toPersianDigits(TOTAL_LEVELS)} مرحله</span>
          </button>

          <button className="mode-card" onClick={onOpenShop}>
            <span className="mode-icon">👑</span>
            <span className="mode-title">قهرمانان و زرادخانه</span>
            <span className="mode-sub">۵ پهلوان + ادوات هفت‌خوان</span>
          </button>

          <button className="mode-card" onClick={onStartDaily}>
            <span className="mode-icon">{dailyDone ? '✅' : '🔥'}</span>
            <span className="mode-title">نبرد روزانه</span>
            <span className="mode-sub">
              {dailyDone ? 'پاداش امروز دریافت شد ✓' : 'پاداش ۵ سکه (۱ بار در روز)'}
            </span>
          </button>

          <button className="mode-card" onClick={onStartEndless}>
            <span className="mode-icon">♾️</span>
            <span className="mode-title">نبرد بی‌نهایت</span>
            <span className="mode-sub">
              رکورد: موج {toPersianDigits(save.endlessBestWave)}
            </span>
          </button>
        </div>

        <div className="grid-2">
          <button
            className="btn-secondary"
            onClick={onOpenMissions}
            style={{
              position: 'relative',
              borderColor: claimable > 0 ? 'rgba(251, 191, 36, 0.7)' : undefined,
            }}
          >
            <span>📜</span>
            <span>مأموریت روزانه</span>
            {claimable > 0 && (
              <span
                style={{
                  background: '#ef4444',
                  color: '#fff',
                  fontSize: 10.5,
                  fontWeight: 900,
                  borderRadius: 999,
                  padding: '0 6px',
                  lineHeight: '18px',
                }}
              >
                {toPersianDigits(claimable)}
              </span>
            )}
          </button>

          <button className="btn-secondary" onClick={onOpenLeaderboard}>
            <span>🏆</span>
            <span>تالار پهلوانان</span>
          </button>
        </div>

        {save.testMode && (
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <span className="mini-badge" style={{ borderColor: '#facc15', color: '#fde047' }}>
              حالت تست فعال (هر {toPersianDigits(TOTAL_LEVELS)} مرحله باز است)
            </span>
          </div>
        )}

        <footer
          style={{
            marginTop: 6,
            padding: '8px 12px',
            borderRadius: 12,
            textAlign: 'center',
            fontSize: 11.5,
            lineHeight: 1.7,
            color: '#d6c5ae',
            background: 'rgba(18, 12, 8, 0.72)',
            border: '1px solid rgba(251, 191, 36, 0.2)',
          }}
        >
          سازنده، برنامه‌نویس و صاحب امتیاز:{' '}
          <strong style={{ color: '#fde68a' }}>امیرحسین مغربی</strong>
        </footer>
      </div>
    </div>
  );
}

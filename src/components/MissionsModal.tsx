import { DAILY_MISSIONS, DailyMissionDef, getMissionProgress } from '../game/missions';
import { toPersianDigits } from '../services/storage';
import { SaveData } from '../types/game';

interface MissionsModalProps {
  save: SaveData;
  onClaim: (mission: DailyMissionDef) => void;
  onClose: () => void;
}

export function MissionsModal({ save, onClaim, onClose }: MissionsModalProps) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">📜 مأموریت‌های روزانه</h2>
          <button className="icon-btn" style={{ width: 32, height: 32, fontSize: 14 }} onClick={onClose}>
            ✕
          </button>
        </div>

        <div style={{ fontSize: 11.5, color: '#d6c5ae', lineHeight: 1.6 }}>
          مأموریت‌ها هر روز ریست می‌شوند. با تکمیل آن‌ها سکه و نوشداروی رایگان برای فتح خوان‌ها
          دریافت کن!
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {DAILY_MISSIONS.map((m) => {
            const current = Math.min(m.target, getMissionProgress(save.dailyMissions, m.id));
            const done = current >= m.target;
            const claimed = save.dailyMissions.claimed.includes(m.id);
            const pct = Math.round((current / m.target) * 100);

            return (
              <div
                key={m.id}
                className="skin-card"
                style={{
                  borderColor: claimed
                    ? 'rgba(16, 185, 129, 0.35)'
                    : done
                      ? 'rgba(251, 191, 36, 0.65)'
                      : undefined,
                }}
              >
                <div className="skin-card-top">
                  <div
                    className="skin-swatch"
                    style={{
                      background: done
                        ? 'linear-gradient(135deg, #fde047, #d97706)'
                        : 'linear-gradient(135deg, #44332a, #1c120a)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 20,
                      width: 40,
                      height: 40,
                    }}
                  >
                    {m.icon}
                  </div>
                  <div className="skin-meta">
                    <div className="skin-name">{m.title}</div>
                    <div style={{ fontSize: 11, color: '#fde68a', marginTop: 2 }}>
                      پاداش: 🪙 {toPersianDigits(m.rewardCoins)}
                      {m.rewardNoshdaru ? ` + 🧪 ${toPersianDigits(m.rewardNoshdaru)}` : ''}
                    </div>
                  </div>
                  {claimed ? (
                    <span
                      className="skin-btn"
                      style={{ background: 'rgba(16,185,129,0.2)', color: '#6ee7b7' }}
                    >
                      دریافت شد ✓
                    </span>
                  ) : done ? (
                    <button
                      className="skin-btn"
                      style={{ background: 'linear-gradient(135deg,#fde047,#f59e0b)', color: '#1c0f06' }}
                      onClick={() => onClaim(m)}
                    >
                      دریافت 🎁
                    </button>
                  ) : (
                    <span className="skin-btn" style={{ background: '#291c14', color: '#d6c5ae' }}>
                      {toPersianDigits(current)}/{toPersianDigits(m.target)}
                    </span>
                  )}
                </div>

                <div className="skin-desc">{m.description}</div>
                <div
                  style={{
                    width: '100%',
                    height: 6,
                    borderRadius: 999,
                    background: 'rgba(12, 7, 4, 0.9)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      background: claimed
                        ? '#10b981'
                        : 'linear-gradient(90deg, #fbbf24, #f97316)',
                      transition: 'width 0.2s ease',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

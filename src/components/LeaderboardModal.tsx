import { useEffect, useState } from 'react';
import { TOTAL_STARS } from '../game/chapters';
import { fetchLeaderboard, isCloudApiConfigured, LeaderboardRow } from '../services/cloudApi';
import { getTotalStars, toPersianDigits } from '../services/storage';
import { SaveData } from '../types/game';

interface LeaderboardModalProps {
  save: SaveData;
  onClose: () => void;
}

export function LeaderboardModal({ save, onClose }: LeaderboardModalProps) {
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(isCloudApiConfigured);
  const [online, setOnline] = useState(false);

  const localStars = getTotalStars(save);

  useEffect(() => {
    let active = true;
    if (!isCloudApiConfigured) {
      setLoading(false);
      return;
    }
    fetchLeaderboard(25).then((res) => {
      if (!active) return;
      setOnline(res.online);
      setRows(res.rows);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">🏆 تالار پهلوانان</h2>
          <button className="icon-btn" style={{ width: 32, height: 32, fontSize: 14 }} onClick={onClose}>
            ✕
          </button>
        </div>

        {/* Local Player Card */}
        <div
          className="skin-card"
          style={{
            borderColor: 'rgba(251, 191, 36, 0.55)',
            background: 'linear-gradient(135deg, rgba(120, 53, 15, 0.35), rgba(24, 15, 10, 0.92))',
          }}
        >
          <div className="skin-card-top">
            <div
              className="skin-swatch"
              style={{
                background: 'linear-gradient(135deg, #fde047, #d97706)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 21,
                width: 40,
                height: 40,
              }}
            >
              👑
            </div>
            <div className="skin-meta">
              <div className="skin-name">رکورد شما (محلی)</div>
              <div style={{ fontSize: 11.5, color: '#fde68a', marginTop: 2 }}>
                ⭐ {toPersianDigits(localStars)}/{toPersianDigits(TOTAL_STARS)} • مرحله{' '}
                {toPersianDigits(save.unlockedLevel)} • موج {toPersianDigits(save.endlessBestWave)}
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: 18, fontSize: 13, color: '#d6c5ae' }}>
            در حال دریافت فهرست پهلوانان...
          </div>
        ) : online && rows.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {rows.map((row, idx) => (
              <div
                key={row.user_id}
                className="setting-row"
                style={{
                  padding: '10px 12px',
                  borderColor: idx < 3 ? 'rgba(251, 191, 36, 0.45)' : undefined,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 15, fontWeight: 900, minWidth: 26 }}>
                    {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : toPersianDigits(idx + 1)}
                  </span>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 800 }}>{row.display_name}</div>
                    <div style={{ fontSize: 10.5, color: '#d6c5ae' }}>
                      مرحله {toPersianDigits(row.highest_level)} • موج {toPersianDigits(row.endless_best_wave)}
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: 12.5, fontWeight: 800, color: '#fde047' }}>
                  ⭐ {toPersianDigits(row.total_stars)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            style={{
              padding: 14,
              borderRadius: 14,
              background: 'rgba(251, 191, 36, 0.08)',
              border: '1px solid rgba(251, 191, 36, 0.25)',
              fontSize: 12,
              lineHeight: 1.75,
              color: '#e7d8c5',
              textAlign: 'center',
            }}
          >
            {online
              ? 'هنوز رکوردی ثبت نشده است. از تنظیمات وارد حساب ابری شوید و اولین پهلوان جدول باشید!'
              : 'سرور اختصاصی رستمانه در دسترس نیست؛ بازی بدون مشکل به‌صورت آفلاین روی دستگاه شما فعال است.'}
          </div>
        )}
      </div>
    </div>
  );
}

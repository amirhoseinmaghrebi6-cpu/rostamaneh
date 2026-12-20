import { useState } from 'react';
import {
  clearCloudSession,
  CloudUser,
  getStoredSession,
  isCloudApiConfigured,
  pullSaveFromCloud,
  signInOrRegister,
  syncSaveToCloud,
} from '../services/cloudApi';
import { SaveData } from '../types/game';

interface SettingsModalProps {
  save: SaveData;
  onClose: () => void;
  onToggleMute: () => void;
  onToggleMusicMute: () => void;
  onToggleTestMode: () => void;
  onResetProgress: () => void;
  onRestoreCloudSave: (restored: SaveData) => void;
}

export function SettingsModal({
  save,
  onClose,
  onToggleMute,
  onToggleMusicMute,
  onToggleTestMode,
  onResetProgress,
  onRestoreCloudSave,
}: SettingsModalProps) {
  const initialSession = getStoredSession();
  const [cloudUser, setCloudUser] = useState<CloudUser | null>(initialSession?.user || null);
  const [heroName, setHeroName] = useState(initialSession?.user.displayName || 'پهلوان رستم');
  const [identifier, setIdentifier] = useState('');
  const [pin, setPin] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleAuth = async () => {
    if (!identifier.trim() || !pin.trim()) return;
    setBusy(true);
    const res = await signInOrRegister(identifier, pin, heroName);
    if (!res.ok || !res.user) {
      setBusy(false);
      setStatusMsg(res.message);
      return;
    }
    setCloudUser(res.user);
    setPin('');
    if (res.created) {
      const pushRes = await syncSaveToCloud(save, heroName);
      setBusy(false);
      setStatusMsg(
        pushRes.ok
          ? 'حساب ساخته شد و پیشرفت فعلی خودکار ذخیره شد! ☁️'
          : res.message
      );
    } else {
      const pullRes = await pullSaveFromCloud();
      setBusy(false);
      if (pullRes.ok && pullRes.restoredSave) {
        onRestoreCloudSave(pullRes.restoredSave);
        setStatusMsg('وارد شدید و پیشرفت شما خودکار بازیابی شد! ✅');
      } else {
        await syncSaveToCloud(save, heroName);
        setStatusMsg('وارد شدید و همگام‌سازی خودکار فعال شد! ✨');
      }
    }
  };

  const handleSync = async () => {
    setBusy(true);
    const res = await syncSaveToCloud(save, heroName);
    setBusy(false);
    setStatusMsg(res.message);
  };

  const handleRestore = async () => {
    setBusy(true);
    const res = await pullSaveFromCloud();
    setBusy(false);
    setStatusMsg(res.message);
    if (res.ok && res.restoredSave) {
      onRestoreCloudSave(res.restoredSave);
    }
  };

  const handleSignOut = () => {
    clearCloudSession();
    setCloudUser(null);
    setStatusMsg('از حساب خارج شدید.');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">⚙️ تنظیمات</h2>
          <button className="icon-btn" style={{ width: 34, height: 34 }} onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="setting-row">
          <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>موسیقی حماسی پس‌زمینه</div>
            <div style={{ fontSize: 11, color: '#d6c5ae' }}>آهنگ ریتمیک دف و نوای پهلوانی</div>
          </div>
          <button
            className={`toggle-pill ${!save.musicMuted ? 'on' : ''}`}
            onClick={onToggleMusicMute}
          >
            {save.musicMuted ? 'خاموش' : 'روشن'}
          </button>
        </div>

        <div className="setting-row">
          <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>جلوه‌های صوتی</div>
            <div style={{ fontSize: 11, color: '#d6c5ae' }}>صداهای ضربه، کمانه، جان و پیروزی</div>
          </div>
          <button className={`toggle-pill ${!save.muted ? 'on' : ''}`} onClick={onToggleMute}>
            {save.muted ? 'خاموش' : 'روشن'}
          </button>
        </div>

        {/* Strictly hidden in production builds — only visible for the developer during local dev */}
        {import.meta.env.DEV && (
          <div className="setting-row" style={{ borderColor: 'rgba(249, 115, 22, 0.45)' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 13.5 }}>حالت تست (فقط محیط توسعه)</div>
              <div style={{ fontSize: 10.5, color: '#fed7aa' }}>
                در نسخهٔ نهایی کافه‌بازار و مایکت به‌طور کامل مخفی است.
              </div>
            </div>
            <button
              className={`toggle-pill ${save.testMode ? 'on' : ''}`}
              onClick={onToggleTestMode}
            >
              {save.testMode ? 'فعال' : 'غیرفعال'}
            </button>
          </div>
        )}

        {/* Cloud Save is only shown to players once the developer connects the live server */}
        {isCloudApiConfigured && (
          <div
            style={{
              padding: 12,
              borderRadius: 14,
              background: 'rgba(18, 12, 8, 0.92)',
              border: '1px solid rgba(251, 191, 36, 0.28)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 800, color: '#fde68a' }}>
              ☁️ ذخیرهٔ پیشرفت (اختیاری)
            </div>

            {cloudUser ? (
              <>
                <div style={{ fontSize: 11.5, color: '#a7f3d0' }}>
                  متصل با شناسه: <strong dir="ltr">{cloudUser.identifier}</strong>
                </div>
                <div
                  style={{
                    fontSize: 10.5,
                    color: '#fde68a',
                    background: 'rgba(16, 185, 129, 0.14)',
                    border: '1px solid rgba(16, 185, 129, 0.35)',
                    borderRadius: 8,
                    padding: '4px 8px',
                    textAlign: 'center',
                  }}
                >
                  ✅ همگام‌سازی خودکار فعال است
                </div>
                <input
                  type="text"
                  value={heroName}
                  onChange={(e) => setHeroName(e.target.value)}
                  placeholder="نام پهلوان در تالار برترین‌ها"
                  style={{
                    padding: '8px 10px',
                    borderRadius: 10,
                    border: '1px solid rgba(251,191,36,0.35)',
                    background: '#0c0806',
                    color: '#fef3c7',
                    fontFamily: 'inherit',
                    fontSize: 12.5,
                  }}
                />
                <div className="grid-2">
                  <button className="btn-gold" disabled={busy} onClick={handleSync}>
                    ☁️ ذخیره
                  </button>
                  <button className="btn-secondary" disabled={busy} onClick={handleRestore}>
                    ⬇ بازیابی
                  </button>
                </div>
                <button className="btn-secondary" onClick={handleSignOut}>
                  خروج از حساب
                </button>
              </>
            ) : (
              <>
                <div style={{ fontSize: 11, color: '#d6c5ae', lineHeight: 1.6 }}>
                  اگر می‌خواهی پیشرفت و سکه‌هایت هنگام تعویض گوشی حفظ شود، یک شناسه و رمز دلخواه
                  انتخاب کن:
                </div>
                <input
                  type="text"
                  value={heroName}
                  onChange={(e) => setHeroName(e.target.value)}
                  placeholder="نام نمایشی پهلوان"
                  style={{
                    padding: '8px 10px',
                    borderRadius: 10,
                    border: '1px solid rgba(251,191,36,0.35)',
                    background: '#0c0806',
                    color: '#fef3c7',
                    fontFamily: 'inherit',
                    fontSize: 12.5,
                  }}
                />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="شناسه یا شماره / ایمیل"
                  dir="ltr"
                  style={{
                    padding: '8px 10px',
                    borderRadius: 10,
                    border: '1px solid rgba(251,191,36,0.35)',
                    background: '#0c0806',
                    color: '#fef3c7',
                    fontSize: 12.5,
                  }}
                />
                <input
                  type="password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="رمز عبور (حداقل ۴ کاراکتر)"
                  dir="ltr"
                  style={{
                    padding: '8px 10px',
                    borderRadius: 10,
                    border: '1px solid rgba(251,191,36,0.35)',
                    background: '#0c0806',
                    color: '#fef3c7',
                    fontSize: 12.5,
                  }}
                />
                <button className="btn-gold" disabled={busy} onClick={handleAuth}>
                  ورود / ساخت حساب
                </button>
              </>
            )}

            {statusMsg && (
              <div style={{ fontSize: 11, color: '#fde047', textAlign: 'center' }}>{statusMsg}</div>
            )}
          </div>
        )}

        <div
          style={{
            padding: '10px 12px',
            borderRadius: 12,
            background: 'rgba(18, 12, 8, 0.85)',
            border: '1px solid rgba(251, 191, 36, 0.28)',
            fontSize: 12,
            textAlign: 'center',
            lineHeight: 1.7,
            color: '#e7d8c5',
          }}
        >
          سازنده، برنامه‌نویس و صاحب امتیاز بازی:
          <br />
          <strong style={{ color: '#fde047', fontSize: 13.5 }}>امیرحسین مغربی</strong>
        </div>

        <button
          className="btn-secondary"
          style={{ borderColor: 'rgba(239, 68, 68, 0.45)', color: '#fda4af' }}
          onClick={() => {
            if (window.confirm('آیا مطمئن هستید که می‌خواهید کل پیشرفت، ادوات و سکه‌ها ریست شود؟')) {
              onResetProgress();
              onClose();
            }
          }}
        >
          🗑 بازنشانی پیشرفت بازی
        </button>
      </div>
    </div>
  );
}

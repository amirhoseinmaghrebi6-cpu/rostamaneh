import { useState } from 'react';
import { CHAPTERS, LEVELS_PER_KHAN, TOTAL_KHANS, TOTAL_LEVELS } from '../game/chapters';
import { SaveData } from '../types/game';
import { toPersianDigits } from '../services/storage';

interface ChapterSelectProps {
  save: SaveData;
  onSelectLevel: (levelId: number) => void;
  onBack: () => void;
}

export function ChapterSelect({ save, onSelectLevel, onBack }: ChapterSelectProps) {
  const defaultKhan = Math.min(TOTAL_KHANS, Math.floor((save.unlockedLevel - 1) / LEVELS_PER_KHAN) + 1);
  const [expanded, setExpanded] = useState<number>(defaultKhan);

  return (
    <div className="scroll-screen">
      <div className="container-narrow">
        <div className="top-bar">
          <button className="icon-btn" onClick={onBack} aria-label="بازگشت">
            →
          </button>
          <div style={{ fontWeight: 900, fontSize: 17 }}>
            رستمانه: هفت‌خوان ({toPersianDigits(TOTAL_LEVELS)} مرحله)
          </div>
          <div className="stat-pill">
            <span>🪙</span>
            <span>{toPersianDigits(save.coins)}</span>
          </div>
        </div>

        {CHAPTERS.map((ch) => {
          const isOpen = expanded === ch.id;
          let khanStars = 0;
          for (let id = ch.startLevel; id <= ch.endLevel; id++) {
            khanStars += save.progress[id]?.stars || 0;
          }
          const khanUnlocked = save.testMode || save.unlockedLevel >= ch.startLevel;

          return (
            <div
              key={ch.id}
              className="chapter-card"
              style={{
                borderColor: isOpen ? `${ch.accent}aa` : 'rgba(251, 191, 36, 0.22)',
              }}
            >
              <button className="chapter-header" onClick={() => setExpanded(isOpen ? 0 : ch.id)}>
                <div className="chapter-info">
                  <div className="chapter-title">
                    <span style={{ color: ch.accent }}>خوان {toPersianDigits(ch.id)}:</span>
                    <span>{ch.title}</span>
                    <span
                      className="chapter-tag"
                      style={{
                        background: `${ch.accent}22`,
                        color: ch.accent,
                        border: `1px solid ${ch.accent}55`,
                      }}
                    >
                      {ch.mechanicTag}
                    </span>
                  </div>
                  <div className="chapter-sub">{ch.subtitle}</div>
                </div>
                <div style={{ textAlign: 'left', flexShrink: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 800, color: '#fbbf24' }}>
                    ⭐ {toPersianDigits(khanStars)}/{toPersianDigits(LEVELS_PER_KHAN * 3)}
                  </div>
                  <div style={{ fontSize: 11, color: '#d6c5ae' }}>
                    {khanUnlocked ? (isOpen ? '▲' : '▼') : '🔒'}
                  </div>
                </div>
              </button>

              {isOpen && (
                <div className="level-grid">
                  {Array.from({ length: LEVELS_PER_KHAN }, (_, i) => ch.startLevel + i).map((lvlId) => {
                    const isBoss = lvlId % LEVELS_PER_KHAN === 0;
                    const unlocked = save.testMode || lvlId <= save.unlockedLevel;
                    const stars = save.progress[lvlId]?.stars || 0;
                    const hasArt = lvlId === 1;

                    return (
                      <button
                        key={lvlId}
                        className={`level-tile ${isBoss ? 'boss' : ''} ${!unlocked ? 'locked' : ''}`}
                        disabled={!unlocked}
                        onClick={() => onSelectLevel(lvlId)}
                        style={
                          unlocked && stars === 3
                            ? { borderColor: '#fbbf24' }
                            : unlocked && hasArt
                              ? { borderColor: '#f59e0b', boxShadow: '0 0 10px rgba(245,158,11,0.35)' }
                              : undefined
                        }
                      >
                        <span style={{ fontSize: isBoss ? 11.5 : 13.5 }}>
                          {unlocked
                            ? isBoss
                              ? `👑${toPersianDigits(lvlId)}`
                              : hasArt
                                ? `🎨${toPersianDigits(lvlId)}`
                                : toPersianDigits(lvlId)
                            : '🔒'}
                        </span>
                        {unlocked && (
                          <span className="tile-stars">
                            {[1, 2, 3].map((s) => (
                              <span key={s} style={{ color: s <= stars ? '#fbbf24' : '#44332a' }}>
                                ★
                              </span>
                            ))}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

import { useState } from 'react';
import {
  CONSUMABLES,
  GEAR_SLOTS,
  getGearBySlot,
  getGearMaxDurability,
  getGearRepairPrice,
} from '../game/armory';
import { PLAYABLE_HEROES } from '../game/heroes';
import { STORE_PRODUCTS, StoreProduct } from '../services/monetization';
import { GearSlot, SaveData } from '../types/game';
import { toPersianDigits } from '../services/storage';

interface ShopModalProps {
  save: SaveData;
  activeKhan: number;
  onClose: () => void;
  onBuyHero: (heroId: string, price: number) => void;
  onEquipHero: (heroId: string) => void;
  onBuyGear: (gearId: string, slot: GearSlot, price: number) => void;
  onEquipGear: (gearId: string, slot: GearSlot) => void;
  onRepairGear: (gearId: string) => void;
  onBuyConsumable: (type: 'noshdaru' | 'simorgh_feather', price: number) => void;
  onPurchaseProduct: (product: StoreProduct) => void | Promise<boolean>;
}

type ArmoryTab = 'heroes' | GearSlot | 'store';

export function ShopModal({
  save,
  activeKhan,
  onClose,
  onBuyHero,
  onEquipHero,
  onBuyGear,
  onEquipGear,
  onRepairGear,
  onBuyConsumable,
  onPurchaseProduct,
}: ShopModalProps) {
  const [tab, setTab] = useState<ArmoryTab>('heroes');

  const items = tab !== 'store' && tab !== 'heroes' ? getGearBySlot(tab) : [];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">⚔️ قهرمانان و زرادخانه</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div className="stat-pill" style={{ padding: '4px 10px', fontSize: 12 }}>
              <span>🪙</span>
              <span style={{ color: '#fde047' }}>{toPersianDigits(save.coins)}</span>
            </div>
            <button className="icon-btn" style={{ width: 32, height: 32, fontSize: 14 }} onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        {/* Featured Heroes Tab + Gear Tabs + Consumables */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <button
            onClick={() => setTab('heroes')}
            style={{
              flex: '1 1 48%',
              padding: '8px 10px',
              borderRadius: 12,
              fontSize: 12,
              fontWeight: 900,
              background:
                tab === 'heroes'
                  ? 'linear-gradient(135deg, rgba(251,191,36,0.34), rgba(234,88,12,0.28))'
                  : 'rgba(18, 11, 7, 0.85)',
              color: tab === 'heroes' ? '#fef08a' : '#d6c5ae',
              border:
                tab === 'heroes'
                  ? '1px solid rgba(251, 191, 36, 0.72)'
                  : '1px solid rgba(251, 191, 36, 0.2)',
            }}
          >
            👑 قهرمانان ({toPersianDigits(PLAYABLE_HEROES.length)})
          </button>
          <button
            onClick={() => setTab('store')}
            style={{
              flex: '1 1 48%',
              padding: '8px 10px',
              borderRadius: 12,
              fontSize: 12,
              fontWeight: 800,
              background: tab === 'store' ? 'rgba(249, 115, 22, 0.28)' : 'rgba(18, 11, 7, 0.85)',
              color: tab === 'store' ? '#fed7aa' : '#d6c5ae',
              border:
                tab === 'store'
                  ? '1px solid rgba(249, 115, 22, 0.65)'
                  : '1px solid rgba(251, 191, 36, 0.16)',
            }}
          >
            🧪 اکسیر و سکه
          </button>
          {GEAR_SLOTS.map((slot) => (
            <button
              key={slot.id}
              onClick={() => setTab(slot.id)}
              style={{
                flex: '1 1 auto',
                minWidth: 54,
                padding: '6px 7px',
                borderRadius: 10,
                fontSize: 11,
                fontWeight: 800,
                background:
                  tab === slot.id ? 'rgba(251, 191, 36, 0.22)' : 'rgba(18, 11, 7, 0.85)',
                color: tab === slot.id ? '#fde047' : '#d6c5ae',
                border:
                  tab === slot.id
                    ? '1px solid rgba(251, 191, 36, 0.6)'
                    : '1px solid rgba(251, 191, 36, 0.16)',
              }}
            >
              {slot.icon} {slot.label}
            </button>
          ))}
        </div>

        {/* Context notice */}
        <div
          style={{
            fontSize: 11,
            lineHeight: 1.6,
            padding: '7px 10px',
            borderRadius: 10,
            background:
              tab === 'heroes' || tab === 'store'
                ? 'rgba(16, 185, 129, 0.1)'
                : 'rgba(249, 115, 22, 0.12)',
            border:
              tab === 'heroes' || tab === 'store'
                ? '1px solid rgba(16, 185, 129, 0.3)'
                : '1px solid rgba(249, 115, 22, 0.35)',
            color: tab === 'heroes' || tab === 'store' ? '#a7f3d0' : '#fed7aa',
            textAlign: 'center',
          }}
        >
          {tab === 'heroes'
            ? '✨ قهرمانان خریداری‌شده دائمی هستند و در تمام ۷ خوان همیشگی می‌مانند!'
            : tab === 'store'
              ? '✨ سکه، نوشدارو و پَرِ سیمرغ در تمام ۷ خوان محفوظ می‌مانند.'
              : `⏳ ادوات هر خوان علاوه بر پایان خوان، دوام نبردی دارند و با هزینهٔ کم قابل تعمیرند.`}
        </div>

        {/* Heroes List */}
        {tab === 'heroes' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {PLAYABLE_HEROES.map((hero) => {
              const owned = save.ownedHeroes.includes(hero.id);
              const equipped = save.equippedHero === hero.id;
              const canAfford = save.coins >= hero.price;

              return (
                <div
                  key={hero.id}
                  className="skin-card"
                  style={{
                    borderColor: equipped ? hero.primary : 'rgba(251, 191, 36, 0.28)',
                  }}
                >
                  <div className="skin-card-top">
                    <div
                      className="skin-swatch"
                      style={{
                        overflow: 'hidden',
                        borderRadius: '50%',
                        width: 46,
                        height: 46,
                        border: `2.5px solid ${hero.primary}`,
                        boxShadow: `0 0 14px ${hero.glow}`,
                        background: '#140c08',
                      }}
                    >
                      <img
                        src={hero.portraitUrl}
                        alt={hero.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                    </div>
                    <div className="skin-meta">
                      <div className="skin-name">
                        {hero.name}{' '}
                        <span style={{ fontSize: 10.5, color: '#fde68a', fontWeight: 600 }}>
                          ({hero.title})
                        </span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                        {hero.statBadges.map((b) => (
                          <span
                            key={b}
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              padding: '1px 7px',
                              borderRadius: 6,
                              background: 'rgba(251,191,36,0.14)',
                              color: '#fde68a',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {b}
                          </span>
                        ))}
                      </div>
                    </div>
                    {equipped ? (
                      <span
                        className="skin-btn"
                        style={{ background: 'rgba(16,185,129,0.2)', color: '#6ee7b7' }}
                      >
                        فعال ✓
                      </span>
                    ) : owned ? (
                      <button
                        className="skin-btn"
                        style={{ background: hero.primary, color: '#1c0f06' }}
                        onClick={() => onEquipHero(hero.id)}
                      >
                        انتخاب
                      </button>
                    ) : (
                      <button
                        className="skin-btn"
                        disabled={!canAfford}
                        style={{
                          background: canAfford ? 'linear-gradient(135deg,#fbbf24,#f97316)' : '#3b2b22',
                          color: canAfford ? '#1c0f06' : '#a89580',
                        }}
                        onClick={() => onBuyHero(hero.id, hero.price)}
                      >
                        🪙 {toPersianDigits(hero.price)}
                      </button>
                    )}
                  </div>
                  <div className="skin-desc" style={{ lineHeight: 1.55 }}>
                    {hero.description}
                  </div>
                </div>
              );
            })}
          </div>
        ) : tab !== 'store' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {items.map((item) => {
              const owned = save.ownedGear.includes(item.id);
              const equipped = save.equippedGear[item.slot] === item.id;
              const canAfford = save.coins >= item.price;

              return (
                <div
                  key={item.id}
                  className="skin-card"
                  style={{
                    borderColor: equipped
                      ? item.primary
                      : item.tier === 3
                        ? 'rgba(251, 191, 36, 0.42)'
                        : undefined,
                  }}
                >
                  <div className="skin-card-top">
                    <div
                      className="skin-swatch"
                      style={{
                        background: `linear-gradient(135deg, ${item.primary}, ${item.secondary})`,
                        boxShadow: `0 0 14px ${item.glow}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 21,
                        width: 42,
                        height: 42,
                      }}
                    >
                      {item.icon}
                    </div>
                    <div className="skin-meta">
                      <div className="skin-name" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 5 }}>
                        <span>{item.name}</span>
                        {item.tier === 3 && (
                          <span
                            className="mini-badge"
                            style={{ padding: '1px 6px', fontSize: 9.5, color: '#fde047', borderColor: '#facc15' }}
                          >
                            افسانه‌ای
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                        {item.statBadges.map((b) => (
                          <span
                            key={b}
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              padding: '1px 7px',
                              borderRadius: 6,
                              background: 'rgba(251,191,36,0.14)',
                              color: '#fde68a',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {b}
                          </span>
                        ))}
                      </div>
                    </div>
                    {equipped ? (
                      <span
                        className="skin-btn"
                        style={{ background: 'rgba(16,185,129,0.2)', color: '#6ee7b7' }}
                      >
                        فعال ✓
                      </span>
                    ) : owned ? (
                      <button
                        className="skin-btn"
                        style={{ background: item.primary, color: '#1c0f06' }}
                        onClick={() => onEquipGear(item.id, item.slot)}
                      >
                        تجهیز
                      </button>
                    ) : (
                      <button
                        className="skin-btn"
                        disabled={!canAfford}
                        style={{
                          background: canAfford ? 'linear-gradient(135deg,#fbbf24,#f97316)' : '#3b2b22',
                          color: canAfford ? '#1c0f06' : '#a89580',
                        }}
                        onClick={() => onBuyGear(item.id, item.slot, item.price)}
                      >
                        🪙 {toPersianDigits(item.price)}
                      </button>
                    )}
                  </div>
                  <div className="skin-desc" style={{ lineHeight: 1.55 }}>{item.description}</div>
                  {owned && (() => {
                    const maxDur = getGearMaxDurability(item);
                    if (maxDur <= 0) return null;
                    const currDur = save.gearDurability[item.id] ?? maxDur;
                    const pct = Math.max(0, Math.min(100, Math.round((currDur / maxDur) * 100)));
                    const repairCost = getGearRepairPrice(item);
                    const canRepair = save.coins >= repairCost;
                    const barColor = pct > 50 ? '#10b981' : pct > 25 ? '#f59e0b' : '#ef4444';
                    return (
                      <div
                        style={{
                          marginTop: 6,
                          paddingTop: 6,
                          borderTop: '1px solid rgba(251, 191, 36, 0.14)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 5,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                            fontSize: 10.5,
                            color: pct <= 25 ? '#fda4af' : '#e7d8c5',
                          }}
                        >
                          <span>
                            دوام: {toPersianDigits(currDur)} / {toPersianDigits(maxDur)} نبرد
                          </span>
                          {currDur < maxDur && (
                            <button
                              className="skin-btn"
                              disabled={!canRepair}
                              style={{
                                padding: '3px 8px',
                                fontSize: 10.5,
                                background: canRepair
                                  ? 'linear-gradient(135deg,#38bdf8,#0284c7)'
                                  : '#3b2b22',
                                color: canRepair ? '#f8fafc' : '#a89580',
                              }}
                              onClick={() => onRepairGear(item.id)}
                            >
                              🔧 تعمیر (🪙 {toPersianDigits(repairCost)})
                            </button>
                          )}
                        </div>
                        <div
                          style={{
                            width: '100%',
                            height: 5,
                            borderRadius: 999,
                            background: 'rgba(12, 7, 4, 0.9)',
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              width: `${pct}%`,
                              height: '100%',
                              background: barColor,
                              transition: 'width 0.2s ease',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })()}
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#fde68a' }}>
              اکسیرها و ادوات مصرفی (خرید با سکه)
            </div>
            {CONSUMABLES.map((c) => {
              const count = c.id === 'noshdaru' ? save.noshdaru : save.simorghFeathers;
              const canAfford = save.coins >= c.price;
              return (
                <div key={c.id} className="skin-card">
                  <div className="skin-card-top">
                    <div
                      className="skin-swatch"
                      style={{
                        background: 'linear-gradient(135deg, #f59e0b, #7c2d12)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 21,
                        width: 40,
                        height: 40,
                      }}
                    >
                      {c.icon}
                    </div>
                    <div className="skin-meta">
                      <div className="skin-name">{c.name}</div>
                      <div style={{ fontSize: 11, color: '#fde047', marginTop: 2 }}>
                        موجودی: {toPersianDigits(count)}
                      </div>
                    </div>
                    <button
                      className="skin-btn"
                      disabled={!canAfford}
                      style={{
                        background: canAfford ? 'linear-gradient(135deg,#fbbf24,#f97316)' : '#3b2b22',
                        color: canAfford ? '#1c0f06' : '#a89580',
                      }}
                      onClick={() => onBuyConsumable(c.id, c.price)}
                    >
                      🪙 {toPersianDigits(c.price)}
                    </button>
                  </div>
                  <div className="skin-desc">{c.description}</div>
                </div>
              );
            })}

            <div style={{ fontSize: 12, fontWeight: 800, color: '#fde68a', marginTop: 4 }}>
              👑 بسته‌های ویژهٔ قهرمان و فتحِ خوان
            </div>
            {STORE_PRODUCTS.filter((p) => p.category === 'special').map((p) => {
              const alreadyOwnsHero = Boolean(
                p.unlockHeroId && save.ownedHeroes.includes(p.unlockHeroId)
              );
              const alreadyClaimedWelcome =
                p.sku === 'khan_welcome_pack' && save.khanWelcomeClaimed.includes(activeKhan);
              const displayTitle =
                p.sku === 'khan_armory_chest'
                  ? `${p.title} (خوان ${toPersianDigits(activeKhan)})`
                  : p.sku === 'khan_welcome_pack'
                    ? `پیشنهاد ویژهٔ ورود به خوان ${toPersianDigits(activeKhan)}`
                    : p.title;
              return (
                <div
                  key={p.sku}
                  className="skin-card"
                  style={{ borderColor: 'rgba(251, 191, 36, 0.42)' }}
                >
                  <div className="skin-card-top">
                    <div className="skin-meta">
                      <div className="skin-name" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                        <span>{displayTitle}</span>
                        {p.badge && (
                          <span
                            className="mini-badge"
                            style={{ padding: '1px 6px', fontSize: 9.5, color: '#fde047', borderColor: '#facc15' }}
                          >
                            {p.badge}
                          </span>
                        )}
                      </div>
                      {alreadyOwnsHero && (
                        <div style={{ fontSize: 10.5, color: '#6ee7b7', marginTop: 3 }}>
                          ✓ مالک این قهرمان هستید (معادل سکه دریافت می‌کنید)
                        </div>
                      )}
                    </div>
                    <button
                      className="skin-btn"
                      disabled={alreadyClaimedWelcome}
                      style={{
                        background: alreadyClaimedWelcome
                          ? 'rgba(16,185,129,0.2)'
                          : 'linear-gradient(135deg, #fde047, #f59e0b)',
                        color: alreadyClaimedWelcome ? '#6ee7b7' : '#1c0f06',
                      }}
                      onClick={() => onPurchaseProduct(p)}
                    >
                      {alreadyClaimedWelcome ? 'استفاده‌شده ✓' : p.priceToman}
                    </button>
                  </div>
                  <div className="skin-desc">{p.description}</div>
                </div>
              );
            })}

            <div style={{ fontSize: 12, fontWeight: 800, color: '#fde68a', marginTop: 4 }}>
              🪙 بسته‌های سکه (بدون تبلیغات)
            </div>
            {STORE_PRODUCTS.filter((p) => p.category !== 'special').map((p) => (
              <div key={p.sku} className="skin-card">
                <div className="skin-card-top">
                  <div className="skin-meta">
                    <div className="skin-name" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                      <span>{p.title}</span>
                      {p.badge && (
                        <span
                          className="mini-badge"
                          style={{ padding: '1px 6px', fontSize: 9.5, color: '#fde047', borderColor: '#facc15' }}
                        >
                          {p.badge}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    className="skin-btn"
                    style={{
                      background: 'linear-gradient(135deg, #fde047, #f59e0b)',
                      color: '#1c0f06',
                    }}
                    onClick={() => onPurchaseProduct(p)}
                  >
                    {p.priceToman}
                  </button>
                </div>
                <div className="skin-desc">{p.description}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

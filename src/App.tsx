import { useEffect, useRef, useState } from 'react';
import { HomeScreen } from './components/HomeScreen';
import { ChapterSelect } from './components/ChapterSelect';
import { GameCanvas } from './components/GameCanvas';
import { ShopModal } from './components/ShopModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { MissionsModal } from './components/MissionsModal';
import { KhanIntroModal } from './components/KhanIntroModal';
import { SettingsModal } from './components/SettingsModal';
import {
  DEFAULT_EQUIPPED_GEAR,
  GEAR_ITEMS,
  getGearById,
  getGearMaxDurability,
  getGearRepairPrice,
} from './game/armory';
import { MusicThemeId, soundEngine } from './game/audio';
import { getChapterForLevel, TOTAL_LEVELS } from './game/chapters';
import { getHeroById } from './game/heroes';
import { getDailyLevel, getEndlessWave, getLevel } from './game/levels';
import { DailyMissionDef, getFreshDailyMissions } from './game/missions';
import { KHAN_STORIES } from './game/stories';
import { getStoredSession, isCloudApiConfigured, syncSaveToCloud } from './services/cloudApi';
import { getStoreProductBySku, StoreProduct } from './services/monetization';
import { purchaseStoreProduct } from './services/storeBilling';
import { getDefaultSave, getTodayKey, loadSave, persistSave, toPersianDigits } from './services/storage';
import { GameMode, GearSlot, LevelData, SaveData, Screen } from './types/game';

export function App() {
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [screen, setScreen] = useState<Screen>('home');
  const [mode, setMode] = useState<GameMode>('campaign');
  const [activeLevel, setActiveLevel] = useState<LevelData>(() => getLevel(1));
  const [endlessWave, setEndlessWave] = useState(1);

  const [shopOpen, setShopOpen] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [introKhanId, setIntroKhanId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const isFirstMount = useRef(true);

  useEffect(() => {
    persistSave(save);
    soundEngine.setMuted(save.muted);
    soundEngine.setMusicMuted(save.musicMuted);

    // Debounced Auto-Sync to backend whenever a signed-in hero earns coins, stars, or gear
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    if (!isCloudApiConfigured) return;
    const session = getStoredSession();
    if (!session) return;

    const timer = window.setTimeout(() => {
      syncSaveToCloud(save, session.user.displayName).catch(() => {});
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [save]);

  useEffect(() => {
    let theme: MusicThemeId = 'menu';
    if (screen === 'game') {
      if (activeLevel.isBoss) {
        theme = 'boss';
      } else {
        const k = Math.max(1, Math.min(7, activeLevel.chapter || 1));
        theme = `khan${k}` as MusicThemeId;
      }
    }
    soundEngine.setMusicTheme(theme);
  }, [screen, activeLevel.chapter, activeLevel.isBoss]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  const launchCampaignLevel = (levelId: number) => {
    soundEngine.unlock();
    const targetKhan = getChapterForLevel(levelId).id;
    const baseGearIds = Object.values(DEFAULT_EQUIPPED_GEAR);
    if (targetKhan !== save.gearKhan) {
      const hadPaidGear = save.ownedGear.length > baseGearIds.length;
      setSave((prev) => ({
        ...prev,
        ownedGear: [...baseGearIds],
        equippedGear: { ...DEFAULT_EQUIPPED_GEAR },
        gearDurability: {},
        gearKhan: targetKhan,
      }));
      if (hadPaidGear) {
        showToast(
          `🔥 ورود به خوان ${toPersianDigits(targetKhan)} — ادوات خوان قبل در نبرد پایانی مصرف شد!`
        );
      }
    }
    setMode('campaign');
    setActiveLevel(getLevel(levelId));
    setScreen('game');

    // Show Shahnameh narrative intro card the first time entering a Khan
    if (!save.seenKhanIntros.includes(targetKhan) && KHAN_STORIES[targetKhan]) {
      setIntroKhanId(targetKhan);
      setSave((prev) => ({
        ...prev,
        seenKhanIntros: prev.seenKhanIntros.includes(targetKhan)
          ? prev.seenKhanIntros
          : [...prev.seenKhanIntros, targetKhan],
      }));
    }
  };

  const launchDaily = () => {
    soundEngine.unlock();
    const today = getTodayKey();
    setMode('daily');
    setActiveLevel(getDailyLevel(today, save.dailyCompletedDate === today));
    setScreen('game');
  };

  const launchEndless = () => {
    soundEngine.unlock();
    setMode('endless');
    setEndlessWave(1);
    setActiveLevel(getEndlessWave(1));
    setScreen('game');
  };

  const handleEnemySlain = (combo: number) => {
    const today = getTodayKey();
    setSave((prev) => {
      const curr = prev.dailyMissions.date === today ? prev.dailyMissions : getFreshDailyMissions(today);
      return {
        ...prev,
        dailyMissions: {
          ...curr,
          kills: curr.kills + 1,
          combos: combo >= 2 ? curr.combos + 1 : curr.combos,
        },
      };
    });
  };

  const handleLevelWon = (stars: number, coins: number, elapsed: number, moves: number) => {
    const today = getTodayKey();
    setSave((prev) => {
      const currMissions =
        prev.dailyMissions.date === today ? prev.dailyMissions : getFreshDailyMissions(today);
      const dailyAlreadyClaimed = mode === 'daily' && prev.dailyCompletedDate === today;
      const grantedCoins = dailyAlreadyClaimed ? 0 : coins;
      const next: SaveData = {
        ...prev,
        coins: prev.coins + grantedCoins,
        progress: { ...prev.progress },
        dailyMissions: {
          ...currMissions,
          wins: currMissions.wins + 1,
        },
      };

      if (mode === 'campaign' && stars > 0) {
        const existing = prev.progress[activeLevel.id];
        next.progress[activeLevel.id] = {
          stars: Math.max(existing?.stars || 0, stars),
          bestTime: existing ? Math.min(existing.bestTime, elapsed) : elapsed,
          bestMoves: existing ? Math.min(existing.bestMoves, moves) : moves,
        };
        if (activeLevel.id >= prev.unlockedLevel && activeLevel.id < TOTAL_LEVELS) {
          next.unlockedLevel = activeLevel.id + 1;
        }
      } else if (mode === 'daily' && stars > 0) {
        next.dailyCompletedDate = today;
      } else if (mode === 'endless' && stars > 0) {
        if (endlessWave > prev.endlessBestWave) {
          next.endlessBestWave = endlessWave;
        }
      }

      return next;
    });
  };

  const handleClaimMission = (mission: DailyMissionDef) => {
    setSave((prev) => {
      if (prev.dailyMissions.claimed.includes(mission.id)) return prev;
      return {
        ...prev,
        coins: prev.coins + mission.rewardCoins,
        noshdaru: prev.noshdaru + (mission.rewardNoshdaru || 0),
        dailyMissions: {
          ...prev.dailyMissions,
          claimed: [...prev.dailyMissions.claimed, mission.id],
        },
      };
    });
    showToast(`پاداش «${mission.title}» دریافت شد! 🎁`);
  };

  const handleNextAfterWin = () => {
    if (mode === 'campaign') {
      if (activeLevel.id < TOTAL_LEVELS) {
        launchCampaignLevel(activeLevel.id + 1);
      } else {
        setScreen('chapters');
      }
    } else if (mode === 'endless') {
      const nextW = endlessWave + 1;
      setEndlessWave(nextW);
      setActiveLevel(getEndlessWave(nextW));
    } else {
      setScreen('home');
    }
  };

  const handleBuyHero = (heroId: string, price: number) => {
    if (save.coins < price || save.ownedHeroes.includes(heroId)) return;
    setSave((prev) => ({
      ...prev,
      coins: prev.coins - price,
      ownedHeroes: [...prev.ownedHeroes, heroId],
      equippedHero: heroId,
    }));
    showToast('قهرمان جدید آزاد و انتخاب شد! 👑');
  };

  const handleEquipHero = (heroId: string) => {
    setSave((prev) => ({
      ...prev,
      equippedHero: heroId,
    }));
    showToast('قهرمان فعال تغییر کرد ✓');
  };

  const consumeEquippedGearDurability = (
    prev: SaveData
  ): { next: SaveData; brokenNames: string[]; lowNames: string[] } => {
    const ownedGear = [...prev.ownedGear];
    const equippedGear = { ...prev.equippedGear };
    const gearDurability = { ...prev.gearDurability };
    const brokenNames: string[] = [];
    const lowNames: string[] = [];

    for (const [slot, gearId] of Object.entries(prev.equippedGear) as [GearSlot, string][]) {
      const item = getGearById(gearId);
      if (!item) continue;
      const maxDur = getGearMaxDurability(item);
      if (maxDur <= 0) continue;

      const remaining = (gearDurability[gearId] ?? maxDur) - 1;
      if (remaining <= 0) {
        const idx = ownedGear.indexOf(gearId);
        if (idx >= 0) ownedGear.splice(idx, 1);
        delete gearDurability[gearId];
        equippedGear[slot] = DEFAULT_EQUIPPED_GEAR[slot];
        brokenNames.push(item.name);
      } else {
        gearDurability[gearId] = remaining;
        if (remaining <= 2) lowNames.push(item.name);
      }
    }

    return {
      next: { ...prev, ownedGear, equippedGear, gearDurability },
      brokenNames,
      lowNames,
    };
  };

  const handleBattleDurabilityWear = () => {
    let broken: string[] = [];
    let low: string[] = [];
    setSave((prev) => {
      const res = consumeEquippedGearDurability(prev);
      broken = res.brokenNames;
      low = res.lowNames;
      return res.next;
    });
    window.setTimeout(() => {
      if (broken.length > 0) {
        showToast(`⚠️ فرسودگی: ${broken.join('، ')} به پایان دوام رسید!`);
      } else if (low.length > 0) {
        showToast(`🔧 دوام ${low[0]} رو به پایان است — از زرادخانه تعمیر کن!`);
      }
    }, 350);
  };

  const handleBuyGear = (gearId: string, slot: GearSlot, price: number) => {
    if (save.coins < price || save.ownedGear.includes(gearId)) return;
    const item = getGearById(gearId);
    const maxDur = item ? getGearMaxDurability(item) : 0;
    setSave((prev) => ({
      ...prev,
      coins: prev.coins - price,
      ownedGear: [...prev.ownedGear, gearId],
      equippedGear: {
        ...prev.equippedGear,
        [slot]: gearId,
      },
      gearDurability:
        maxDur > 0 ? { ...prev.gearDurability, [gearId]: maxDur } : prev.gearDurability,
    }));
    showToast('تجهیزات جدید خریداری و فعال شد! ⚔️');
  };

  const handleRepairGear = (gearId: string) => {
    const item = getGearById(gearId);
    if (!item) return;
    const maxDur = getGearMaxDurability(item);
    if (maxDur <= 0) return;
    const cost = getGearRepairPrice(item);
    if (save.coins < cost) return;
    setSave((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      gearDurability: { ...prev.gearDurability, [gearId]: maxDur },
    }));
    showToast(`🔧 ${item.name} کاملاً تعمیر و شارژ شد!`);
  };

  const handleEquipGear = (gearId: string, slot: GearSlot) => {
    setSave((prev) => ({
      ...prev,
      equippedGear: {
        ...prev.equippedGear,
        [slot]: gearId,
      },
    }));
    showToast('تجهیزات فعال شد ✓');
  };

  const handleBuyConsumable = (type: 'noshdaru' | 'simorgh_feather', price: number) => {
    if (save.coins < price) return;
    setSave((prev) => ({
      ...prev,
      coins: prev.coins - price,
      noshdaru: type === 'noshdaru' ? prev.noshdaru + 1 : prev.noshdaru,
      simorghFeathers:
        type === 'simorgh_feather' ? prev.simorghFeathers + 1 : prev.simorghFeathers,
    }));
    showToast(type === 'noshdaru' ? '۱ نوشدارو اضافه شد! 🧪' : '۱ پَرِ سیمرغ اضافه شد! 🪶');
  };

  const handleUseHint = (): boolean => {
    if (save.simorghFeathers > 0) {
      setSave((prev) => ({ ...prev, simorghFeathers: prev.simorghFeathers - 1 }));
      return true;
    }
    if (save.coins >= 60) {
      setSave((prev) => ({ ...prev, coins: prev.coins - 60 }));
      return true;
    }
    showToast('پَرِ سیمرغ کافی نیست — از زرادخانه تهیه کن!');
    return false;
  };

  const handleUseRevive = (): boolean => {
    if (save.noshdaru > 0) {
      setSave((prev) => ({ ...prev, noshdaru: prev.noshdaru - 1 }));
      return true;
    }
    if (save.coins >= 90) {
      setSave((prev) => ({ ...prev, coins: prev.coins - 90 }));
      return true;
    }
    showToast('نوشدارو کافی نیست — از زرادخانه تهیه کن!');
    return false;
  };

  const handlePurchaseProduct = async (product: StoreProduct): Promise<boolean> => {
    if (
      product.sku === 'khan_welcome_pack' &&
      save.khanWelcomeClaimed.includes(save.gearKhan)
    ) {
      showToast('پیشنهاد ویژهٔ این خوان قبلاً استفاده شده است — در خوان بعدی دوباره فعال می‌شود!');
      return false;
    }

    const outcome = await purchaseStoreProduct(product);
    if (!outcome.ok || !outcome.granted) {
      showToast(outcome.message);
      return false;
    }
    const g = outcome.granted;
    setSave((prev) => {
      let coins = prev.coins + g.coins;
      const ownedHeroes = [...prev.ownedHeroes];
      let equippedHero = prev.equippedHero;

      if (g.unlockHeroId) {
        if (!ownedHeroes.includes(g.unlockHeroId)) {
          ownedHeroes.push(g.unlockHeroId);
          equippedHero = g.unlockHeroId;
        } else {
          // Buyer already owns the hero — convert hero value to bonus coins so value is never lost
          coins += getHeroById(g.unlockHeroId).price;
        }
      }

      const ownedGear = [...prev.ownedGear];
      const equippedGear = { ...prev.equippedGear };
      const gearDurability = { ...prev.gearDurability };
      if (g.grantGearIds && g.grantGearIds.length > 0) {
        for (const gid of g.grantGearIds) {
          if (!ownedGear.includes(gid)) ownedGear.push(gid);
          const def = GEAR_ITEMS.find((it) => it.id === gid);
          if (def) {
            equippedGear[def.slot] = gid;
            const maxDur = getGearMaxDurability(def);
            if (maxDur > 0) gearDurability[gid] = maxDur;
          }
        }
      }

      const khanWelcomeClaimed =
        product.sku === 'khan_welcome_pack' && !prev.khanWelcomeClaimed.includes(prev.gearKhan)
          ? [...prev.khanWelcomeClaimed, prev.gearKhan]
          : prev.khanWelcomeClaimed;

      return {
        ...prev,
        coins,
        noshdaru: prev.noshdaru + g.noshdaru,
        simorghFeathers: prev.simorghFeathers + g.simorghFeathers,
        ownedHeroes,
        equippedHero,
        ownedGear,
        equippedGear,
        gearDurability,
        khanWelcomeClaimed,
      };
    });
    showToast(outcome.message);
    return true;
  };

  const handleQuickRescuePurchase = async (): Promise<boolean> => {
    const pack = getStoreProductBySku('rescue_pack');
    if (!pack) return false;
    return handlePurchaseProduct(pack);
  };

  return (
    <div className="app-shell">
      {screen === 'home' && (
        <HomeScreen
          save={save}
          onContinue={() => launchCampaignLevel(Math.min(TOTAL_LEVELS, save.unlockedLevel))}
          onOpenChapters={() => setScreen('chapters')}
          onStartDaily={launchDaily}
          onStartEndless={launchEndless}
          onOpenShop={() => setShopOpen(true)}
          onOpenMissions={() => setMissionsOpen(true)}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {screen === 'chapters' && (
        <ChapterSelect
          save={save}
          onSelectLevel={launchCampaignLevel}
          onBack={() => setScreen('home')}
        />
      )}

      {screen === 'game' && (
        <GameCanvas
          level={activeLevel}
          mode={mode}
          save={save}
          onExit={() => setScreen(mode === 'campaign' ? 'chapters' : 'home')}
          onNext={handleNextAfterWin}
          onOpenArmory={() => setShopOpen(true)}
          onLevelWon={handleLevelWon}
          onEnemySlain={handleEnemySlain}
          onUseHint={handleUseHint}
          onUseRevive={handleUseRevive}
          onBattleDurabilityWear={handleBattleDurabilityWear}
          onQuickRescuePurchase={handleQuickRescuePurchase}
        />
      )}

      {introKhanId !== null && KHAN_STORIES[introKhanId] && (
        <KhanIntroModal
          story={KHAN_STORIES[introKhanId]}
          onStart={() => {
            soundEngine.unlock();
            setIntroKhanId(null);
          }}
        />
      )}

      {shopOpen && (
        <ShopModal
          save={save}
          activeKhan={save.gearKhan}
          onClose={() => setShopOpen(false)}
          onBuyHero={handleBuyHero}
          onEquipHero={handleEquipHero}
          onBuyGear={handleBuyGear}
          onEquipGear={handleEquipGear}
          onRepairGear={handleRepairGear}
          onBuyConsumable={handleBuyConsumable}
          onPurchaseProduct={handlePurchaseProduct}
        />
      )}

      {missionsOpen && (
        <MissionsModal
          save={save}
          onClaim={handleClaimMission}
          onClose={() => setMissionsOpen(false)}
        />
      )}

      {leaderboardOpen && (
        <LeaderboardModal save={save} onClose={() => setLeaderboardOpen(false)} />
      )}

      {settingsOpen && (
        <SettingsModal
          save={save}
          onClose={() => setSettingsOpen(false)}
          onToggleMute={() => setSave((prev) => ({ ...prev, muted: !prev.muted }))}
          onToggleMusicMute={() =>
            setSave((prev) => ({ ...prev, musicMuted: !prev.musicMuted }))
          }
          onToggleTestMode={() =>
            setSave((prev) => ({ ...prev, testMode: !prev.testMode }))
          }
          onResetProgress={() => setSave(getDefaultSave())}
          onRestoreCloudSave={(restored) => {
            setSave((prev) => ({ ...prev, ...restored }));
            showToast('پیشرفت ابری بازیابی شد! ☁️');
          }}
        />
      )}

      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 22,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 60,
            padding: '10px 18px',
            borderRadius: 999,
            background: 'rgba(24, 15, 10, 0.96)',
            border: '1px solid rgba(251, 191, 36, 0.55)',
            color: '#fef3c7',
            fontSize: 13,
            fontWeight: 700,
            boxShadow: '0 10px 28px rgba(0,0,0,0.55)',
            whiteSpace: 'nowrap',
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;

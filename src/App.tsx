import { useCallback, useEffect, useRef, useState } from 'react';
import { AchievementsModal } from './components/AchievementsModal';
import { ExpeditionMapModal } from './components/ExpeditionMapModal';
import { FishInventoryModal } from './components/FishInventoryModal';
import type { CaptainNavMeta, CaptainPanelId } from './components/GameFrame';
import { GameHud } from './components/GameHud';
import { ProgressRail } from './components/ProgressRail';
import { QuestLogModal } from './components/QuestLogModal';
import { SharkCustomizerModal } from './components/SharkCustomizerModal';
import { StatusModal } from './components/StatusModal';
import { TitleScreen } from './components/TitleScreen';
import { createDefaultTrophyState, type TrophyState } from './game/achievements';
import { OceanGameEngine } from './game/engine';
import {
  createDefaultFishInventory,
  type FishBuffId,
  type FishCraftRecipe,
  type FishInventoryState,
  type FishSpeciesId,
} from './game/fish';
import {
  createDefaultQuestLog,
  type ClaimQuestResult,
  type QuestLogState,
} from './game/quests';
import { createDefaultProfile, type SharkProfile, type SharkSkinId } from './game/skins';
import type { ExpeditionMapData, HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  score: 0,
  bestScore: 0,
  combo: 1,
  maxCombo: 1,
  vitality: 3,
  maxVitality: 3,
  shieldCharges: 0,
  activeFishBuffCount: 0,
  surgeEnergy: 100,
  surgeGhostEnergy: 100,
  islandsCharted: 0,
  pearlsCollected: 0,
  zoneIndex: 1,
  zoneName: 'Mercan Resifi',
  activeWeather: 'clear',
  muted: false,
  defeatReason: '',
  isOrbiting: true,
  currentGyreKind: 'atoll',
  voyageProgress: 0,
  maxNorthMeters: 0,
  mapOpen: false,
  customizerOpen: false,
  questLogOpen: false,
  trophiesOpen: false,
  fishInventoryOpen: false,
  claimableQuests: 0,
  unlockedTrophiesCount: 0,
  discoveredFishCount: 0,
  fishInStockCount: 0,
  selectedSkinId: 'pelagic_white',
  stealthRemaining: 0,
  stealthDuration: 6.5,
  freezeRemaining: 0,
  freezeDuration: 6.0,
  thermalRemaining: 0,
  thermalDuration: 1.15,
  nearbyBossKind: null,
  nearbyVesselTier: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<OceanGameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [mapData, setMapData] = useState<ExpeditionMapData | null>(null);
  const [profile, setProfile] = useState<SharkProfile>(() => createDefaultProfile(0));
  const [questLog, setQuestLog] = useState<QuestLogState>(() => createDefaultQuestLog());
  const [trophyState, setTrophyState] = useState<TrophyState>(() => createDefaultTrophyState());
  const [fishInventory, setFishInventory] = useState<FishInventoryState>(() =>
    createDefaultFishInventory()
  );
  const [unlockAllSkins, setUnlockAllSkins] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';
    const deepShowcase = params.get('deep') === '1';
    const unlockAll = params.get('unlockall') === '1';
    const questDemo = params.get('questdemo') === '1';
    const biomesShowcase = params.get('biomes') === '1';
    const trophyDemo = params.get('trophydemo') === '1';
    const comboShowcase = params.get('combodemo') === '1';
    setUnlockAllSkins(unlockAll);

    let engineInstance: OceanGameEngine | null = null;
    const engine = new OceanGameEngine(
      container,
      (snapshot) => {
        setHud(snapshot);
        if (engineInstance) {
          if (snapshot.mapOpen) {
            setMapData(engineInstance.getMapData());
          } else {
            setMapData(null);
          }
          if (
            snapshot.customizerOpen ||
            snapshot.questLogOpen ||
            snapshot.trophiesOpen ||
            snapshot.fishInventoryOpen
          ) {
            setProfile(engineInstance.getProfile());
          }
          if (snapshot.questLogOpen) {
            setQuestLog(engineInstance.getQuestLog());
          }
          if (snapshot.trophiesOpen) {
            setTrophyState(engineInstance.getTrophyState());
          }
          if (snapshot.fishInventoryOpen) {
            setFishInventory(engineInstance.getFishInventory());
          }
        }
      },
      autostart,
      deepShowcase,
      unlockAll,
      questDemo,
      biomesShowcase,
      trophyDemo,
      comboShowcase
    );
    engineInstance = engine;
    engineRef.current = engine;
    setProfile(engine.getProfile());
    setQuestLog(engine.getQuestLog());
    setTrophyState(engine.getTrophyState());
    setFishInventory(engine.getFishInventory());

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleStart = useCallback(() => engineRef.current?.startGame(), []);
  const handlePause = useCallback(() => engineRef.current?.pauseGame(), []);
  const handleResume = useCallback(() => engineRef.current?.resumeGame(), []);
  const handleTitle = useCallback(() => engineRef.current?.returnToTitle(), []);
  const handleToggleMute = useCallback(() => engineRef.current?.toggleMute(), []);
  const handleOpenMap = useCallback(() => engineRef.current?.openMap(), []);
  const handleCloseMap = useCallback(() => engineRef.current?.closeMap(), []);
  const handleOpenCustomizer = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    setProfile(eng.getProfile());
    eng.openCustomizer();
  }, []);
  const handleCloseCustomizer = useCallback(() => engineRef.current?.closeCustomizer(), []);
  const handleOpenQuestLog = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    setProfile(eng.getProfile());
    setQuestLog(eng.getQuestLog());
    eng.openQuestLog();
  }, []);
  const handleCloseQuestLog = useCallback(() => engineRef.current?.closeQuestLog(), []);
  const handleOpenTrophies = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    setProfile(eng.getProfile());
    setTrophyState(eng.getTrophyState());
    eng.openTrophies();
  }, []);
  const handleCloseTrophies = useCallback(() => engineRef.current?.closeTrophies(), []);
  const handleOpenFishInventory = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    setProfile(eng.getProfile());
    setFishInventory(eng.getFishInventory());
    eng.openFishInventory();
  }, []);
  const handleCloseFishInventory = useCallback(() => engineRef.current?.closeFishInventory(), []);

  const handleTradeFish = useCallback(
    (speciesId: FishSpeciesId, quantity = 1) => {
      const eng = engineRef.current;
      if (!eng) return { pearlsEarned: 0, tradedCount: 0 };
      const res = eng.tradeFish(speciesId, quantity);
      setFishInventory(eng.getFishInventory());
      setProfile(eng.getProfile());
      setTrophyState(eng.getTrophyState());
      return res;
    },
    []
  );

  const handleCraftBuff = useCallback(
    (buffId: FishBuffId): { crafted: boolean; recipe: FishCraftRecipe | null } => {
      const eng = engineRef.current;
      if (!eng) return { crafted: false, recipe: null };
      const res = eng.craftBuff(buffId);
      setFishInventory(eng.getFishInventory());
      return res;
    },
    []
  );

  const handleClaimQuest = useCallback(
    (questId: string): ClaimQuestResult => {
      const eng = engineRef.current;
      if (!eng) {
        return {
          state: questLog,
          profile,
          claimedQuest: null,
          pearlsAwarded: 0,
          unlockedSkinId: null,
        };
      }
      const result = eng.claimQuest(questId);
      setQuestLog(eng.getQuestLog());
      setProfile(eng.getProfile());
      return result;
    },
    [profile, questLog]
  );

  const handleSelectSkin = useCallback((skinId: SharkSkinId) => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.selectSkin(skinId);
    setProfile(eng.getProfile());
  }, []);
  const handlePreviewSound = useCallback(() => engineRef.current?.playPreviewClick(), []);

  const handleSwitchPanel = useCallback(
    (panel: CaptainPanelId) => {
      if (panel === 'map') handleOpenMap();
      else if (panel === 'fish') handleOpenFishInventory();
      else if (panel === 'skins') handleOpenCustomizer();
      else if (panel === 'quests') handleOpenQuestLog();
      else if (panel === 'trophies') handleOpenTrophies();
    },
    [
      handleOpenCustomizer,
      handleOpenFishInventory,
      handleOpenMap,
      handleOpenQuestLog,
      handleOpenTrophies,
    ]
  );

  const captainNav: CaptainNavMeta = {
    canOpenMap: hud.phase === 'playing',
    claimableQuests: hud.claimableQuests,
    fishInStockCount: hud.fishInStockCount,
    discoveredFishCount: hud.discoveredFishCount,
    unlockedTrophiesCount: hud.unlockedTrophiesCount,
    onSwitchPanel: handleSwitchPanel,
  };

  const anySecondaryModalOpen =
    hud.customizerOpen || hud.questLogOpen || hud.trophiesOpen || hud.fishInventoryOpen;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#062236]">
      {/* Isolated Canvas mount container — React HUD updates never unmount or reset the 60fps loop */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {hud.phase === 'title' && !anySecondaryModalOpen && (
        <TitleScreen
          bestScore={hud.bestScore}
          muted={hud.muted}
          claimableQuests={hud.claimableQuests}
          unlockedTrophiesCount={hud.unlockedTrophiesCount}
          discoveredFishCount={hud.discoveredFishCount}
          onStart={handleStart}
          onOpenCustomizer={handleOpenCustomizer}
          onOpenQuestLog={handleOpenQuestLog}
          onOpenTrophies={handleOpenTrophies}
          onOpenFishInventory={handleOpenFishInventory}
          onToggleMute={handleToggleMute}
        />
      )}

      {hud.phase === 'playing' && (
        <GameHud
          hud={hud}
          onToggleMute={handleToggleMute}
          onOpenMap={handleOpenMap}
          onOpenCustomizer={handleOpenCustomizer}
          onOpenQuestLog={handleOpenQuestLog}
          onOpenTrophies={handleOpenTrophies}
          onOpenFishInventory={handleOpenFishInventory}
          onPause={handlePause}
          onRestart={handleStart}
        />
      )}

      {hud.phase === 'playing' && !hud.mapOpen && !anySecondaryModalOpen && (
        <ProgressRail
          voyageProgress={hud.voyageProgress}
          zoneIndex={hud.zoneIndex}
          maxNorthMeters={hud.maxNorthMeters}
          islandsCharted={hud.islandsCharted}
          onOpenMap={handleOpenMap}
        />
      )}

      {hud.phase === 'playing' && hud.mapOpen && mapData && (
        <ExpeditionMapModal data={mapData} nav={captainNav} onClose={handleCloseMap} />
      )}

      {(hud.phase === 'paused' || hud.phase === 'gameover') && !anySecondaryModalOpen && (
        <StatusModal
          hud={hud}
          onResume={handleResume}
          onRestart={handleStart}
          onOpenCustomizer={handleOpenCustomizer}
          onOpenTrophies={handleOpenTrophies}
          onOpenFishInventory={handleOpenFishInventory}
          onTitle={handleTitle}
        />
      )}

      {hud.customizerOpen && (
        <SharkCustomizerModal
          profile={profile}
          forceUnlockAll={unlockAllSkins}
          nav={captainNav}
          onSelectSkin={handleSelectSkin}
          onPreviewSound={handlePreviewSound}
          onClose={handleCloseCustomizer}
        />
      )}

      {hud.questLogOpen && (
        <QuestLogModal
          questLog={questLog}
          profile={profile}
          nav={captainNav}
          onClaimQuest={handleClaimQuest}
          onOpenCustomizer={handleOpenCustomizer}
          onClose={handleCloseQuestLog}
        />
      )}

      {hud.trophiesOpen && (
        <AchievementsModal
          trophyState={trophyState}
          totalPearls={profile.totalPearls}
          nav={captainNav}
          onClose={handleCloseTrophies}
        />
      )}

      {hud.fishInventoryOpen && (
        <FishInventoryModal
          inventory={fishInventory}
          totalPearls={profile.totalPearls}
          nav={captainNav}
          onTradeFish={handleTradeFish}
          onCraftBuff={handleCraftBuff}
          onClose={handleCloseFishInventory}
        />
      )}
    </div>
  );
}

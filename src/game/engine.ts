import {
  applyLifetimeStatDeltas,
  loadTrophyState,
  saveTrophyState,
  type LifetimeStatDeltas,
  type TrophyState,
} from './achievements';
import { OceanAudio } from './audio';
import {
  craftFishBuff,
  getDiscoveredFishCount,
  getTotalFishInStock,
  loadFishInventory,
  recordFishCatch,
  saveFishInventory,
  tradeFishForPearls,
  type FishBuffId,
  type FishCraftRecipe,
  type FishInventoryState,
  type FishSpeciesId,
} from './fish';
import { getComboBiolumProfile } from './comboVfx';
import { OceanParticleSystem, renderOceanWorld, type RenderCamera } from './renderer';
import {
  buildExpeditionMapData,
  createBiomesShowcaseWorld,
  createComboShowcaseWorld,
  createDeepShowcaseWorld,
  createEmptyInput,
  createInitialWorld,
  getGyreById,
  getNearbyBoss,
  getNearbyVessel,
  getVoyageProgress,
  stepWorld,
} from './rules';
import {
  applyQuestDeltas,
  claimQuestReward,
  getClaimableQuestCount,
  getDailyDateKey,
  loadQuestLog,
  refreshQuestLogForDate,
  saveQuestLog,
  type ClaimQuestResult,
  type QuestLogState,
  type QuestRunDeltas,
} from './quests';
import {
  evaluateSkinUnlockProgress,
  getSharkSkin,
  loadSharkProfile,
  saveSharkProfile,
  syncProfileUnlocks,
  type SharkProfile,
  type SharkSkinId,
} from './skins';
import type {
  ExpeditionMapData,
  GameEvent,
  GamePhase,
  HudSnapshot,
  InputState,
  WorldState,
} from './types';

const BEST_SCORE_KEY = 'okyanus_yorungesi_best_v1';

function loadBestScore(): number {
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score: number): void {
  try {
    window.localStorage.setItem(BEST_SCORE_KEY, String(Math.round(score)));
  } catch {
    // ignore storage quota errors
  }
}

function detectSoftwareRenderer(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
    if (!gl || !(gl instanceof WebGLRenderingContext)) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoft = /swiftshader|llvmpipe|software|mesa|angle.*swiftshader/i.test(renderer);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return isSoft;
  } catch {
    return false;
  }
}

export class OceanGameEngine {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private world: WorldState;
  private phase: GamePhase = 'title';
  private input: InputState = createEmptyInput();
  private keysHeld = new Set<string>();
  private audio = new OceanAudio();
  private fx = new OceanParticleSystem();
  private camera: RenderCamera = { x: -160, y: -40, shakeX: 0, shakeY: 0, zoom: 1 };

  private bestScore = 0;
  private hitstopTimer = 0;
  private trauma = 0;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private resizeObserver: ResizeObserver | null = null;
  private lastSnapshotKey = '';
  private destroyed = false;
  private isSoftware = false;
  private mapOpen = false;
  private customizerOpen = false;
  private questLogOpen = false;
  private trophiesOpen = false;
  private fishInventoryOpen = false;
  private deepShowcase = false;
  private biomesShowcase = false;
  private comboShowcase = false;
  private unlockAllSkins = false;
  private profile: SharkProfile;
  private questLog: QuestLogState;
  private trophyState: TrophyState;
  private fishInventory: FishInventoryState;
  private runTrackedPearls = 0;
  private runTrackedIslands = 0;
  private runTrackedVents = 0;
  private runTrackedOrbits = 0;
  private runTrackedVortexEscapes = 0;
  private runTrackedVolcanic = 0;
  private runTrackedGlacial = 0;
  private swimBubbleTimer = 0.22;
  private comboTrailTimer = 0.04;
  private comboRippleTimer = 0.18;

  constructor(
    container: HTMLElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    autostart = false,
    deepShowcase = false,
    unlockAllSkins = false,
    questDemo = false,
    biomesShowcase = false,
    trophyDemo = false,
    comboShowcase = false
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.bestScore = loadBestScore();
    this.isSoftware = detectSoftwareRenderer();
    this.deepShowcase = deepShowcase;
    this.biomesShowcase = biomesShowcase;
    this.comboShowcase = comboShowcase;
    this.unlockAllSkins = unlockAllSkins;
    this.profile = loadSharkProfile(this.bestScore, unlockAllSkins);
    this.questLog = loadQuestLog(getDailyDateKey(), questDemo);
    this.trophyState = loadTrophyState(trophyDemo);
    this.fishInventory = loadFishInventory(trophyDemo);
    if (this.profile.bestScore > this.bestScore) {
      this.bestScore = this.profile.bestScore;
    }
    this.world = comboShowcase
      ? createComboShowcaseWorld()
      : biomesShowcase
        ? createBiomesShowcaseWorld()
        : deepShowcase
          ? createDeepShowcaseWorld()
          : createInitialWorld(Math.floor(Date.now() % 1000000) || 202604);

    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('data-testid', 'ocean-canvas');
    this.canvas.style.display = 'block';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.cursor = 'pointer';
    this.container.innerHTML = '';
    this.container.appendChild(this.canvas);

    const ctx = this.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('2D canvas context unavailable');
    }
    this.ctx = ctx;

    this.handleResize();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.attachListeners();

    if (autostart) {
      this.startGame();
    } else {
      this.setPhase('title');
      // Position title camera so both sunlit Coral Atolls + Shark frame cleanly on right-center on desktop
      this.camera.x = this.width >= 900 ? -155 : 35;
      this.camera.y = -130;
    }

    this.lastTimestamp = performance.now();
    this.loop(this.lastTimestamp);
  }

  private isAnyModalOpen(): boolean {
    return (
      this.mapOpen ||
      this.customizerOpen ||
      this.questLogOpen ||
      this.trophiesOpen ||
      this.fishInventoryOpen
    );
  }

  private syncModalState(): void {
    document.body.dataset.map = this.mapOpen ? 'open' : 'closed';
    document.body.dataset.customizer = this.customizerOpen ? 'open' : 'closed';
    document.body.dataset.quests = this.questLogOpen ? 'open' : 'closed';
    document.body.dataset.trophies = this.trophiesOpen ? 'open' : 'closed';
    document.body.dataset.fish = this.fishInventoryOpen ? 'open' : 'closed';
    this.audio.setPaused(this.phase === 'paused' || this.isAnyModalOpen());
  }

  private closeAllModals(): void {
    this.mapOpen = false;
    this.customizerOpen = false;
    this.questLogOpen = false;
    this.trophiesOpen = false;
    this.fishInventoryOpen = false;
  }

  private setPhase(phase: GamePhase): void {
    this.phase = phase;
    if (phase !== 'playing' && this.mapOpen) {
      this.mapOpen = false;
    }
    document.body.dataset.state = phase;
    this.syncModalState();
    this.emitHudSnapshot(true);
  }

  private clearHeldInputs(): void {
    this.keysHeld.clear();
    this.input.orbitInHeld = false;
    this.input.orbitOutHeld = false;
    this.input.steerLeftHeld = false;
    this.input.steerRightHeld = false;
    this.input.launchJustPressed = false;
    this.input.surgeJustPressed = false;
    this.input.launchBufferTimer = 0;
    this.input.surgeBufferTimer = 0;
  }

  public startGame(): void {
    this.audio.unlock();
    this.clearHeldInputs();
    this.closeAllModals();
    this.fx.clear();
    this.hitstopTimer = 0;
    this.trauma = 0;
    const seed = Math.floor((Date.now() * 13) % 999999) + 17;
    this.world = this.comboShowcase
      ? createComboShowcaseWorld(seed)
      : this.biomesShowcase
        ? createBiomesShowcaseWorld(seed)
        : this.deepShowcase
          ? createDeepShowcaseWorld(seed)
          : createInitialWorld(seed);

    if (this.comboShowcase) {
      const p = this.world.player;
      const prof = getComboBiolumProfile(this.world.combo);
      // Pre-seed glowing bioluminescent trail + concentric water ripples along the shark's wake
      for (let i = 0; i < p.wakePoints.length; i += 2) {
        const pt = p.wakePoints[i];
        this.fx.spawnBiolumTrail(
          pt.x,
          pt.y,
          p.heading,
          3,
          prof.primaryColor,
          prof.secondaryColor,
          18
        );
      }
      this.fx.spawnWaterRipple(p.x, p.y, prof.rippleColor, 18, 108, 0.96);
      if (p.wakePoints.length >= 6) {
        const midPt = p.wakePoints[5];
        this.fx.spawnWaterRipple(midPt.x, midPt.y, prof.secondaryColor, 14, 92, 0.82);
      }
    }

    // Activate any crafted Fish Inventory expedition buffs on run start
    const buffs = this.fishInventory.activeBuffs;
    let buffsChanged = false;
    if (buffs.shieldCharges > 0) {
      this.world.player.shieldCharges = Math.max(this.world.player.shieldCharges, buffs.shieldCharges);
    }
    if (buffs.swiftCurrentRuns > 0) {
      this.world.player.speedBuffActive = true;
      buffs.swiftCurrentRuns = Math.max(0, buffs.swiftCurrentRuns - 1);
      buffsChanged = true;
    }
    if (buffs.volcanicSurgeRuns > 0) {
      this.world.player.surgeRegenBuffActive = true;
      this.world.player.surgeEnergy = 100;
      this.world.player.surgeGhostEnergy = 100;
      buffs.volcanicSurgeRuns = Math.max(0, buffs.volcanicSurgeRuns - 1);
      buffsChanged = true;
    }
    if (buffs.pearlMagnetRuns > 0) {
      this.world.player.magnetBuffActive = true;
      buffs.pearlMagnetRuns = Math.max(0, buffs.pearlMagnetRuns - 1);
      buffsChanged = true;
    }
    if (buffsChanged) {
      saveFishInventory(this.fishInventory);
    }

    this.runTrackedPearls = this.world.pearlsCollected;
    this.runTrackedIslands = this.world.islandsCharted;
    this.runTrackedVents = this.world.thermalVentsEntered;
    this.runTrackedOrbits = this.world.orbitsMade;
    this.runTrackedVortexEscapes = this.world.vortexEscapes;
    this.runTrackedVolcanic = this.world.volcanicIslandsCharted;
    this.runTrackedGlacial = this.world.glacialIslandsCharted;
    this.camera.x = this.world.player.x;
    this.camera.y = this.world.player.y - 70;
    this.camera.shakeX = 0;
    this.camera.shakeY = 0;

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.setPhase('playing');
  }

  public pauseGame(): void {
    if (this.phase !== 'playing') return;
    this.clearHeldInputs();
    this.setPhase('paused');
  }

  public resumeGame(): void {
    if (this.phase !== 'paused') return;
    this.audio.unlock();
    this.clearHeldInputs();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.setPhase('playing');
  }

  public returnToTitle(): void {
    this.clearHeldInputs();
    this.fx.clear();
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.world = createInitialWorld(202604);
    this.camera.x = this.width >= 900 ? -155 : 35;
    this.camera.y = -130;
    this.setPhase('title');
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.toggleMute();
    this.emitHudSnapshot(true);
  }

  public openMap(): void {
    if (this.phase !== 'playing' || this.mapOpen) return;
    this.clearHeldInputs();
    this.closeAllModals();
    this.mapOpen = true;
    this.syncModalState();
    this.emitHudSnapshot(true);
  }

  public closeMap(): void {
    if (!this.mapOpen) return;
    this.clearHeldInputs();
    this.mapOpen = false;
    this.syncModalState();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.emitHudSnapshot(true);
  }

  public toggleMap(): void {
    if (this.phase !== 'playing') return;
    if (this.mapOpen) this.closeMap();
    else this.openMap();
  }

  public openCustomizer(): void {
    if (this.customizerOpen) return;
    this.audio.unlock();
    this.clearHeldInputs();
    this.closeAllModals();
    this.customizerOpen = true;
    this.syncModalState();
    this.emitHudSnapshot(true);
  }

  public closeCustomizer(): void {
    if (!this.customizerOpen) return;
    this.clearHeldInputs();
    this.customizerOpen = false;
    this.syncModalState();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.emitHudSnapshot(true);
  }

  public toggleCustomizer(): void {
    if (this.customizerOpen) this.closeCustomizer();
    else this.openCustomizer();
  }

  public openQuestLog(): void {
    if (this.questLogOpen) return;
    this.audio.unlock();
    this.clearHeldInputs();
    this.questLog = refreshQuestLogForDate(this.questLog, getDailyDateKey());
    this.closeAllModals();
    this.questLogOpen = true;
    this.syncModalState();
    this.emitHudSnapshot(true);
  }

  public closeQuestLog(): void {
    if (!this.questLogOpen) return;
    this.clearHeldInputs();
    this.questLogOpen = false;
    this.syncModalState();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.emitHudSnapshot(true);
  }

  public toggleQuestLog(): void {
    if (this.questLogOpen) this.closeQuestLog();
    else this.openQuestLog();
  }

  public openTrophies(): void {
    if (this.trophiesOpen) return;
    this.audio.unlock();
    this.clearHeldInputs();
    this.closeAllModals();
    this.trophiesOpen = true;
    this.syncModalState();
    this.emitHudSnapshot(true);
  }

  public closeTrophies(): void {
    if (!this.trophiesOpen) return;
    this.clearHeldInputs();
    this.trophiesOpen = false;
    this.syncModalState();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.emitHudSnapshot(true);
  }

  public toggleTrophies(): void {
    if (this.trophiesOpen) this.closeTrophies();
    else this.openTrophies();
  }

  public getTrophyState(): TrophyState {
    return {
      stats: { ...this.trophyState.stats },
      unlockedIds: [...this.trophyState.unlockedIds],
      unlockedDates: { ...this.trophyState.unlockedDates },
    };
  }

  public openFishInventory(): void {
    if (this.fishInventoryOpen) return;
    this.audio.unlock();
    this.clearHeldInputs();
    this.closeAllModals();
    this.fishInventoryOpen = true;
    this.syncModalState();
    this.emitHudSnapshot(true);
  }

  public closeFishInventory(): void {
    if (!this.fishInventoryOpen) return;
    this.clearHeldInputs();
    this.fishInventoryOpen = false;
    this.syncModalState();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.emitHudSnapshot(true);
  }

  public toggleFishInventory(): void {
    if (this.fishInventoryOpen) this.closeFishInventory();
    else this.openFishInventory();
  }

  public getFishInventory(): FishInventoryState {
    const speciesCopy = { ...this.fishInventory.species };
    for (const k of Object.keys(speciesCopy) as FishSpeciesId[]) {
      speciesCopy[k] = { ...speciesCopy[k] };
    }
    return {
      ...this.fishInventory,
      species: speciesCopy,
      activeBuffs: { ...this.fishInventory.activeBuffs },
    };
  }

  public tradeFish(
    speciesId: FishSpeciesId,
    quantity = 1
  ): { pearlsEarned: number; tradedCount: number } {
    const res = tradeFishForPearls(this.fishInventory, speciesId, quantity);
    if (res.tradedCount > 0) {
      this.fishInventory = res.state;
      saveFishInventory(this.fishInventory);
      this.recordProfileProgress(res.pearlsEarned, 0, 0, this.bestScore, 0);
      this.recordTrophyProgress({ pearlsCollected: res.pearlsEarned });
      this.audio.unlock();
      this.audio.playPickup('pearl', 4);
      this.emitHudSnapshot(true);
    }
    return { pearlsEarned: res.pearlsEarned, tradedCount: res.tradedCount };
  }

  public craftBuff(
    buffId: FishBuffId
  ): { crafted: boolean; recipe: FishCraftRecipe | null } {
    const res = craftFishBuff(this.fishInventory, buffId);
    if (res.crafted) {
      this.fishInventory = res.state;
      saveFishInventory(this.fishInventory);

      // Immediately apply crafted buff to active player shark when in a run!
      if (buffId === 'glacial_shield') {
        this.world.player.shieldCharges = Math.min(3, this.world.player.shieldCharges + 1);
      } else if (buffId === 'swift_current') {
        this.world.player.speedBuffActive = true;
      } else if (buffId === 'volcanic_surge') {
        this.world.player.surgeRegenBuffActive = true;
        this.world.player.surgeEnergy = 100;
        this.world.player.surgeGhostEnergy = 100;
      } else if (buffId === 'pearl_magnet') {
        this.world.player.magnetBuffActive = true;
      }

      this.audio.unlock();
      this.audio.playPowerup(buffId === 'glacial_shield' ? 'freeze' : 'stealth');
      this.emitHudSnapshot(true);
    }
    return { crafted: res.crafted, recipe: res.recipe };
  }

  private recordTrophyProgress(deltas: LifetimeStatDeltas): void {
    const dateLabel = new Date().toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    const { state, newlyUnlocked, bonusPearls } = applyLifetimeStatDeltas(
      this.trophyState,
      deltas,
      dateLabel
    );
    this.trophyState = state;
    saveTrophyState(this.trophyState);

    if (bonusPearls > 0) {
      this.recordProfileProgress(bonusPearls, 0, 0, this.bestScore, 0);
    }
    if (newlyUnlocked.length > 0 && this.phase === 'playing') {
      this.audio.playTrophyUnlock();
      const p = this.world.player;
      for (let i = 0; i < newlyUnlocked.length; i++) {
        this.fx.spawnCallout(
          p.x,
          p.y - 46 - i * 24,
          `Kupa Açıldı: ${newlyUnlocked[i].title}!`,
          '#f7df99',
          1.18
        );
      }
      this.fx.spawnBurst(p.x, p.y, 18, '#f7df99', 65, 190, 'sparkle', 2.8, 5.5);
    }
  }

  public getQuestLog(): QuestLogState {
    return {
      dailyDateKey: this.questLog.dailyDateKey,
      dailyMissions: this.questLog.dailyMissions.map((q) => ({ ...q })),
      expeditionQuests: this.questLog.expeditionQuests.map((q) => ({ ...q })),
    };
  }

  public claimQuest(questId: string): ClaimQuestResult {
    const res = claimQuestReward(this.questLog, this.profile, questId);
    if (res.claimedQuest) {
      this.questLog = res.state;
      this.profile = res.profile;
      saveQuestLog(this.questLog);
      saveSharkProfile(this.profile);
      this.audio.unlock();
      this.audio.playQuestClaim(res.unlockedSkinId !== null);
      this.emitHudSnapshot(true);
    }
    return res;
  }

  private recordQuestProgress(deltas: QuestRunDeltas): void {
    const refreshed = refreshQuestLogForDate(this.questLog, getDailyDateKey());
    const { state, newlyCompleted } = applyQuestDeltas(refreshed, deltas);
    if (state !== this.questLog) {
      this.questLog = state;
      saveQuestLog(this.questLog);
    }
    if (newlyCompleted.length > 0 && this.phase === 'playing') {
      this.audio.playSkinUnlock();
      const p = this.world.player;
      for (let i = 0; i < newlyCompleted.length; i++) {
        this.fx.spawnCallout(
          p.x,
          p.y - 42 - i * 24,
          `Görev Tamamlandı: ${newlyCompleted[i].title}!`,
          '#f7df99',
          1.12
        );
      }
      this.fx.spawnBurst(p.x, p.y, 16, '#f7df99', 60, 175, 'sparkle', 2.5, 5.2);
    }
  }

  public getProfile(): SharkProfile {
    return {
      ...this.profile,
      unlockedSkinIds: [...this.profile.unlockedSkinIds],
    };
  }

  public selectSkin(skinId: SharkSkinId): void {
    const skin = getSharkSkin(skinId);
    const prog = evaluateSkinUnlockProgress(skin, this.profile, this.unlockAllSkins);
    if (!prog.unlocked) return;
    this.profile = {
      ...this.profile,
      selectedSkinId: skin.id,
    };
    saveSharkProfile(this.profile);
    this.audio.unlock();
    this.audio.playUiSelect();
    this.emitHudSnapshot(true);
  }

  public playPreviewClick(): void {
    this.audio.unlock();
    this.audio.playUiSelect();
  }

  private recordProfileProgress(
    deltaPearls: number,
    deltaIslands: number,
    deltaBossEvades: number,
    bestScore: number,
    deltaThermalVents = 0
  ): void {
    if (
      deltaPearls <= 0 &&
      deltaIslands <= 0 &&
      deltaBossEvades <= 0 &&
      deltaThermalVents <= 0 &&
      bestScore <= this.profile.bestScore
    ) {
      return;
    }

    const updated: SharkProfile = {
      ...this.profile,
      totalPearls: this.profile.totalPearls + Math.max(0, deltaPearls),
      totalIslands: this.profile.totalIslands + Math.max(0, deltaIslands),
      bossesEvaded: this.profile.bossesEvaded + Math.max(0, deltaBossEvades),
      thermalVentsEntered: this.profile.thermalVentsEntered + Math.max(0, deltaThermalVents),
      bestScore: Math.max(this.profile.bestScore, Math.round(bestScore)),
    };

    const { profile: synced, newlyUnlocked } = syncProfileUnlocks(updated);
    this.profile = synced;
    saveSharkProfile(this.profile);

    if (newlyUnlocked.length > 0 && this.phase === 'playing') {
      this.audio.playSkinUnlock();
      const p = this.world.player;
      for (let i = 0; i < newlyUnlocked.length; i++) {
        this.fx.spawnCallout(
          p.x,
          p.y - 34 - i * 24,
          `Yeni Kostüm: ${newlyUnlocked[i].name}!`,
          '#f7df99',
          1.2
        );
      }
      this.fx.spawnBurst(p.x, p.y, 18, '#f7df99', 65, 185, 'sparkle', 2.8, 5.5);
    }
  }

  public getMapData(): ExpeditionMapData {
    return buildExpeditionMapData(this.world);
  }

  public triggerPrimaryAction(): void {
    this.audio.unlock();
    if (this.customizerOpen) return;
    if (this.phase === 'title') {
      this.startGame();
      return;
    }
    if (this.phase !== 'playing' || this.mapOpen) return;
    if (this.world.player.mode === 'orbit') {
      this.input.launchJustPressed = true;
    } else {
      this.input.surgeJustPressed = true;
    }
  }

  private handleResize(): void {
    const rect = this.container.getBoundingClientRect();
    this.width = Math.max(320, Math.round(rect.width || window.innerWidth));
    this.height = Math.max(320, Math.round(rect.height || window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Subtle responsive zoom so narrow mobile viewports see plenty of surrounding ocean
    this.camera.zoom = this.width < 640 ? 0.78 : this.width < 1024 ? 0.9 : 1.0;
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;

    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    if (this.trophiesOpen) {
      if (code === 'Escape' || code === 'KeyT') this.closeTrophies();
      else if (code === 'KeyM' && this.phase === 'playing') this.openMap();
      else if (code === 'KeyI') this.openFishInventory();
      else if (code === 'KeyQ') this.openQuestLog();
      else if (code === 'KeyC') this.openCustomizer();
      else if (code === 'KeyV') this.toggleMute();
      return;
    }

    if (this.fishInventoryOpen) {
      if (code === 'Escape' || code === 'KeyI') this.closeFishInventory();
      else if (code === 'KeyM' && this.phase === 'playing') this.openMap();
      else if (code === 'KeyT') this.openTrophies();
      else if (code === 'KeyQ') this.openQuestLog();
      else if (code === 'KeyC') this.openCustomizer();
      else if (code === 'KeyV') this.toggleMute();
      return;
    }

    if (this.questLogOpen) {
      if (code === 'Escape' || code === 'KeyQ') {
        this.closeQuestLog();
      } else if (code === 'KeyM' && this.phase === 'playing') {
        this.openMap();
      } else if (code === 'KeyC') {
        this.openCustomizer();
      } else if (code === 'KeyT') {
        this.openTrophies();
      } else if (code === 'KeyI') {
        this.openFishInventory();
      } else if (code === 'KeyV') {
        this.toggleMute();
      }
      return;
    }

    if (this.customizerOpen) {
      if (code === 'Escape' || code === 'KeyC') {
        this.closeCustomizer();
      } else if (code === 'KeyM' && this.phase === 'playing') {
        this.openMap();
      } else if (code === 'KeyQ') {
        this.openQuestLog();
      } else if (code === 'KeyT') {
        this.openTrophies();
      } else if (code === 'KeyI') {
        this.openFishInventory();
      } else if (code === 'KeyV') {
        this.toggleMute();
      }
      return;
    }

    if (code === 'KeyT') {
      this.toggleTrophies();
      return;
    }

    if (code === 'KeyI') {
      this.toggleFishInventory();
      return;
    }

    if (code === 'KeyQ') {
      this.toggleQuestLog();
      return;
    }

    if (code === 'KeyC') {
      this.toggleCustomizer();
      return;
    }

    if (this.phase === 'title') {
      if (code === 'Space' || code === 'Enter') {
        this.startGame();
      } else if (code === 'KeyV') {
        this.toggleMute();
      }
      return;
    }

    if (this.phase === 'gameover') {
      if (code === 'Space' || code === 'Enter' || code === 'KeyR') {
        this.startGame();
      } else if (code === 'KeyV') {
        this.toggleMute();
      }
      return;
    }

    if (code === 'KeyM') {
      if (this.phase === 'playing') {
        this.toggleMap();
      }
      return;
    }

    if (code === 'KeyV') {
      this.toggleMute();
      return;
    }

    if (code === 'Escape') {
      if (this.mapOpen) {
        this.closeMap();
      } else if (this.phase === 'playing') {
        this.pauseGame();
      } else if (this.phase === 'paused') {
        this.resumeGame();
      }
      return;
    }

    if (code === 'KeyP') {
      if (this.mapOpen) {
        this.closeMap();
      }
      if (this.phase === 'playing') this.pauseGame();
      else if (this.phase === 'paused') this.resumeGame();
      return;
    }

    if (code === 'KeyR' && (this.phase === 'playing' || this.phase === 'paused')) {
      this.startGame();
      return;
    }

    if (this.phase !== 'playing' || this.isAnyModalOpen()) return;

    const alreadyHeld = this.keysHeld.has(code);
    this.keysHeld.add(code);
    this.syncHeldControls();

    if (!alreadyHeld) {
      if (code === 'Space' || code === 'Enter') {
        this.audio.unlock();
        if (this.world.player.mode === 'orbit') {
          this.input.launchJustPressed = true;
        } else {
          this.input.surgeJustPressed = true;
        }
      } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
        this.audio.unlock();
        this.input.surgeJustPressed = true;
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
    this.syncHeldControls();
  };

  private syncHeldControls(): void {
    this.input.orbitInHeld = this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp');
    this.input.orbitOutHeld = this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown');
    this.input.steerLeftHeld = this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft');
    this.input.steerRightHeld = this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight');
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (this.phase !== 'playing' || this.isAnyModalOpen()) return;
    this.audio.unlock();
    if (this.world.player.mode === 'orbit') {
      this.input.launchJustPressed = true;
    } else {
      this.input.surgeJustPressed = true;
    }
  };

  private onBlur = (): void => {
    this.clearHeldInputs();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.clearHeldInputs();
    }
  };

  private onWindowResize = (): void => {
    this.handleResize();
  };

  private attachListeners(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.onWindowResize);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
  }

  private processEvents(events: GameEvent[]): void {
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      switch (ev.type) {
        case 'launch': {
          const comboProf = getComboBiolumProfile(this.world.combo);
          this.audio.playLaunch(ev.intensity ?? 1);
          this.fx.spawnBurst(ev.x, ev.y, 12, '#e6f9fc', 65, 190, 'foam', 2.5, 5.5);
          this.fx.spawnBubbles(ev.x, ev.y, 5, 14);
          this.fx.spawnRing(ev.x, ev.y, 'rgba(232, 250, 252, 0.85)', 12, 0.42);
          if (comboProf.tier >= 1) {
            this.fx.spawnBiolumTrail(
              ev.x,
              ev.y,
              this.world.player.heading,
              5 + comboProf.tier * 2,
              comboProf.primaryColor,
              comboProf.secondaryColor,
              18
            );
            this.fx.spawnWaterRipple(ev.x, ev.y, comboProf.rippleColor, 14, 96 + comboProf.tier * 14, 0.85);
            if (comboProf.tier >= 2) {
              this.fx.spawnWaterRipple(ev.x, ev.y, comboProf.secondaryColor, 8, 72 + comboProf.tier * 10, 0.66);
            }
          }
          break;
        }
        case 'whirlpool_escape': {
          const comboProf = getComboBiolumProfile(this.world.combo);
          this.audio.playLaunch(1.3);
          this.audio.playCatch(this.world.combo + 1, true);
          this.trauma = Math.min(1, this.trauma + 0.32);
          this.fx.spawnBurst(ev.x, ev.y, 20, '#9beeff', 90, 250, 'splash', 3, 6.5);
          this.fx.spawnBubbles(ev.x, ev.y, 8, 16);
          this.fx.spawnRing(ev.x, ev.y, '#9beeff', 16, 0.55);
          this.fx.spawnWaterRipple(ev.x, ev.y, comboProf.tier >= 1 ? comboProf.rippleColor : '#78f5ff', 18, 122, 0.92);
          this.fx.spawnBiolumTrail(
            ev.x,
            ev.y,
            this.world.player.heading,
            8,
            comboProf.tier >= 1 ? comboProf.primaryColor : '#78f5ff',
            comboProf.tier >= 1 ? comboProf.secondaryColor : '#ffe58c',
            20
          );
          if (ev.label) this.fx.spawnCallout(ev.x, ev.y, ev.label, '#9beeff', 1.08);
          break;
        }
        case 'catch': {
          const comboProf = getComboBiolumProfile(this.world.combo);
          this.audio.playCatch(this.world.combo, false, ev.kind);
          this.fx.spawnBurst(ev.x, ev.y, 8, '#d4f6fa', 40, 120, 'foam', 2, 4.5);
          this.fx.spawnBubbles(ev.x, ev.y, 4, 12);
          this.fx.spawnRing(ev.x, ev.y, 'rgba(182, 240, 244, 0.8)', 14, 0.48);
          if (comboProf.tier >= 1) {
            this.fx.spawnWaterRipple(ev.x, ev.y, comboProf.rippleColor, 16, 102 + comboProf.tier * 12, 0.88);
            this.fx.spawnBiolumTrail(
              ev.x,
              ev.y,
              this.world.player.heading,
              4 + comboProf.tier * 2,
              comboProf.primaryColor,
              comboProf.secondaryColor,
              16
            );
          }
          if (ev.label) this.fx.spawnCallout(ev.x, ev.y, ev.label, '#e6f7f5', 1.0);
          break;
        }
        case 'perfect_catch': {
          const comboProf = getComboBiolumProfile(this.world.combo);
          this.audio.playCatch(this.world.combo, true, ev.kind);
          this.fx.spawnBurst(ev.x, ev.y, 18, '#fae39c', 65, 195, 'sparkle', 2.5, 5.5);
          this.fx.spawnBubbles(ev.x, ev.y, 6, 14);
          this.fx.spawnRing(ev.x, ev.y, '#fae39c', 16, 0.62);
          this.fx.spawnWaterRipple(ev.x, ev.y, comboProf.tier >= 1 ? comboProf.rippleColor : '#78f5ff', 14, 112 + comboProf.tier * 14, 0.96);
          this.fx.spawnWaterRipple(ev.x, ev.y, comboProf.tier >= 3 ? '#f7df99' : '#b2fcff', 24, 134 + comboProf.tier * 12, 1.08);
          this.fx.spawnBiolumTrail(
            ev.x,
            ev.y,
            this.world.player.heading,
            9,
            comboProf.tier >= 1 ? comboProf.primaryColor : '#78f5ff',
            comboProf.tier >= 1 ? comboProf.secondaryColor : '#ffe58c',
            22
          );
          if (ev.label) this.fx.spawnCallout(ev.x, ev.y, ev.label, '#fae39c', 1.15);
          this.recordQuestProgress({ perfectCatches: 1 });
          break;
        }
        case 'pickup':
          this.audio.playPickup(ev.kind, ev.intensity ?? 1);
          this.fx.spawnBurst(
            ev.x,
            ev.y,
            ev.kind === 'nautilus' ? 16 : 6,
            ev.kind === 'nautilus' ? '#f7cf68' : '#f4f8fa',
            45,
            145,
            'sparkle',
            2,
            4.5
          );
          if (ev.label) {
            this.fx.spawnCallout(
              ev.x,
              ev.y,
              ev.label,
              ev.kind === 'nautilus' ? '#f7cf68' : '#e6f6fa',
              ev.kind === 'nautilus' ? 1.12 : 0.92
            );
          }
          break;
        case 'fish_catch': {
          const speciesId = ev.fishSpeciesId ?? 'sardine';
          const caught = recordFishCatch(this.fishInventory, speciesId);
          this.fishInventory = caught.state;
          saveFishInventory(this.fishInventory);
          this.audio.playPickup('fish', caught.newlyDiscovered ? 5 : 2);
          this.fx.spawnBurst(ev.x, ev.y, caught.newlyDiscovered ? 16 : 8, caught.def.accentColor, 48, 155, 'sparkle', 2.2, 4.8);
          if (caught.newlyDiscovered) {
            this.recordProfileProgress(5, 0, 0, this.bestScore, 0);
            this.fx.spawnCallout(ev.x, ev.y - 12, `Yeni Tür: ${caught.def.name}! (+5 İnci)`, '#f7df99', 1.12);
          } else if (ev.label) {
            this.fx.spawnCallout(ev.x, ev.y, ev.label, '#d6f5fa', 0.94);
          }
          this.recordTrophyProgress({
            uniqueFishDiscovered: getDiscoveredFishCount(this.fishInventory),
          });
          break;
        }
        case 'nautilus_heal':
          this.audio.playPickup('nautilus');
          this.fx.spawnBurst(ev.x, ev.y, 20, '#f7cf68', 60, 190, 'sparkle', 3, 6);
          this.fx.spawnRing(ev.x, ev.y, '#f7cf68', 16, 0.65);
          if (ev.label) this.fx.spawnCallout(ev.x, ev.y, ev.label, '#fae39c', 1.18);
          break;
        case 'powerup_stealth':
          this.audio.playPowerup('stealth');
          this.fx.spawnBurst(ev.x, ev.y, 22, '#d8c4ff', 65, 200, 'sparkle', 2.8, 6);
          this.fx.spawnBubbles(ev.x, ev.y, 6, 15);
          this.fx.spawnRing(ev.x, ev.y, '#d8c4ff', 18, 0.72);
          if (ev.label) this.fx.spawnCallout(ev.x, ev.y, ev.label, '#e4d6ff', 1.18);
          this.recordQuestProgress({ oysters: 1 });
          break;
        case 'powerup_freeze':
          this.audio.playPowerup('freeze');
          this.fx.spawnBurst(ev.x, ev.y, 24, '#aef2ff', 70, 215, 'sparkle', 2.8, 6);
          this.fx.spawnBubbles(ev.x, ev.y, 7, 16);
          this.fx.spawnRing(ev.x, ev.y, '#aef2ff', 22, 0.78);
          if (ev.label) this.fx.spawnCallout(ev.x, ev.y, ev.label, '#b8f4ff', 1.18);
          this.recordQuestProgress({ oysters: 1 });
          break;
        case 'thermal_boost':
          this.audio.playThermalBoost();
          this.trauma = Math.min(1, this.trauma + 0.36);
          this.fx.spawnBurst(ev.x, ev.y, 22, '#ffbc5e', 95, 275, 'sparkle', 2.8, 6.2);
          this.fx.spawnBubbles(ev.x, ev.y, 11, 18);
          this.fx.spawnRing(ev.x, ev.y, '#ffbe66', 20, 0.68);
          if (ev.label) this.fx.spawnCallout(ev.x, ev.y - 10, ev.label, '#ffd88a', 1.2);
          break;
        case 'boss_encounter':
          this.recordTrophyProgress({ bossEncounters: 1 });
          break;
        case 'boss_evade':
          this.audio.playCatch(this.world.combo + 2, true);
          this.fx.spawnBurst(ev.x, ev.y, 20, '#fae39c', 65, 190, 'sparkle', 3, 6);
          this.fx.spawnRing(ev.x, ev.y, '#fae39c', 18, 0.65);
          if (ev.label) this.fx.spawnCallout(ev.x, ev.y - 12, ev.label, '#fae39c', 1.16);
          this.recordProfileProgress(0, 0, 1, this.bestScore, 0);
          this.recordQuestProgress({ bossEvades: 1 });
          this.recordTrophyProgress({ bossesEvaded: 1 });
          break;
        case 'ship_evade':
          this.audio.playCatch(this.world.combo + 1, false);
          this.fx.spawnBurst(ev.x, ev.y, 12, '#aef2ff', 50, 150, 'sparkle', 2.4, 5);
          if (ev.label) this.fx.spawnCallout(ev.x, ev.y - 10, ev.label, '#aef2ff', 1.04);
          this.recordTrophyProgress({ shipsEvaded: 1 });
          break;
        case 'shield_block':
          this.audio.playShieldBlock();
          this.trauma = Math.min(1, this.trauma + 0.3);
          this.fx.spawnBurst(ev.x, ev.y, 20, '#aef2ff', 75, 220, 'sparkle', 2.8, 5.8);
          this.fx.spawnRing(ev.x, ev.y, '#b8f6ff', 22, 0.65);
          if (ev.label) this.fx.spawnCallout(ev.x, ev.y - 12, ev.label, '#ccf8ff', 1.12);
          this.fishInventory = {
            ...this.fishInventory,
            activeBuffs: {
              ...this.fishInventory.activeBuffs,
              shieldCharges: this.world.player.shieldCharges,
            },
          };
          saveFishInventory(this.fishInventory);
          break;
        case 'volcano_erupt':
          this.audio.playVolcanoErupt();
          this.trauma = Math.min(1, this.trauma + 0.34);
          this.fx.spawnBurst(ev.x, ev.y, 18, '#ff9c47', 80, 240, 'sparkle', 2.8, 6);
          this.fx.spawnRing(ev.x, ev.y, '#ff8d3d', 28, 0.68);
          break;
        case 'surge': {
          const spd = Math.hypot(this.world.player.vx, this.world.player.vy);
          this.audio.playSurge(Math.max(0.85, Math.min(1.6, spd / 420)));
          this.trauma = Math.min(1, this.trauma + 0.22);
          this.fx.spawnBurst(ev.x, ev.y, 16, '#a6f2fa', 80, 230, 'foam', 2.5, 5.5);
          this.fx.spawnBubbles(ev.x, ev.y, 7, 14);
          this.fx.spawnRing(ev.x, ev.y, '#a6f2fa', 14, 0.4);
          this.recordQuestProgress({ surges: 1 });
          break;
        }
        case 'telegraph':
          this.audio.playTelegraph(ev.kind);
          break;
        case 'swimmers_flee':
          this.audio.playSwimmersFlee();
          this.fx.spawnBurst(ev.x, ev.y, 10, '#eefbff', 45, 130, 'foam', 2, 4.5);
          this.fx.spawnBubbles(ev.x, ev.y, 4, 14);
          if (ev.label) this.fx.spawnCallout(ev.x, ev.y - 6, ev.label, '#ffe4b5', 0.92);
          break;
        case 'damage':
          this.audio.playDamage();
          this.hitstopTimer = 0.058;
          this.trauma = Math.min(1, this.trauma + 0.78);
          this.fx.spawnBurst(ev.x, ev.y, 24, '#ffd2ba', 90, 270, 'splash', 3, 7);
          this.fx.spawnRing(ev.x, ev.y, '#f59272', 18, 0.58);
          break;
        case 'zone_change':
          if (ev.label) {
            this.fx.spawnCallout(ev.x, ev.y - 30, ev.label, '#f7e5b7', 1.25);
          }
          // Subtle resonant whale call welcoming player into deeper waters!
          if ((ev.value ?? 1) >= 2) {
            this.audio.playWhaleSong((ev.value ?? 2) % 3, 0.82);
          }
          break;
        case 'gameover':
          this.audio.playGameOver();
          this.hitstopTimer = 0.075;
          this.trauma = 0.95;
          break;
      }
    }
  }

  private emitHudSnapshot(force = false): void {
    const score = Math.round(this.world.score);
    if (score > this.bestScore) {
      this.bestScore = score;
      saveBestScore(this.bestScore);
    }

    const maxNorthMeters = Math.round(this.world.maxNorthDistance / 4);

    if (this.phase === 'playing') {
      const deltaPearls = Math.max(0, this.world.pearlsCollected - this.runTrackedPearls);
      const deltaIslands = Math.max(0, this.world.islandsCharted - this.runTrackedIslands);
      const deltaVents = Math.max(0, this.world.thermalVentsEntered - this.runTrackedVents);
      const deltaOrbits = Math.max(0, this.world.orbitsMade - this.runTrackedOrbits);
      const deltaVortex = Math.max(0, this.world.vortexEscapes - this.runTrackedVortexEscapes);
      const deltaVolcanic = Math.max(0, this.world.volcanicIslandsCharted - this.runTrackedVolcanic);
      const deltaGlacial = Math.max(0, this.world.glacialIslandsCharted - this.runTrackedGlacial);

      if (
        deltaPearls > 0 ||
        deltaIslands > 0 ||
        deltaVents > 0 ||
        this.bestScore > this.profile.bestScore
      ) {
        this.runTrackedPearls = this.world.pearlsCollected;
        this.runTrackedIslands = this.world.islandsCharted;
        this.runTrackedVents = this.world.thermalVentsEntered;
        this.recordProfileProgress(deltaPearls, deltaIslands, 0, this.bestScore, deltaVents);
        this.recordQuestProgress({
          pearls: deltaPearls,
          islands: deltaIslands,
          thermalVents: deltaVents,
          maxCombo: this.world.maxCombo,
          maxNorthMeters,
        });
      } else if (maxNorthMeters > 0 || this.world.maxCombo > 1) {
        this.recordQuestProgress({
          maxCombo: this.world.maxCombo,
          maxNorthMeters,
        });
      }

      if (
        deltaOrbits > 0 ||
        deltaVortex > 0 ||
        deltaVolcanic > 0 ||
        deltaGlacial > 0 ||
        deltaPearls > 0 ||
        this.world.maxCombo > this.trophyState.stats.bestVortexChain ||
        maxNorthMeters > this.trophyState.stats.maxNorthMeters ||
        this.bestScore > this.trophyState.stats.bestScore
      ) {
        this.runTrackedOrbits = this.world.orbitsMade;
        this.runTrackedVortexEscapes = this.world.vortexEscapes;
        this.runTrackedVolcanic = this.world.volcanicIslandsCharted;
        this.runTrackedGlacial = this.world.glacialIslandsCharted;
        this.recordTrophyProgress({
          orbitsMade: deltaOrbits,
          vortexEscapes: deltaVortex,
          volcanicIslandsCharted: deltaVolcanic,
          glacialIslandsCharted: deltaGlacial,
          pearlsCollected: deltaPearls,
          vortexChain: this.world.maxCombo,
          maxNorthMeters,
          bestScore: this.bestScore,
        });
      }
    }

    const p = this.world.player;
    const currentGyre = getGyreById(this.world, p.gyreId);
    // Quantize surge bar to 2% steps so React HUD reconciles cleanly without high-frequency churn
    const surgeInt = Math.min(100, Math.round(p.surgeEnergy / 2) * 2);
    const ghostInt = Math.min(100, Math.round(p.surgeGhostEnergy / 2) * 2);

    const voyageProgress = getVoyageProgress(this.world);
    const stealthTenths = Math.ceil(p.stealthTimer * 10) / 10;
    const freezeTenths = Math.ceil(this.world.currentFreezeTimer * 10) / 10;
    const thermalTenths = Math.ceil(p.thermalBoostTimer * 10) / 10;
    const claimableQuests = getClaimableQuestCount(this.questLog);
    const unlockedTrophiesCount = this.trophyState.unlockedIds.length;
    const discoveredFishCount = getDiscoveredFishCount(this.fishInventory);
    const fishInStockCount = getTotalFishInStock(this.fishInventory);
    const activeFishBuffCount =
      (p.shieldCharges > 0 ? 1 : 0) +
      (p.speedBuffActive ? 1 : 0) +
      (p.surgeRegenBuffActive ? 1 : 0) +
      (p.magnetBuffActive ? 1 : 0);
    const nearbyBoss = getNearbyBoss(this.world);
    const nearbyBossKind =
      nearbyBoss && (nearbyBoss.kind === 'giant_squid' || nearbyBoss.kind === 'mako_boss')
        ? nearbyBoss.kind
        : null;
    const nearbyVessel = getNearbyVessel(this.world);
    const nearbyVesselTier = nearbyVessel ? nearbyVessel.tier : null;

    const key = [
      this.phase,
      score,
      this.bestScore,
      this.world.combo,
      p.vitality,
      p.shieldCharges,
      activeFishBuffCount,
      surgeInt,
      ghostInt,
      this.world.islandsCharted,
      this.world.pearlsCollected,
      this.world.zone.index,
      this.world.activeWeather,
      this.audio.isMuted() ? 1 : 0,
      p.mode,
      currentGyre?.kind ?? 'none',
      voyageProgress,
      maxNorthMeters,
      this.mapOpen ? 1 : 0,
      this.customizerOpen ? 1 : 0,
      this.questLogOpen ? 1 : 0,
      this.trophiesOpen ? 1 : 0,
      this.fishInventoryOpen ? 1 : 0,
      claimableQuests,
      unlockedTrophiesCount,
      discoveredFishCount,
      fishInStockCount,
      this.profile.selectedSkinId,
      stealthTenths,
      freezeTenths,
      thermalTenths,
      nearbyBossKind ?? 'none',
      nearbyVesselTier ?? 'none',
    ].join('|');

    if (!force && key === this.lastSnapshotKey) return;
    this.lastSnapshotKey = key;

    this.onHudUpdate({
      phase: this.phase,
      score,
      bestScore: this.bestScore,
      combo: this.world.combo,
      maxCombo: this.world.maxCombo,
      vitality: p.vitality,
      maxVitality: p.maxVitality,
      shieldCharges: p.shieldCharges,
      activeFishBuffCount,
      surgeEnergy: surgeInt,
      surgeGhostEnergy: ghostInt,
      islandsCharted: this.world.islandsCharted,
      pearlsCollected: this.world.pearlsCollected,
      zoneIndex: this.world.zone.index,
      zoneName: this.world.zone.name,
      activeWeather: this.world.activeWeather,
      muted: this.audio.isMuted(),
      defeatReason: this.world.defeatReason,
      isOrbiting: p.mode === 'orbit',
      currentGyreKind: currentGyre?.kind ?? null,
      voyageProgress,
      maxNorthMeters,
      mapOpen: this.mapOpen,
      customizerOpen: this.customizerOpen,
      questLogOpen: this.questLogOpen,
      trophiesOpen: this.trophiesOpen,
      fishInventoryOpen: this.fishInventoryOpen,
      claimableQuests,
      unlockedTrophiesCount,
      discoveredFishCount,
      fishInStockCount,
      selectedSkinId: this.profile.selectedSkinId,
      stealthRemaining: stealthTenths,
      stealthDuration: p.stealthMaxDuration,
      freezeRemaining: freezeTenths,
      freezeDuration: this.world.currentFreezeMaxDuration,
      thermalRemaining: thermalTenths,
      thermalDuration: p.thermalBoostMaxDuration,
      nearbyBossKind,
      nearbyVesselTier,
    });
  }

  private timerId: number | null = null;

  private scheduleNextFrame(frameDurationMs: number): void {
    if (this.destroyed) return;
    if (this.isSoftware || frameDurationMs > 18) {
      // Software rasterizer detected: pace frames cleanly so browser compositor stays responsive
      this.timerId = window.setTimeout(() => {
        this.timerId = null;
        if (!this.destroyed) {
          this.rafId = requestAnimationFrame(this.loop);
        }
      }, this.isSoftware ? 75 : 12);
    } else {
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  private loop = (timestamp: number): void => {
    if (this.destroyed) return;
    const frameStart = performance.now();
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    if (this.phase === 'title') {
      stepWorld(this.world, this.input, dt, true);
      const targetX = this.width >= 900 ? -155 + Math.sin(this.world.time * 0.25) * 18 : 35;
      const targetY = -130 + Math.cos(this.world.time * 0.2) * 14;
      this.camera.x += (targetX - this.camera.x) * Math.min(1, dt * 3);
      this.camera.y += (targetY - this.camera.y) * Math.min(1, dt * 3);
      this.camera.shakeX = 0;
      this.camera.shakeY = 0;
      this.swimBubbleTimer -= dt;
      if (this.swimBubbleTimer <= 0) {
        const p = this.world.player;
        const tailX = p.x - Math.cos(p.heading) * 20;
        const tailY = p.y - Math.sin(p.heading) * 20;
        this.fx.spawnBubbles(tailX, tailY, 1, 7);
        this.swimBubbleTimer = 0.44;
      }
      this.fx.update(dt);
    } else if (this.phase === 'playing' && !this.isAnyModalOpen()) {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      } else {
        const events = stepWorld(this.world, this.input, dt, false);
        // Consume single-frame edge triggers immediately after simulation tick
        this.input.launchJustPressed = false;
        this.input.surgeJustPressed = false;
        this.processEvents(events);

        if (this.world.gameover && this.world.gameoverDelayTimer <= 0) {
          this.setPhase('gameover');
        }
      }

      // Smooth damped camera tracking player + gentle northward look-ahead
      const p = this.world.player;
      const lookX = p.mode === 'glide' ? p.vx * 0.14 : 0;
      const lookY = p.mode === 'glide' ? p.vy * 0.14 - 45 : -75;
      const targetX = p.x + lookX;
      const targetY = p.y + lookY;
      const camLerp = 1 - Math.exp(-5.4 * dt);
      this.camera.x += (targetX - this.camera.x) * camLerp;
      this.camera.y += (targetY - this.camera.y) * camLerp;

      // Decaying trauma^2 camera shake
      if (this.trauma > 0) {
        this.trauma = Math.max(0, this.trauma - dt * 2.4);
        const shakeMag = this.trauma * this.trauma * 14;
        this.camera.shakeX = (Math.random() * 2 - 1) * shakeMag;
        this.camera.shakeY = (Math.random() * 2 - 1) * shakeMag;
      } else {
        this.camera.shakeX = 0;
        this.camera.shakeY = 0;
      }

      // Continuous orbital gravity pull modulation + deep water pressure ambience
      const currentGyre = getGyreById(this.world, p.gyreId);
      const currentsFrozen = this.world.currentFreezeTimer > 0;
      if (p.mode === 'orbit' && currentGyre && !this.world.gameover) {
        const span = Math.max(1, currentGyre.maxOrbitRadius - currentGyre.minOrbitRadius);
        const tightness = 1 - Math.max(0, Math.min(1, (p.orbitRadius - currentGyre.minOrbitRadius) / span));
        this.audio.updateOrbitGravityPull(true, currentGyre.kind, tightness, currentGyre.angularSpeed, currentsFrozen);
      } else {
        this.audio.updateOrbitGravityPull(false, null, 0, 0, currentsFrozen);
      }

      const depth01 = this.deepShowcase || this.biomesShowcase
        ? 0.85
        : Math.min(
            1,
            Math.max((this.world.zone.index - 1) * 0.45, this.world.maxNorthDistance / 3200)
          );
      const nearbyBoss = getNearbyBoss(this.world);
      const bossKind =
        nearbyBoss && (nearbyBoss.kind === 'giant_squid' || nearbyBoss.kind === 'mako_boss')
          ? nearbyBoss.kind
          : null;
      this.audio.updateAtmosphere(dt, depth01, bossKind, this.world.activeWeather);

      // Subtle live underwater bubbles (and thermal embers during volcanic boost!) stirred behind the shark's tail
      this.swimBubbleTimer -= dt;
      if (this.swimBubbleTimer <= 0 && !this.world.gameover) {
        const tailX = p.x - Math.cos(p.heading) * 20;
        const tailY = p.y - Math.sin(p.heading) * 20;
        const thermal = p.thermalBoostTimer > 0;
        const gliding = p.mode === 'glide';
        this.fx.spawnBubbles(tailX, tailY, thermal ? 3 : gliding ? 2 : 1, thermal ? 14 : gliding ? 10 : 6);
        if (thermal) {
          this.fx.spawnBurst(tailX, tailY, 2, '#ffbe62', 35, 95, 'sparkle', 1.8, 3.6);
        }
        this.swimBubbleTimer = thermal ? 0.08 : gliding ? 0.17 : 0.38;
      }

      // High orbital combo streaks: luminous bioluminescent plankton trail + expanding concentric water ripples
      const comboProf = getComboBiolumProfile(this.world.combo);
      if (comboProf.tier >= 1 && !this.world.gameover) {
        this.comboTrailTimer -= dt;
        if (this.comboTrailTimer <= 0) {
          const tailX = p.x - Math.cos(p.heading) * 22;
          const tailY = p.y - Math.sin(p.heading) * 22;
          this.fx.spawnBiolumTrail(
            tailX,
            tailY,
            p.heading,
            p.mode === 'glide' ? comboProf.particlesPerEmit + 1 : comboProf.particlesPerEmit,
            comboProf.primaryColor,
            comboProf.secondaryColor,
            14 + comboProf.tier * 3
          );
          this.comboTrailTimer = comboProf.trailSpawnInterval;
        }

        this.comboRippleTimer -= dt;
        if (this.comboRippleTimer <= 0) {
          const rippleX = p.x - Math.cos(p.heading) * 10;
          const rippleY = p.y - Math.sin(p.heading) * 10;
          this.fx.spawnWaterRipple(
            rippleX,
            rippleY,
            comboProf.rippleColor,
            13,
            84 + comboProf.tier * 14,
            0.78 + comboProf.tier * 0.1
          );
          this.comboRippleTimer =
            p.mode === 'glide'
              ? comboProf.rippleSpawnInterval * 0.85
              : comboProf.rippleSpawnInterval;
        }
      }

      this.fx.update(dt);
      this.emitHudSnapshot(false);
    }

    if (!this.isAnyModalOpen()) {
      // Guarantee clean transform and blend state on every frame so canvas never drifts or smears
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.ctx.globalAlpha = 1;
      this.ctx.globalCompositeOperation = 'source-over';
      this.ctx.setLineDash([]);
      renderOceanWorld(
        this.ctx,
        this.width,
        this.height,
        this.world,
        this.camera,
        this.fx,
        this.phase === 'title',
        this.profile.selectedSkinId
      );
    }

    this.scheduleNextFrame(
      this.isAnyModalOpen() ? 32 : performance.now() - frameStart
    );
  };

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
    }
    this.resizeObserver?.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onWindowResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.audio.dispose();
  }
}

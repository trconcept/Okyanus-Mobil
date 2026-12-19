import type { FishSpeciesId } from './fish';

export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type GyreKind = 'atoll' | 'lighthouse' | 'whirlpool' | 'buoy' | 'volcanic' | 'glacial';

export type IslandWeather = 'clear' | 'storm' | 'blizzard' | 'ashfall';

export type FishingVesselTier = 'angler_boat' | 'net_skiff' | 'harpoon_boat' | 'factory_trawler';

export type HazardKind = 'jellyfish' | 'swordfish' | 'swell' | 'giant_squid' | 'mako_boss';

export type HazardPhase = 'patrol' | 'telegraph' | 'active' | 'recovery';

export type CollectibleKind =
  | 'pearl'
  | 'fish'
  | 'nautilus'
  | 'oyster_stealth'
  | 'oyster_freeze';

export type SwimmerState = 'swimming' | 'fleeing' | 'safe_on_shore';

export interface ShoreSwimmer {
  id: number;
  gyreId: number;
  angle: number;
  radius: number;
  swimRadius: number;
  shoreRadius: number;
  x: number;
  y: number;
  heading: number;
  state: SwimmerState;
  swimDir: 1 | -1;
  strokePhase: number;
  alertTimer: number;
  suitColor: string;
  hairColor: string;
  hasFloatRing: boolean;
  floatColor: string;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface OceanGyre {
  id: number;
  kind: GyreKind;
  weather: IslandWeather;
  x: number;
  y: number;
  coreRadius: number; // solid island/vortex center collision radius
  minOrbitRadius: number;
  maxOrbitRadius: number;
  captureRadius: number; // outer turquoise current capture ring
  sweetMinRadius: number;
  sweetMaxRadius: number;
  direction: 1 | -1; // 1 = clockwise, -1 = counter-clockwise
  angularSpeed: number; // rad/s base
  inwardPull: number; // px/s inward spiral pull (for whirlpools)
  launchBoost: number; // multiplier on slingshot speed
  visited: boolean;
  visitFlash: number; // 0..1 visual bloom when newly charted
  seed: number; // visual deterministic shape seed
  lighthouseAngle: number;
  // Volcanic island periodic eruption state
  volcanoPhase?: 'dormant' | 'rumble' | 'erupt';
  volcanoTimer?: number;
  volcanoDuration?: number;
}

export interface Collectible {
  id: number;
  kind: CollectibleKind;
  fishSpeciesId?: FishSpeciesId;
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  gyreId: number | null;
  orbitAngle: number;
  orbitRadius: number;
  orbitSpeed: number;
  radius: number;
  collected: boolean;
  bobPhase: number;
}

export interface FishingVessel {
  id: number;
  tier: FishingVesselTier;
  x: number;
  y: number;
  vx: number;
  vy: number;
  heading: number;
  homeX: number;
  homeY: number;
  patrolWidth: number;
  patrolPhase: number;
  hullRadius: number;
  phase: HazardPhase;
  phaseTimer: number;
  phaseDuration: number;
  // Targeted fishing hook / cast net / harpoon coordinates
  aimX: number;
  aimY: number;
  aimAngle: number;
  projX: number;
  projY: number;
  projRadius: number;
  evaded: boolean;
  alive: boolean;
}

export interface OceanHazard {
  id: number;
  kind: HazardKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  activeRadius: number;
  angle: number;
  phase: HazardPhase;
  phaseTimer: number;
  phaseDuration: number;
  // Orbiter (jellyfish) parameters
  gyreId: number | null;
  orbitRadius: number;
  orbitAngle: number;
  orbitSpeed: number;
  // Patrol / charger (swordfish) parameters
  homeX: number;
  homeY: number;
  patrolWidth: number;
  patrolPhase: number;
  lungeDirX: number;
  lungeDirY: number;
  // Swell / KO dissolve & mini-boss tracking
  alive: boolean;
  koTimer: number;
  isBoss?: boolean;
  bossEvaded?: boolean;
  bossEncountered?: boolean;
  tentaclePhase?: number;
}

export interface ThermalVent {
  id: number;
  x: number;
  y: number; // vent chimney mouth position
  plumeWidth: number; // horizontal width of buoyant volcanic column
  plumeHeight: number; // vertical reach upward (-Y)
  boostSpeed: number; // super-speed upward velocity (px/s)
  cooldownTimer: number; // brief re-trigger cooldown after propelling the shark
  pulsePhase: number;
  eruptionBurst: number; // 0..1 dramatic plume flash on boost
  seed: number;
}

export interface PlayerDolphin {
  x: number;
  y: number;
  vx: number;
  vy: number;
  heading: number; // radians
  mode: 'orbit' | 'glide';
  gyreId: number | null;
  lastGyreId: number | null;
  orbitAngle: number;
  orbitRadius: number;
  orbitDirection: 1 | -1;
  reentryLockTimer: number; // prevents immediate recapture of the gyre just launched from
  glideTime: number;
  swimCycle: number; // synced to distance traveled
  leapHeight: number; // 0..1 visual arc height when launching/surging
  leapTimer: number;
  squashX: number;
  squashY: number;
  vitality: number;
  maxVitality: number;
  shieldCharges: number; // crafted glacial shield charges absorbing hits
  speedBuffActive: boolean;
  surgeRegenBuffActive: boolean;
  magnetBuffActive: boolean;
  invulnTimer: number;
  hitFlashTimer: number;
  surgeEnergy: number; // 0..100
  surgeGhostEnergy: number; // delayed trailing drain bar 0..100
  surgeActiveTimer: number;
  stealthTimer: number; // Invisibility oyster power-up remaining seconds
  stealthMaxDuration: number;
  thermalBoostTimer: number; // Volcanic thermal plume upward super-speed seconds
  thermalBoostMaxDuration: number;
  wakePoints: Array<{ x: number; y: number; alpha: number; width: number }>;
}

export interface InputState {
  launchJustPressed: boolean;
  surgeJustPressed: boolean;
  orbitInHeld: boolean; // W / Up
  orbitOutHeld: boolean; // S / Down
  steerLeftHeld: boolean; // A / Left
  steerRightHeld: boolean; // D / Right
  launchBufferTimer: number;
  surgeBufferTimer: number;
}

export type GameEventType =
  | 'launch'
  | 'catch'
  | 'perfect_catch'
  | 'whirlpool_escape'
  | 'pickup'
  | 'fish_catch'
  | 'nautilus_heal'
  | 'powerup_stealth'
  | 'powerup_freeze'
  | 'thermal_boost'
  | 'boss_encounter'
  | 'boss_evade'
  | 'ship_evade'
  | 'shield_block'
  | 'volcano_erupt'
  | 'surge'
  | 'telegraph'
  | 'swimmers_flee'
  | 'damage'
  | 'zone_change'
  | 'gameover';

export interface GameEvent {
  type: GameEventType;
  x: number;
  y: number;
  value?: number;
  label?: string;
  intensity?: number;
  kind?: string;
  fishSpeciesId?: FishSpeciesId;
}

export interface ZoneInfo {
  index: number; // 1, 2, 3
  name: string;
  subtitle: string;
}

export interface ExploredPoint {
  x: number;
  y: number;
  radius: number;
}

export interface RouteNode {
  gyreId: number;
  kind?: GyreKind;
  x: number;
  y: number;
}

export interface MapGyreNode {
  id: number;
  kind: GyreKind;
  x: number;
  y: number;
  visited: boolean;
  revealed: boolean;
}

export interface MapMarkerNode {
  id: number;
  kind: 'vent' | 'vessel' | 'boss';
  subKind?: string;
  x: number;
  y: number;
}

export interface ExpeditionMapData {
  playerX: number;
  playerY: number;
  playerHeading: number;
  playerMode: 'orbit' | 'glide';
  gyres: MapGyreNode[];
  markers: MapMarkerNode[];
  route: RouteNode[];
  explored: ExploredPoint[];
  islandsCharted: number;
  maxNorthMeters: number;
  zoneIndex: number;
  zoneName: string;
  discoveryPercent: number;
}

export interface WorldState {
  seed: number;
  rngState: number;
  time: number;
  player: PlayerDolphin;
  gyres: OceanGyre[];
  collectibles: Collectible[];
  hazards: OceanHazard[];
  vessels: FishingVessel[];
  swimmers: ShoreSwimmer[];
  vents: ThermalVent[];
  visitedRoute: RouteNode[];
  exploredPoints: ExploredPoint[];
  nextEntityId: number;
  highestGeneratedY: number;
  score: number;
  combo: number;
  maxCombo: number;
  comboTimer: number;
  pearlStreak: number;
  pearlStreakTimer: number;
  islandsCharted: number;
  orbitsMade: number;
  vortexEscapes: number;
  volcanicIslandsCharted: number;
  glacialIslandsCharted: number;
  pearlsCollected: number;
  thermalVentsEntered: number;
  zone: ZoneInfo;
  activeWeather: IslandWeather;
  maxNorthDistance: number;
  activeSharkTokens: number;
  currentFreezeTimer: number; // Current-freeze oyster power-up remaining seconds
  currentFreezeMaxDuration: number;
  nextBossSpawnY: number;
  bossSpawnCount: number;
  gameover: boolean;
  gameoverDelayTimer: number;
  defeatReason: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  score: number;
  bestScore: number;
  combo: number;
  maxCombo: number;
  vitality: number;
  maxVitality: number;
  shieldCharges: number;
  activeFishBuffCount: number;
  surgeEnergy: number;
  surgeGhostEnergy: number;
  islandsCharted: number;
  pearlsCollected: number;
  zoneIndex: number;
  zoneName: string;
  activeWeather: IslandWeather;
  voyageProgress: number; // 0..100 for right-side progress bar
  maxNorthMeters: number;
  mapOpen: boolean;
  muted: boolean;
  defeatReason: string;
  isOrbiting: boolean;
  currentGyreKind: GyreKind | null;
  stealthRemaining: number; // 0..1 ratio or tenths of seconds
  stealthDuration: number;
  freezeRemaining: number;
  freezeDuration: number;
  thermalRemaining: number;
  thermalDuration: number;
  nearbyBossKind: 'giant_squid' | 'mako_boss' | null;
  nearbyVesselTier: FishingVesselTier | null;
  customizerOpen: boolean;
  questLogOpen: boolean;
  trophiesOpen: boolean;
  fishInventoryOpen: boolean;
  claimableQuests: number;
  unlockedTrophiesCount: number;
  discoveredFishCount: number;
  fishInStockCount: number;
  selectedSkinId: string;
}

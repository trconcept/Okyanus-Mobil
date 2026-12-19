import { getFishSpecies, pickFishSpeciesForContext } from './fish';
import type {
  Collectible,
  ExpeditionMapData,
  FishingVessel,
  FishingVesselTier,
  GameEvent,
  GyreKind,
  InputState,
  IslandWeather,
  OceanGyre,
  OceanHazard,
  PlayerDolphin,
  ShoreSwimmer,
  ThermalVent,
  WorldState,
  ZoneInfo,
} from './types';

const SWIMMER_SUIT_COLORS = ['#e85d4a', '#2994b2', '#f2b84b', '#e06396', '#46a874'];
const SWIMMER_HAIR_COLORS = ['#2b1e16', '#5a3a22', '#c89c52', '#1d1c20'];
const FLOAT_RING_COLORS = ['#ff7c66', '#ffd257', '#66d6e6', '#ff8fb8'];

export const WORLD_CORRIDOR_HALF_WIDTH = 440;
export const MAX_VITALITY = 3;
export const BASE_LAUNCH_SPEED = 470;
export const SURGE_COST = 35;
export const SURGE_SPEED_BOOST = 260;
export const SURGE_DURATION = 0.34;
export const COMBO_DECAY_DURATION = 6.5;
export const STEALTH_OYSTER_DURATION = 6.5;
export const FREEZE_OYSTER_DURATION = 6.0;
export const FROZEN_CURRENT_SCALE = 0.14;
export const FROZEN_HAZARD_SCALE = 0.16;
export const FIRST_BOSS_NORTH_Y = -1120;
export const BOSS_SPAWN_INTERVAL_Y = 1180;
export const THERMAL_BOOST_DURATION = 1.15;
export const THERMAL_PLUME_SPEED = 920;

export const ZONES: ZoneInfo[] = [
  { index: 1, name: 'Mercan Resifi', subtitle: 'Güneşli Sığlıklar' },
  { index: 2, name: 'Akıntı Kuşağı', subtitle: 'Açık Okyanus Girdapları' },
  { index: 3, name: 'Alacakaranlık Koyu', subtitle: 'Derin Pelajik Deniz' },
];

export function nextRandom(world: WorldState): number {
  // Deterministic Mulberry32 PRNG step
  let t = (world.rngState += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randRange(world: WorldState, min: number, max: number): number {
  return min + nextRandom(world) * (max - min);
}

export function getZoneForIslands(islandsCharted: number): ZoneInfo {
  if (islandsCharted >= 11) return ZONES[2];
  if (islandsCharted >= 5) return ZONES[1];
  return ZONES[0];
}

export function getDifficultyKnobs(islandsCharted: number): {
  currentSpeedScale: number;
  hazardChance: number;
  whirlpoolRatio: number;
  sharkSpeedScale: number;
} {
  const progress = Math.min(1, islandsCharted / 18);
  return {
    currentSpeedScale: 1 + progress * 0.36,
    hazardChance: Math.min(0.88, 0.24 + progress * 0.62),
    whirlpoolRatio: Math.min(0.35, 0.1 + progress * 0.24),
    sharkSpeedScale: 1 + progress * 0.34,
  };
}

export function computeTangentAngle(orbitAngle: number, direction: 1 | -1): number {
  return orbitAngle + direction * (Math.PI / 2);
}

export function computeOrbitPosition(
  gyre: Pick<OceanGyre, 'x' | 'y'>,
  orbitAngle: number,
  orbitRadius: number
): { x: number; y: number } {
  return {
    x: gyre.x + Math.cos(orbitAngle) * orbitRadius,
    y: gyre.y + Math.sin(orbitAngle) * orbitRadius,
  };
}

export function computeLaunchVelocity(
  gyre: OceanGyre,
  orbitAngle: number,
  orbitRadius: number,
  direction: 1 | -1
): { vx: number; vy: number; heading: number; speed: number } {
  const heading = computeTangentAngle(orbitAngle, direction);
  // Tighter inner orbits whip the dolphin out slightly faster (conservation of angular momentum feel)
  const tightnessRatio =
    1 -
    Math.max(
      0,
      Math.min(
        1,
        (orbitRadius - gyre.minOrbitRadius) /
          Math.max(1, gyre.maxOrbitRadius - gyre.minOrbitRadius)
      )
    );
  const speed = BASE_LAUNCH_SPEED * gyre.launchBoost * (0.94 + tightnessRatio * 0.24);
  return {
    vx: Math.cos(heading) * speed,
    vy: Math.sin(heading) * speed,
    heading,
    speed,
  };
}

export function getFishingVesselTierForProgress(
  islandsCharted: number,
  worldY: number
): FishingVesselTier {
  if (islandsCharted >= 11 || worldY <= -3000) return 'factory_trawler';
  if (islandsCharted >= 7 || worldY <= -1950) return 'harpoon_boat';
  if (islandsCharted >= 3 || worldY <= -950) return 'net_skiff';
  return 'angler_boat';
}

export function spawnFishingVessel(
  world: WorldState,
  tier: FishingVesselTier,
  x: number,
  y: number
): FishingVessel {
  const hullRadius =
    tier === 'factory_trawler'
      ? 36
      : tier === 'harpoon_boat'
        ? 24
        : tier === 'net_skiff'
          ? 21
          : 19;
  const vessel: FishingVessel = {
    id: world.nextEntityId++,
    tier,
    x,
    y,
    vx: 0,
    vy: 0,
    heading: 0,
    homeX: x,
    homeY: y,
    patrolWidth: tier === 'factory_trawler' ? 210 : randRange(world, 115, 175),
    patrolPhase: nextRandom(world) * Math.PI * 2,
    hullRadius,
    phase: 'patrol',
    phaseTimer: randRange(world, 0.8, 1.8),
    phaseDuration: 1.5,
    aimX: x,
    aimY: y + 90,
    aimAngle: Math.PI * 0.5,
    projX: x,
    projY: y,
    projRadius:
      tier === 'factory_trawler'
        ? 54
        : tier === 'net_skiff'
          ? 46
          : tier === 'harpoon_boat'
            ? 16
            : 22,
    evaded: false,
    alive: true,
  };
  world.vessels.push(vessel);
  return vessel;
}

export function createGyre(
  world: WorldState,
  kind: GyreKind,
  x: number,
  y: number,
  direction?: 1 | -1,
  weatherOverride?: IslandWeather
): OceanGyre {
  const knobs = getDifficultyKnobs(world.islandsCharted);
  const dir: 1 | -1 = direction ?? (nextRandom(world) < 0.5 ? 1 : -1);

  let coreRadius = 46;
  let minOrbitRadius = 82;
  let maxOrbitRadius = 152;
  let captureRadius = 166;
  let angularSpeed = 1.62 * knobs.currentSpeedScale;
  let inwardPull = 0;
  let launchBoost = 1.0;
  let weather: IslandWeather = weatherOverride ?? 'clear';

  if (kind === 'atoll') {
    coreRadius = 50;
    minOrbitRadius = 86;
    maxOrbitRadius = 156;
    captureRadius = 170;
    angularSpeed = 1.58 * knobs.currentSpeedScale;
    launchBoost = 1.02;
    if (!weatherOverride && y < -900 && nextRandom(world) < 0.34) {
      weather = 'storm';
    }
  } else if (kind === 'lighthouse') {
    coreRadius = 44;
    minOrbitRadius = 78;
    maxOrbitRadius = 144;
    captureRadius = 158;
    angularSpeed = 2.08 * knobs.currentSpeedScale;
    launchBoost = 1.18;
    if (!weatherOverride && y < -750 && nextRandom(world) < 0.45) {
      weather = 'storm';
    }
  } else if (kind === 'whirlpool') {
    coreRadius = 34;
    minOrbitRadius = 54;
    maxOrbitRadius = 160;
    captureRadius = 178;
    angularSpeed = 2.28 * knobs.currentSpeedScale;
    inwardPull = 26 + knobs.currentSpeedScale * 5;
    launchBoost = 1.28;
    if (!weatherOverride && y < -650 && nextRandom(world) < 0.52) {
      weather = 'storm';
    }
  } else if (kind === 'buoy') {
    coreRadius = 26;
    minOrbitRadius = 68;
    maxOrbitRadius = 168;
    captureRadius = 186;
    angularSpeed = 1.48 * knobs.currentSpeedScale;
    launchBoost = 1.06;
  } else if (kind === 'volcanic') {
    coreRadius = 49;
    minOrbitRadius = 84;
    maxOrbitRadius = 158;
    captureRadius = 174;
    angularSpeed = 1.94 * knobs.currentSpeedScale;
    launchBoost = 1.24;
    weather = weatherOverride ?? 'ashfall';
  } else if (kind === 'glacial') {
    coreRadius = 52;
    minOrbitRadius = 88;
    maxOrbitRadius = 162;
    captureRadius = 176;
    angularSpeed = 2.12 * knobs.currentSpeedScale;
    launchBoost = 1.18;
    weather = weatherOverride ?? 'blizzard';
  }

  const sweetMid = (minOrbitRadius + maxOrbitRadius) * 0.52;
  return {
    id: world.nextEntityId++,
    kind,
    weather,
    x,
    y,
    coreRadius,
    minOrbitRadius,
    maxOrbitRadius,
    captureRadius,
    sweetMinRadius: sweetMid - 20,
    sweetMaxRadius: sweetMid + 20,
    direction: dir,
    angularSpeed,
    inwardPull,
    launchBoost,
    visited: false,
    visitFlash: 0,
    seed: nextRandom(world) * 1000,
    lighthouseAngle: nextRandom(world) * Math.PI * 2,
    volcanoPhase: kind === 'volcanic' ? 'dormant' : undefined,
    volcanoTimer: kind === 'volcanic' ? randRange(world, 2.0, 3.6) : undefined,
    volcanoDuration: kind === 'volcanic' ? 3.2 : undefined,
  };
}

function spawnShoreSwimmersForGyre(world: WorldState, gyre: OceanGyre): void {
  if (gyre.kind !== 'atoll') return;
  const count = 3 + (nextRandom(world) < 0.45 ? 1 : 0);
  const baseAngle = nextRandom(world) * Math.PI * 2;
  for (let i = 0; i < count; i++) {
    const angle = baseAngle + (i / count) * Math.PI * 2 + randRange(world, -0.25, 0.25);
    const swimRadius = gyre.coreRadius + randRange(world, 15, 29);
    const shoreRadius = gyre.coreRadius * randRange(world, 0.62, 0.78);
    const swimDir: 1 | -1 = nextRandom(world) < 0.5 ? 1 : -1;
    const suitColor = SWIMMER_SUIT_COLORS[Math.floor(nextRandom(world) * SWIMMER_SUIT_COLORS.length)];
    const hairColor = SWIMMER_HAIR_COLORS[Math.floor(nextRandom(world) * SWIMMER_HAIR_COLORS.length)];
    const hasFloatRing = nextRandom(world) < 0.38;
    const floatColor = FLOAT_RING_COLORS[Math.floor(nextRandom(world) * FLOAT_RING_COLORS.length)];
    const x = gyre.x + Math.cos(angle) * swimRadius;
    const y = gyre.y + Math.sin(angle) * swimRadius;

    const swimmer: ShoreSwimmer = {
      id: world.nextEntityId++,
      gyreId: gyre.id,
      angle,
      radius: swimRadius,
      swimRadius,
      shoreRadius,
      x,
      y,
      heading: angle + swimDir * (Math.PI / 2),
      state: 'swimming',
      swimDir,
      strokePhase: nextRandom(world) * Math.PI * 2,
      alertTimer: 0,
      suitColor,
      hairColor,
      hasFloatRing,
      floatColor,
    };
    world.swimmers.push(swimmer);
  }
}

function populateGyreCollectiblesAndHazards(
  world: WorldState,
  gyre: OceanGyre,
  prevGyre: OceanGyre | null,
  isOpeningSafe: boolean
): void {
  const knobs = getDifficultyKnobs(world.islandsCharted);

  // Add shore swimmers leisurely swimming along every Coral Atoll shoreline!
  spawnShoreSwimmersForGyre(world, gyre);

  // Orbiting pearls around the gyre
  const pearlCount = gyre.kind === 'whirlpool' ? 5 : 4;
  const startAngle = nextRandom(world) * Math.PI * 2;
  const ringRadius = (gyre.minOrbitRadius + gyre.maxOrbitRadius) * 0.54;
  for (let i = 0; i < pearlCount; i++) {
    const a = startAngle + (i / pearlCount) * Math.PI * 1.45;
    const px = gyre.x + Math.cos(a) * ringRadius;
    const py = gyre.y + Math.sin(a) * ringRadius;
    world.collectibles.push({
      id: world.nextEntityId++,
      kind: 'pearl',
      x: px,
      y: py,
      baseX: px,
      baseY: py,
      gyreId: gyre.id,
      orbitAngle: a,
      orbitRadius: ringRadius,
      orbitSpeed: gyre.direction * 0.25,
      radius: 12,
      collected: false,
      bobPhase: nextRandom(world) * Math.PI * 2,
    });
  }

  // Regional fish shoal bridging the channel from previous gyre to this gyre (distinct ocean species!)
  const zoneForY = gyre.y <= -2400 ? 3 : gyre.y <= -1000 ? 2 : 1;
  if (prevGyre) {
    const dx = gyre.x - prevGyre.x;
    const dy = gyre.y - prevGyre.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 280) {
      const fishCount = 3;
      const shoalSpecies = pickFishSpeciesForContext(zoneForY, gyre.kind, nextRandom(world));
      for (let i = 1; i <= fishCount; i++) {
        const t = 0.28 + (i / (fishCount + 1)) * 0.44;
        const fx = prevGyre.x + dx * t + (nextRandom(world) - 0.5) * 26;
        const fy = prevGyre.y + dy * t + (nextRandom(world) - 0.5) * 20;
        const speciesId =
          i === 2 && nextRandom(world) < 0.35
            ? pickFishSpeciesForContext(zoneForY, gyre.kind, nextRandom(world))
            : shoalSpecies;
        world.collectibles.push({
          id: world.nextEntityId++,
          kind: 'fish',
          fishSpeciesId: speciesId,
          x: fx,
          y: fy,
          baseX: fx,
          baseY: fy,
          gyreId: null,
          orbitAngle: 0,
          orbitRadius: 0,
          orbitSpeed: 0,
          radius: 13,
          collected: false,
          bobPhase: nextRandom(world) * Math.PI * 2,
        });
      }
    }
  }

  // Biome-signature fish orbiting volcanic, glacial, or coral rings for discovery!
  if (gyre.kind === 'volcanic' || gyre.kind === 'glacial' || (!isOpeningSafe && nextRandom(world) < 0.48)) {
    const fa = nextRandom(world) * Math.PI * 2;
    const fr = (gyre.minOrbitRadius + gyre.maxOrbitRadius) * 0.48;
    const fx = gyre.x + Math.cos(fa) * fr;
    const fy = gyre.y + Math.sin(fa) * fr;
    const biomeSpecies = pickFishSpeciesForContext(zoneForY, gyre.kind, nextRandom(world) * 0.72);
    world.collectibles.push({
      id: world.nextEntityId++,
      kind: 'fish',
      fishSpeciesId: biomeSpecies,
      x: fx,
      y: fy,
      baseX: fx,
      baseY: fy,
      gyreId: gyre.id,
      orbitAngle: fa,
      orbitRadius: fr,
      orbitSpeed: gyre.direction * 0.34,
      radius: 13,
      collected: false,
      bobPhase: nextRandom(world) * Math.PI * 2,
    });
  }

  // Rare Golden Nautilus near whirlpools or outer reefs
  if (!isOpeningSafe && (gyre.kind === 'whirlpool' || nextRandom(world) < 0.24)) {
    const na = nextRandom(world) * Math.PI * 2;
    const nr = gyre.maxOrbitRadius - 12;
    const nx = gyre.x + Math.cos(na) * nr;
    const ny = gyre.y + Math.sin(na) * nr;
    world.collectibles.push({
      id: world.nextEntityId++,
      kind: 'nautilus',
      x: nx,
      y: ny,
      baseX: nx,
      baseY: ny,
      gyreId: gyre.id,
      orbitAngle: na,
      orbitRadius: nr,
      orbitSpeed: -gyre.direction * 0.18,
      radius: 15,
      collected: false,
      bobPhase: nextRandom(world) * Math.PI * 2,
    });
  }

  // Special Oyster Power-Ups (Invisibility / Current Freeze)
  if (!isOpeningSafe && nextRandom(world) < 0.36) {
    const oysterKind = nextRandom(world) < 0.5 ? 'oyster_stealth' : 'oyster_freeze';
    spawnSpecialOysterForGyre(world, gyre, oysterKind);
  }

  if (isOpeningSafe) return;

  // Hazard 1: Compass Jellyfish orbiting opposite direction on outer/mid lane
  if (nextRandom(world) < knobs.hazardChance * 0.72) {
    const ja = nextRandom(world) * Math.PI * 2;
    const jr =
      gyre.kind === 'whirlpool'
        ? gyre.maxOrbitRadius - 14
        : gyre.minOrbitRadius + (gyre.maxOrbitRadius - gyre.minOrbitRadius) * 0.65;
    world.hazards.push({
      id: world.nextEntityId++,
      kind: 'jellyfish',
      x: gyre.x + Math.cos(ja) * jr,
      y: gyre.y + Math.sin(ja) * jr,
      vx: 0,
      vy: 0,
      radius: 18,
      activeRadius: 34,
      angle: ja,
      phase: 'patrol',
      phaseTimer: randRange(world, 1.0, 2.4),
      phaseDuration: 2.2,
      gyreId: gyre.id,
      orbitRadius: jr,
      orbitAngle: ja,
      orbitSpeed: -gyre.direction * (0.72 + knobs.currentSpeedScale * 0.22),
      homeX: gyre.x,
      homeY: gyre.y,
      patrolWidth: 0,
      patrolPhase: 0,
      lungeDirX: 0,
      lungeDirY: 0,
      alive: true,
      koTimer: 0,
    });
  }

  // Hazard 2 & 3 in open channel between previous gyre and this gyre
  if (prevGyre) {
    const midX = (prevGyre.x + gyre.x) * 0.5;
    const midY = (prevGyre.y + gyre.y) * 0.5;
    const channelRoll = nextRandom(world);

    if (channelRoll < knobs.hazardChance * 0.52) {
      // Pelagic Swordfish patrolling laterally between islands
      const offsetSide = nextRandom(world) < 0.5 ? -1 : 1;
      const sx = Math.max(
        -WORLD_CORRIDOR_HALF_WIDTH + 60,
        Math.min(WORLD_CORRIDOR_HALF_WIDTH - 60, midX + offsetSide * randRange(world, 65, 130))
      );
      world.hazards.push({
        id: world.nextEntityId++,
        kind: 'swordfish',
        x: sx,
        y: midY,
        vx: 0,
        vy: 0,
        radius: 20,
        activeRadius: 23,
        angle: 0,
        phase: 'patrol',
        phaseTimer: 0,
        phaseDuration: 0,
        gyreId: null,
        orbitRadius: 0,
        orbitAngle: 0,
        orbitSpeed: 0,
        homeX: sx,
        homeY: midY,
        patrolWidth: randRange(world, 90, 155),
        patrolPhase: nextRandom(world) * Math.PI * 2,
        lungeDirX: 1,
        lungeDirY: 0,
        alive: true,
        koTimer: 0,
      });
    } else if (channelRoll < knobs.hazardChance * 0.85) {
      // Rogue Swell / Waterspout area-denial eruption
      const swX = midX + randRange(world, -95, 95);
      const swY = midY + randRange(world, -40, 40);
      world.hazards.push({
        id: world.nextEntityId++,
        kind: 'swell',
        x: swX,
        y: swY,
        vx: 0,
        vy: 0,
        radius: 16,
        activeRadius: 56,
        angle: 0,
        phase: 'patrol',
        phaseTimer: randRange(world, 1.2, 2.8),
        phaseDuration: 2.6,
        gyreId: null,
        orbitRadius: 0,
        orbitAngle: 0,
        orbitSpeed: 0,
        homeX: swX,
        homeY: swY,
        patrolWidth: 0,
        patrolPhase: 0,
        lungeDirX: 0,
        lungeDirY: 0,
        alive: true,
        koTimer: 0,
      });
    }
  }
}

export function generateArchipelagoAhead(world: WorldState, targetNorthY: number): void {
  const knobs = getDifficultyKnobs(world.islandsCharted);

  while (world.highestGeneratedY > targetNorthY) {
    const stepY = randRange(world, 330, 415);
    const nextY = world.highestGeneratedY - stepY;
    const prevGyre = world.gyres[world.gyres.length - 1] ?? null;

    // Alternate left/right gently so trajectories feel rhythmic and natural
    let nextX = randRange(world, -WORLD_CORRIDOR_HALF_WIDTH + 90, WORLD_CORRIDOR_HALF_WIDTH - 90);
    if (prevGyre) {
      const biasSide = prevGyre.x > 60 ? -1 : prevGyre.x < -60 ? 1 : nextRandom(world) < 0.5 ? -1 : 1;
      nextX = Math.max(
        -WORLD_CORRIDOR_HALF_WIDTH + 85,
        Math.min(
          WORLD_CORRIDOR_HALF_WIDTH - 85,
          prevGyre.x * 0.25 + biasSide * randRange(world, 140, 290)
        )
      );
    }

    // Choose evolving Earth ocean formation as player voyages further north!
    const roll = nextRandom(world);
    let kind: GyreKind = 'atoll';
    if (world.gyres.length <= 2) {
      kind = world.gyres.length === 1 ? 'atoll' : 'buoy';
    } else if (nextY <= -850 && roll < 0.2) {
      kind = 'volcanic';
    } else if (nextY <= -1150 && roll < 0.38) {
      kind = 'glacial';
    } else if (roll < 0.38 + knobs.whirlpoolRatio * 0.72) {
      kind = 'whirlpool';
    } else if (roll < 0.74) {
      kind = 'lighthouse';
    } else if (roll < 0.86) {
      kind = 'buoy';
    } else {
      kind = 'atoll';
    }

    const gyre = createGyre(world, kind, nextX, nextY);
    world.gyres.push(gyre);
    populateGyreCollectiblesAndHazards(world, gyre, prevGyre, world.gyres.length <= 2);

    // Spawn escalating 4-tier Fishing Vessels patrolling channels (Angler -> Net Skiff -> Harpoon Boat -> Giant Trawler)
    if (nextY <= -420) {
      const vesselChance = nextY <= -1800 ? 0.62 : 0.46;
      if (nextRandom(world) < vesselChance) {
        const tier = getFishingVesselTierForProgress(world.islandsCharted, nextY);
        const vx = nextX > 0 ? randRange(world, -310, -105) : randRange(world, 105, 310);
        const vy = nextY + randRange(world, 115, 215);
        spawnFishingVessel(world, tier, vx, vy);
      }
    }

    // Spawn deep-water Mini-Boss predators (Giant Squid & Mako Hunter Shark) as player ventures deeper north
    if (nextY <= world.nextBossSpawnY) {
      const bossKind = world.bossSpawnCount % 2 === 0 ? 'giant_squid' : 'mako_boss';
      const bossX = nextX > 0 ? randRange(world, -270, -110) : randRange(world, 110, 270);
      const bossY = nextY + 135;
      spawnDeepWaterMiniBoss(world, bossKind, bossX, bossY);

      // Pair every mini-boss territory with a tactical Special Oyster nearby for counterplay
      const counterOyster = bossKind === 'giant_squid' ? 'oyster_stealth' : 'oyster_freeze';
      if (prevGyre) {
        spawnSpecialOysterForGyre(world, prevGyre, counterOyster);
      }

      world.bossSpawnCount += 1;
      world.nextBossSpawnY -= BOSS_SPAWN_INTERVAL_Y;
    }

    // Occasionally spawn a companion side-island on the opposite side for route choice!
    if (world.gyres.length > 2 && nextRandom(world) < 0.42) {
      const altX = nextX > 0 ? randRange(world, -360, -140) : randRange(world, 140, 360);
      const altY = nextY + randRange(world, -55, 55);
      if (Math.hypot(altX - nextX, altY - nextY) > 360) {
        const altRoll = nextRandom(world);
        const altKind: GyreKind =
          nextY <= -1100 && altRoll < 0.28
            ? 'glacial'
            : nextY <= -850 && altRoll < 0.52
              ? 'volcanic'
              : altRoll < 0.74
                ? 'buoy'
                : 'atoll';
        const altGyre = createGyre(world, altKind, altX, altY, (gyre.direction * -1) as 1 | -1);
        world.gyres.push(altGyre);
        populateGyreCollectiblesAndHazards(world, altGyre, prevGyre, false);
      }
    }

    // Spawn deep-sea Hydrothermal Vents & Volcanic Thermal Plumes in open corridors
    if (nextY <= -480) {
      const ventChance = nextY <= -1200 ? 0.68 : 0.44;
      if (nextRandom(world) < ventChance) {
        const ventX =
          nextX > 0 ? randRange(world, -320, -90) : randRange(world, 90, 320);
        const ventY = nextY + randRange(world, 95, 225);
        // Ensure vent chimney sits cleanly in open seabed clear of all island cores
        let clear = true;
        for (let gIdx = 0; gIdx < world.gyres.length; gIdx++) {
          const g = world.gyres[gIdx];
          if (Math.hypot(g.x - ventX, g.y - ventY) < g.coreRadius + 82) {
            clear = false;
            break;
          }
        }
        if (clear) {
          spawnThermalVent(
            world,
            ventX,
            ventY,
            randRange(world, 245, 315),
            randRange(world, 58, 72)
          );
        }
      }
    }

    world.highestGeneratedY = nextY;
  }
}

export function spawnThermalVent(
  world: WorldState,
  x: number,
  y: number,
  plumeHeight = 275,
  plumeWidth = 64
): ThermalVent {
  const vent: ThermalVent = {
    id: world.nextEntityId++,
    x,
    y,
    plumeWidth,
    plumeHeight,
    boostSpeed: THERMAL_PLUME_SPEED + randRange(world, -30, 55),
    cooldownTimer: 0,
    pulsePhase: nextRandom(world) * Math.PI * 2,
    eruptionBurst: 0,
    seed: nextRandom(world) * 1000,
  };
  world.vents.push(vent);
  return vent;
}

export function spawnSpecialOysterForGyre(
  world: WorldState,
  gyre: OceanGyre,
  kind: 'oyster_stealth' | 'oyster_freeze',
  angleOverride?: number
): Collectible {
  const oa = angleOverride ?? nextRandom(world) * Math.PI * 2;
  const or = gyre.maxOrbitRadius - 10;
  const ox = gyre.x + Math.cos(oa) * or;
  const oy = gyre.y + Math.sin(oa) * or;
  const item: Collectible = {
    id: world.nextEntityId++,
    kind,
    x: ox,
    y: oy,
    baseX: ox,
    baseY: oy,
    gyreId: gyre.id,
    orbitAngle: oa,
    orbitRadius: or,
    orbitSpeed: -gyre.direction * 0.22,
    radius: 17,
    collected: false,
    bobPhase: nextRandom(world) * Math.PI * 2,
  };
  world.collectibles.push(item);
  return item;
}

export function spawnDeepWaterMiniBoss(
  world: WorldState,
  kind: 'giant_squid' | 'mako_boss',
  x: number,
  y: number
): OceanHazard {
  const boss: OceanHazard = {
    id: world.nextEntityId++,
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: kind === 'giant_squid' ? 30 : 32,
    activeRadius: kind === 'giant_squid' ? 42 : 38,
    angle: Math.PI * 0.5,
    phase: 'patrol',
    phaseTimer: 0,
    phaseDuration: 0,
    gyreId: null,
    orbitRadius: 0,
    orbitAngle: 0,
    orbitSpeed: 0,
    homeX: x,
    homeY: y,
    patrolWidth: 160,
    patrolPhase: nextRandom(world) * Math.PI * 2,
    lungeDirX: 0,
    lungeDirY: 1,
    alive: true,
    koTimer: 0,
    isBoss: true,
    bossEvaded: false,
    tentaclePhase: nextRandom(world) * Math.PI * 2,
  };
  world.hazards.push(boss);
  return boss;
}

export function createInitialWorld(seed = 202604): WorldState {
  const world: WorldState = {
    seed,
    rngState: seed >>> 0,
    time: 0,
    player: {
      x: 0,
      y: -122,
      vx: 0,
      vy: 0,
      heading: 0,
      mode: 'orbit',
      gyreId: null,
      lastGyreId: null,
      orbitAngle: -Math.PI * 0.55,
      orbitRadius: 122,
      orbitDirection: 1,
      reentryLockTimer: 0,
      glideTime: 0,
      swimCycle: 0,
      leapHeight: 0,
      leapTimer: 0,
      squashX: 1,
      squashY: 1,
      vitality: MAX_VITALITY,
      maxVitality: MAX_VITALITY,
      shieldCharges: 0,
      speedBuffActive: false,
      surgeRegenBuffActive: false,
      magnetBuffActive: false,
      invulnTimer: 0,
      hitFlashTimer: 0,
      surgeEnergy: 100,
      surgeGhostEnergy: 100,
      surgeActiveTimer: 0,
      stealthTimer: 0,
      stealthMaxDuration: STEALTH_OYSTER_DURATION,
      thermalBoostTimer: 0,
      thermalBoostMaxDuration: THERMAL_BOOST_DURATION,
      wakePoints: [],
    },
    gyres: [],
    collectibles: [],
    hazards: [],
    vessels: [],
    swimmers: [],
    vents: [],
    visitedRoute: [],
    exploredPoints: [],
    nextEntityId: 1,
    highestGeneratedY: 0,
    score: 0,
    combo: 1,
    maxCombo: 1,
    comboTimer: 0,
    pearlStreak: 0,
    pearlStreakTimer: 0,
    islandsCharted: 0,
    orbitsMade: 0,
    vortexEscapes: 0,
    volcanicIslandsCharted: 0,
    glacialIslandsCharted: 0,
    pearlsCollected: 0,
    thermalVentsEntered: 0,
    zone: ZONES[0],
    activeWeather: 'clear',
    maxNorthDistance: 0,
    activeSharkTokens: 0,
    currentFreezeTimer: 0,
    currentFreezeMaxDuration: FREEZE_OYSTER_DURATION,
    nextBossSpawnY: FIRST_BOSS_NORTH_Y,
    bossSpawnCount: 0,
    gameover: false,
    gameoverDelayTimer: 0,
    defeatReason: '',
  };

  // Starting safe Coral Atoll at (0, 0)
  const startGyre = createGyre(world, 'atoll', 0, 0, 1, 'clear');
  startGyre.visited = true;
  world.gyres.push(startGyre);
  world.visitedRoute.push({ gyreId: startGyre.id, kind: startGyre.kind, x: startGyre.x, y: startGyre.y });
  world.exploredPoints.push({ x: startGyre.x, y: startGyre.y, radius: 360 });
  populateGyreCollectiblesAndHazards(world, startGyre, null, true);

  // Place player safely orbiting startGyre
  world.player.gyreId = startGyre.id;
  world.player.orbitDirection = startGyre.direction;
  world.player.orbitRadius = 122;
  world.player.orbitAngle = -Math.PI * 0.6;
  const pos = computeOrbitPosition(startGyre, world.player.orbitAngle, world.player.orbitRadius);
  world.player.x = pos.x;
  world.player.y = pos.y;
  world.player.heading = computeTangentAngle(world.player.orbitAngle, startGyre.direction);

  // Place an inviting second Coral Atoll clearly visible ahead-right with a gleaming Special Oyster!
  const secondGyre = createGyre(world, 'atoll', 195, -345, -1, 'clear');
  world.gyres.push(secondGyre);
  populateGyreCollectiblesAndHazards(world, secondGyre, startGyre, true);
  spawnSpecialOysterForGyre(world, secondGyre, 'oyster_stealth', Math.PI * 0.78);
  world.highestGeneratedY = -345;

  // Generate further archipelago northward
  generateArchipelagoAhead(world, -2600);

  return world;
}

export function createDeepShowcaseWorld(seed = 202699): WorldState {
  const world = createInitialWorld(seed);
  world.islandsCharted = 12;
  world.zone = ZONES[2];
  const startGyre = world.gyres[0];
  // Add both Special Oysters cleanly visible around the current island + both deep-water mini-bosses stalking nearby
  spawnSpecialOysterForGyre(world, startGyre, 'oyster_stealth', -Math.PI * 0.12);
  spawnSpecialOysterForGyre(world, startGyre, 'oyster_freeze', Math.PI * 0.92);
  const squid = spawnDeepWaterMiniBoss(world, 'giant_squid', -235, -185);
  squid.angle = Math.atan2(world.player.y - squid.y, world.player.x - squid.x);
  const mako = spawnDeepWaterMiniBoss(world, 'mako_boss', 265, -165);
  mako.angle = Math.atan2(world.player.y - mako.y, world.player.x - mako.x);
  // Showcase deep-sea hydrothermal vents with glowing volcanic thermal plumes right in frame!
  spawnThermalVent(world, -230, 145, 290, 68);
  spawnThermalVent(world, 255, 110, 280, 64);
  return world;
}

export function createBiomesShowcaseWorld(seed = 202677): WorldState {
  const world = createInitialWorld(seed);
  world.islandsCharted = 9;
  world.zone = ZONES[1];
  world.activeWeather = 'blizzard';
  world.player.shieldCharges = 1;
  // Clear auto-generated nearby gyres so our showcase composition is crisp and readable
  world.gyres = [world.gyres[0]];
  world.vessels = [];

  const volcanic = createGyre(world, 'volcanic', -255, -265, 1, 'ashfall');
  volcanic.volcanoPhase = 'rumble';
  volcanic.volcanoTimer = 0.65;
  volcanic.volcanoDuration = 1.1;
  world.gyres.push(volcanic);

  const glacial = createGyre(world, 'glacial', 260, -250, -1, 'blizzard');
  world.gyres.push(glacial);

  // Add distinct rare fish species swimming visibly near each biome
  const showcaseFish: Array<{ id: Collectible['fishSpeciesId']; x: number; y: number }> = [
    { id: 'clownfish', x: -75, y: -155 },
    { id: 'lava_blenny', x: -165, y: -195 },
    { id: 'arctic_cod', x: 165, y: -175 },
    { id: 'golden_dorado', x: 15, y: -235 },
  ];
  for (const sf of showcaseFish) {
    world.collectibles.push({
      id: world.nextEntityId++,
      kind: 'fish',
      fishSpeciesId: sf.id,
      x: sf.x,
      y: sf.y,
      baseX: sf.x,
      baseY: sf.y,
      gyreId: null,
      orbitAngle: 0,
      orbitRadius: 0,
      orbitSpeed: 0,
      radius: 13,
      collected: false,
      bobPhase: 0.4,
    });
  }

  // Place escalating fishing fleet clearly visible across the ocean corridor!
  const angler = spawnFishingVessel(world, 'angler_boat', -340, 75);
  angler.phase = 'active';
  angler.phaseTimer = 2.0;
  angler.phaseDuration = 2.0;
  angler.aimX = -260;
  angler.aimY = 125;
  angler.projX = -260;
  angler.projY = 125;

  const netSkiff = spawnFishingVessel(world, 'net_skiff', 330, 80);
  netSkiff.phase = 'active';
  netSkiff.phaseTimer = 2.0;
  netSkiff.phaseDuration = 2.0;
  netSkiff.aimX = 245;
  netSkiff.aimY = 125;
  netSkiff.projX = 245;
  netSkiff.projY = 125;

  const harpoon = spawnFishingVessel(world, 'harpoon_boat', -15, -395);
  harpoon.phase = 'telegraph';
  harpoon.phaseTimer = 0.6;
  harpoon.phaseDuration = 0.85;
  harpoon.aimAngle = Math.PI * 0.5;

  const trawler = spawnFishingVessel(world, 'factory_trawler', 355, -80);
  trawler.heading = Math.PI;
  trawler.projX = 430;
  trawler.projY = -80;

  return world;
}

export function createComboShowcaseWorld(seed = 202688): WorldState {
  const world = createInitialWorld(seed);
  // Chart a realistic 6-island northward expedition from (0, 0) up to y = -1820
  const waypoints: Array<{ kind: GyreKind; x: number; y: number; dir: 1 | -1 }> = [
    { kind: 'atoll', x: 185, y: -350, dir: -1 },
    { kind: 'lighthouse', x: -170, y: -710, dir: 1 },
    { kind: 'whirlpool', x: 145, y: -1080, dir: -1 },
    { kind: 'volcanic', x: -165, y: -1450, dir: 1 },
    { kind: 'glacial', x: 95, y: -1820, dir: -1 },
  ];

  // Keep starting atoll at (0, 0) and rebuild clean showcase archipelago northward
  const startGyre = world.gyres[0];
  world.gyres = [startGyre];
  world.visitedRoute = [{ gyreId: startGyre.id, kind: startGyre.kind, x: startGyre.x, y: startGyre.y }];
  world.exploredPoints = [{ x: startGyre.x, y: startGyre.y, radius: 360 }];
  world.collectibles = [];
  world.hazards = [];
  world.vessels = [];
  world.vents = [];

  let prev = startGyre;
  for (let i = 0; i < waypoints.length; i++) {
    const wp = waypoints[i];
    const g = createGyre(world, wp.kind, wp.x, wp.y, wp.dir);
    g.visited = true;
    world.gyres.push(g);
    world.visitedRoute.push({ gyreId: g.id, kind: g.kind, x: g.x, y: g.y });
    // Add explored breadcrumbs along the northward channel between islands
    world.exploredPoints.push({ x: (prev.x + g.x) * 0.5, y: (prev.y + g.y) * 0.5, radius: 290 });
    world.exploredPoints.push({ x: g.x, y: g.y, radius: 380 });
    prev = g;
  }

  // Place player actively orbiting the northernmost charted Glacial Island with a blazing x6 combo!
  const topGyre = world.gyres[world.gyres.length - 1];
  world.player.mode = 'orbit';
  world.player.gyreId = topGyre.id;
  world.player.orbitDirection = topGyre.direction;
  world.player.orbitRadius = (topGyre.minOrbitRadius + topGyre.maxOrbitRadius) * 0.5;
  world.player.orbitAngle = -Math.PI * 0.28;
  const pos = computeOrbitPosition(topGyre, world.player.orbitAngle, world.player.orbitRadius);
  world.player.x = pos.x;
  world.player.y = pos.y;
  world.player.heading = computeTangentAngle(world.player.orbitAngle, topGyre.direction);
  world.player.wakePoints = [];
  // Pre-seed a curved wake ribbon along the active orbit so bioluminescent trail is immediately lush
  for (let k = 16; k >= 0; k--) {
    const a = world.player.orbitAngle - world.player.orbitDirection * (k * 0.09);
    const wp = computeOrbitPosition(topGyre, a, world.player.orbitRadius);
    world.player.wakePoints.push({
      x: wp.x,
      y: wp.y,
      alpha: Math.max(0.15, 0.8 - k * 0.04),
      width: 9 + (16 - k) * 0.25,
    });
  }

  world.islandsCharted = waypoints.length;
  world.combo = 6;
  world.maxCombo = 6;
  world.comboTimer = COMBO_DECAY_DURATION;
  world.score = 4280;
  world.maxNorthDistance = Math.abs(world.player.y);
  world.zone = getZoneForIslands(world.islandsCharted);
  world.highestGeneratedY = topGyre.y;

  // Populate pearls/fish around top gyre safely (no instant jellyfish collision on spawn) + generate uncharted northern archipelago ahead under clouds!
  populateGyreCollectiblesAndHazards(world, topGyre, world.gyres[world.gyres.length - 2], true);
  generateArchipelagoAhead(world, topGyre.y - 2400);

  return world;
}

export function createEmptyInput(): InputState {
  return {
    launchJustPressed: false,
    surgeJustPressed: false,
    orbitInHeld: false,
    orbitOutHeld: false,
    steerLeftHeld: false,
    steerRightHeld: false,
    launchBufferTimer: 0,
    surgeBufferTimer: 0,
  };
}

export function getGyreById(world: WorldState, id: number | null): OceanGyre | null {
  if (id === null) return null;
  for (let i = 0; i < world.gyres.length; i++) {
    if (world.gyres[i].id === id) return world.gyres[i];
  }
  return null;
}

function applyPlayerDamage(
  world: WorldState,
  events: GameEvent[],
  knockX: number,
  knockY: number,
  reason: string
): void {
  const p = world.player;
  if (p.invulnTimer > 0 || world.gameover) return;

  // Crafted Glacial Shield absorbs 1 incoming hit cleanly without losing vitality or combo!
  if (p.shieldCharges > 0) {
    p.shieldCharges -= 1;
    p.invulnTimer = 1.45;
    p.hitFlashTimer = 0.08;
    p.squashX = 1.18;
    p.squashY = 0.86;
    events.push({
      type: 'shield_block',
      x: p.x,
      y: p.y,
      label: 'Buzul Kalkanı Korudu!',
    });
    const mag = Math.hypot(knockX, knockY) || 1;
    if (p.mode === 'glide') {
      p.vx = (knockX / mag) * 340;
      p.vy = (knockY / mag) * 340;
    }
    return;
  }

  p.vitality = Math.max(0, p.vitality - 1);
  p.invulnTimer = 1.45;
  p.hitFlashTimer = 0.08;
  p.squashX = 0.78;
  p.squashY = 1.24;
  world.combo = 1;
  world.comboTimer = 0;

  events.push({
    type: 'damage',
    x: p.x,
    y: p.y,
    intensity: 1,
    label: reason,
  });

  if (p.vitality <= 0) {
    world.gameover = true;
    world.gameoverDelayTimer = 0.5;
    world.defeatReason = reason;
    events.push({
      type: 'gameover',
      x: p.x,
      y: p.y,
      label: reason,
    });
    return;
  }

  // Push away cleanly
  const mag = Math.hypot(knockX, knockY) || 1;
  if (p.mode === 'glide') {
    p.vx = (knockX / mag) * 320;
    p.vy = (knockY / mag) * 320;
  } else {
    const gyre = getGyreById(world, p.gyreId);
    if (gyre) {
      p.orbitRadius = Math.min(gyre.maxOrbitRadius - 6, Math.max(gyre.minOrbitRadius + 16, p.orbitRadius + 24));
    }
  }
}

export function launchFromOrbit(world: WorldState, events: GameEvent[]): boolean {
  const p = world.player;
  if (p.mode !== 'orbit') return false;
  const gyre = getGyreById(world, p.gyreId);
  if (!gyre) return false;

  const { vx, vy, heading } = computeLaunchVelocity(
    gyre,
    p.orbitAngle,
    p.orbitRadius,
    p.orbitDirection
  );
  const speedBuffMul = p.speedBuffActive ? 1.18 : 1;

  p.mode = 'glide';
  p.lastGyreId = gyre.id;
  p.gyreId = null;
  p.vx = vx * speedBuffMul;
  p.vy = vy * speedBuffMul;
  p.heading = heading;
  p.reentryLockTimer = 0.34;
  p.glideTime = 0;
  p.leapTimer = 0.36;
  p.leapHeight = 1;
  p.squashX = 1.24;
  p.squashY = 0.8;

  if (gyre.kind === 'whirlpool') {
    const bonus = 50 * world.combo;
    world.score += bonus;
    world.vortexEscapes += 1;
    p.surgeEnergy = Math.min(100, p.surgeEnergy + 30);
    events.push({
      type: 'whirlpool_escape',
      x: p.x,
      y: p.y,
      value: bonus,
      label: `Girdap Fırlatması +${bonus}`,
    });
  } else {
    events.push({
      type: 'launch',
      x: p.x,
      y: p.y,
      intensity: gyre.launchBoost * speedBuffMul,
    });
  }

  return true;
}

export function triggerSurgeDash(world: WorldState, events: GameEvent[]): boolean {
  const p = world.player;
  if (p.mode !== 'glide') return false;
  if (p.surgeEnergy < SURGE_COST || p.surgeActiveTimer > 0) return false;

  p.surgeEnergy = Math.max(0, p.surgeEnergy - SURGE_COST);
  p.surgeActiveTimer = SURGE_DURATION;
  p.leapTimer = Math.max(p.leapTimer, 0.32);
  p.squashX = 1.28;
  p.squashY = 0.76;

  const speed = Math.hypot(p.vx, p.vy);
  const dirX = speed > 10 ? p.vx / speed : Math.cos(p.heading);
  const dirY = speed > 10 ? p.vy / speed : Math.sin(p.heading);
  const targetSpeed = Math.max(speed + SURGE_SPEED_BOOST, 620);
  p.vx = dirX * targetSpeed;
  p.vy = dirY * targetSpeed;
  p.glideTime = Math.max(0, p.glideTime - 0.8);

  events.push({
    type: 'surge',
    x: p.x,
    y: p.y,
    intensity: 1,
  });
  return true;
}

function tryCaptureGyre(world: WorldState, events: GameEvent[]): boolean {
  const p = world.player;
  if (p.mode !== 'glide') return false;

  for (let i = 0; i < world.gyres.length; i++) {
    const gyre = world.gyres[i];
    if (gyre.id === p.lastGyreId && p.reentryLockTimer > 0) continue;

    const dx = p.x - gyre.x;
    const dy = p.y - gyre.y;
    const dist = Math.hypot(dx, dy);

    if (dist <= gyre.captureRadius && dist > gyre.coreRadius + 6) {
      // Determine orbit direction from cross product of radius vector & velocity
      // Cross = dx * vy - dy * vx: positive => clockwise in screen Y-down coords
      const cross = dx * p.vy - dy * p.vx;
      const incomingDir: 1 | -1 = cross >= 0 ? 1 : -1;
      // Blend smoothly with gyre's natural current direction (whirlpools enforce their own spin)
      const chosenDir: 1 | -1 = gyre.kind === 'whirlpool' ? gyre.direction : incomingDir;
      gyre.direction = chosenDir;

      const clampedRadius = Math.max(
        gyre.minOrbitRadius + 6,
        Math.min(gyre.maxOrbitRadius - 4, dist)
      );
      const orbitAngle = Math.atan2(dy, dx);
      const isPerfect = dist >= gyre.sweetMinRadius && dist <= gyre.sweetMaxRadius;

      p.mode = 'orbit';
      p.gyreId = gyre.id;
      p.orbitAngle = orbitAngle;
      p.orbitRadius = clampedRadius;
      p.orbitDirection = chosenDir;
      p.glideTime = 0;
      p.squashX = 0.84;
      p.squashY = 1.18;
      world.orbitsMade += 1;

      if (!gyre.visited) {
        gyre.visited = true;
        gyre.visitFlash = 1;
        world.islandsCharted += 1;
        if (gyre.kind === 'volcanic') world.volcanicIslandsCharted += 1;
        if (gyre.kind === 'glacial') world.glacialIslandsCharted += 1;
        world.visitedRoute.push({ gyreId: gyre.id, kind: gyre.kind, x: gyre.x, y: gyre.y });
        world.exploredPoints.push({ x: gyre.x, y: gyre.y, radius: 380 });
        world.combo = Math.min(12, world.combo + 1);
        world.maxCombo = Math.max(world.maxCombo, world.combo);
        world.comboTimer = COMBO_DECAY_DURATION;

        const basePoints =
          gyre.kind === 'whirlpool'
            ? 120
            : gyre.kind === 'volcanic'
              ? 135
              : gyre.kind === 'glacial'
                ? 125
                : gyre.kind === 'lighthouse'
                  ? 100
                  : 80;
        const perfectBonus = isPerfect ? 50 : 0;
        const awarded = (basePoints + perfectBonus) * world.combo;
        world.score += awarded;

        // Buoy or perfect catch restores Surge Energy
        const energyGain = (gyre.kind === 'buoy' ? 45 : 18) + (isPerfect ? 18 : 0);
        p.surgeEnergy = Math.min(100, p.surgeEnergy + energyGain);

        const newZone = getZoneForIslands(world.islandsCharted);
        if (newZone.index !== world.zone.index) {
          world.zone = newZone;
          events.push({
            type: 'zone_change',
            x: gyre.x,
            y: gyre.y,
            value: newZone.index,
            label: `Bölge ${newZone.index} · ${newZone.name}`,
          });
        }

        events.push({
          type: isPerfect ? 'perfect_catch' : 'catch',
          x: p.x,
          y: p.y,
          value: awarded,
          kind: gyre.kind,
          label: isPerfect ? `Kusursuz +${awarded}` : `+${awarded}`,
        });
      } else {
        // Returning to a visited gyre keeps player safe and gives modest surge recharge
        p.surgeEnergy = Math.min(100, p.surgeEnergy + 8);
        events.push({
          type: 'catch',
          x: p.x,
          y: p.y,
          value: 0,
          kind: gyre.kind,
        });
      }

      return true;
    }
  }
  return false;
}

function stepSwimmers(world: WorldState, events: GameEvent[], dt: number): void {
  const p = world.player;
  const alertedGyreIds = new Set<number>();

  for (let i = 0; i < world.swimmers.length; i++) {
    const s = world.swimmers[i];
    const gyre = getGyreById(world, s.gyreId);
    if (!gyre) continue;

    if (s.alertTimer > 0) {
      s.alertTimer = Math.max(0, s.alertTimer - dt);
    }

    const distSharkToIsland = Math.hypot(p.x - gyre.x, p.y - gyre.y);
    const sharkAtThisIsland =
      p.stealthTimer <= 0 &&
      (p.gyreId === gyre.id || distSharkToIsland <= gyre.captureRadius + 55);

    if (s.state === 'swimming') {
      if (sharkAtThisIsland) {
        // Swimmer spots the shark approaching the island and panics toward the beach!
        s.state = 'fleeing';
        s.alertTimer = 1.15;
        if (!alertedGyreIds.has(gyre.id)) {
          alertedGyreIds.add(gyre.id);
          events.push({
            type: 'swimmers_flee',
            x: s.x,
            y: s.y,
            label: 'Köpekbalığı!',
          });
        }
      } else {
        // Leisurely shore swimming along the turquoise lagoon edge
        s.strokePhase += dt * 4.5;
        s.angle += s.swimDir * 0.28 * dt;
        s.radius = s.swimRadius + Math.sin(s.strokePhase * 0.6) * 2.2;
        s.x = gyre.x + Math.cos(s.angle) * s.radius;
        s.y = gyre.y + Math.sin(s.angle) * s.radius;
        s.heading = s.angle + s.swimDir * (Math.PI / 2);
      }
    }

    if (s.state === 'fleeing') {
      s.strokePhase += dt * 18;
      // Scramble rapidly inward toward the dry sandy beach while angling away from the shark
      const sharkAngle = Math.atan2(p.y - gyre.y, p.x - gyre.x);
      let angleDiff = s.angle - sharkAngle;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      const fleeTangential = angleDiff >= 0 ? 1 : -1;

      const prevX = s.x;
      const prevY = s.y;
      s.angle += fleeTangential * 0.95 * dt;
      s.radius = Math.max(s.shoreRadius, s.radius - 58 * dt);
      s.x = gyre.x + Math.cos(s.angle) * s.radius;
      s.y = gyre.y + Math.sin(s.angle) * s.radius;
      if (Math.hypot(s.x - prevX, s.y - prevY) > 0.05) {
        s.heading = Math.atan2(s.y - prevY, s.x - prevX);
      }

      if (s.radius <= s.shoreRadius + 0.5) {
        s.state = 'safe_on_shore';
        // Face outward nervously watching the shark
        s.heading = Math.atan2(p.y - s.y, p.x - s.x);
      }
    } else if (s.state === 'safe_on_shore') {
      // Watch the shark from dry sand; venture back into the water if shark swims far away
      s.heading = Math.atan2(p.y - s.y, p.x - s.x);
      if (!sharkAtThisIsland && distSharkToIsland > gyre.captureRadius + 240) {
        s.radius = Math.min(s.swimRadius, s.radius + 22 * dt);
        s.x = gyre.x + Math.cos(s.angle) * s.radius;
        s.y = gyre.y + Math.sin(s.angle) * s.radius;
        if (s.radius >= s.swimRadius - 1) {
          s.state = 'swimming';
        }
      }
    }
  }
}

function stepHazards(world: WorldState, events: GameEvent[], dt: number): void {
  const p = world.player;
  const knobs = getDifficultyKnobs(world.islandsCharted);
  const frozen = world.currentFreezeTimer > 0;
  const stealth = p.stealthTimer > 0;
  const hdt = frozen ? dt * FROZEN_HAZARD_SCALE : dt;

  // Count active telegraphing/lunging swordfish for attack token pool (max 2 concurrent)
  let activeChargers = 0;
  for (let i = 0; i < world.hazards.length; i++) {
    const h = world.hazards[i];
    if (h.kind === 'swordfish' && (h.phase === 'telegraph' || h.phase === 'active')) {
      activeChargers++;
    }
  }
  world.activeSharkTokens = activeChargers;

  for (let i = 0; i < world.hazards.length; i++) {
    const h = world.hazards[i];
    if (!h.alive) continue;

    if (h.kind === 'jellyfish') {
      // Policy 1: Orbiter + Periodic Pulsing Sting with 0.50s telegraph
      const gyre = getGyreById(world, h.gyreId);
      if (gyre) {
        const speedMul = h.phase === 'telegraph' ? 0.35 : 1;
        h.orbitAngle += h.orbitSpeed * speedMul * hdt;
        h.x = gyre.x + Math.cos(h.orbitAngle) * h.orbitRadius;
        h.y = gyre.y + Math.sin(h.orbitAngle) * h.orbitRadius;
        h.angle = h.orbitAngle + (h.orbitSpeed > 0 ? Math.PI / 2 : -Math.PI / 2);
      }

      h.phaseTimer -= hdt;
      if (h.phase === 'patrol' && h.phaseTimer <= 0) {
        h.phase = 'telegraph';
        h.phaseDuration = 0.52;
        h.phaseTimer = 0.52;
        if (Math.hypot(h.x - p.x, h.y - p.y) < 420) {
          events.push({ type: 'telegraph', x: h.x, y: h.y, kind: 'jellyfish' });
        }
      } else if (h.phase === 'telegraph' && h.phaseTimer <= 0) {
        h.phase = 'active';
        h.phaseDuration = 0.38;
        h.phaseTimer = 0.38;
      } else if (h.phase === 'active' && h.phaseTimer <= 0) {
        h.phase = 'patrol';
        h.phaseDuration = 2.4;
        h.phaseTimer = 2.4;
      }

      const hitRadius = h.phase === 'active' ? h.activeRadius : h.radius;
      const dist = Math.hypot(p.x - h.x, p.y - h.y);
      if (!stealth && dist < hitRadius + 14 && p.surgeActiveTimer <= 0) {
        applyPlayerDamage(world, events, p.x - h.x, p.y - h.y, 'Pusula Denizanası Çarpması');
      }
    } else if (h.kind === 'swordfish') {
      // Policy 2: Line-of-Sight Charger (Pelagic Swordfish) with 0.58s telegraph + attack token pool
      if (stealth && h.phase === 'telegraph') {
        h.phase = 'patrol';
      }

      if (h.phase === 'patrol') {
        h.patrolPhase += hdt * 1.15 * knobs.sharkSpeedScale;
        const targetX = h.homeX + Math.sin(h.patrolPhase) * h.patrolWidth;
        const targetY = h.homeY + Math.sin(h.patrolPhase * 2) * 24;
        const dx = targetX - h.x;
        const dy = targetY - h.y;
        h.vx = dx * 3.5;
        h.vy = dy * 3.5;
        h.x += h.vx * hdt;
        h.y += h.vy * hdt;
        if (Math.hypot(h.vx, h.vy) > 5) {
          h.angle = Math.atan2(h.vy, h.vx);
        }

        const toPlayerX = p.x - h.x;
        const toPlayerY = p.y - h.y;
        const distToPlayer = Math.hypot(toPlayerX, toPlayerY);
        if (!stealth && distToPlayer < 330 && world.activeSharkTokens < 2 && p.invulnTimer <= 0) {
          h.phase = 'telegraph';
          h.phaseDuration = 0.58;
          h.phaseTimer = 0.58;
          const mag = distToPlayer || 1;
          h.lungeDirX = toPlayerX / mag;
          h.lungeDirY = toPlayerY / mag;
          h.angle = Math.atan2(h.lungeDirY, h.lungeDirX);
          world.activeSharkTokens++;
          events.push({ type: 'telegraph', x: h.x, y: h.y, kind: 'swordfish' });
        }
      } else if (h.phase === 'telegraph') {
        h.x -= h.lungeDirX * 18 * hdt;
        h.y -= h.lungeDirY * 18 * hdt;
        h.phaseTimer -= hdt;
        if (h.phaseTimer <= 0) {
          h.phase = 'active';
          h.phaseDuration = 0.52;
          h.phaseTimer = 0.52;
        }
      } else if (h.phase === 'active') {
        const lungeSpeed = 490 * knobs.sharkSpeedScale;
        h.vx = h.lungeDirX * lungeSpeed;
        h.vy = h.lungeDirY * lungeSpeed;
        h.x += h.vx * hdt;
        h.y += h.vy * hdt;
        h.phaseTimer -= hdt;
        if (h.phaseTimer <= 0) {
          h.phase = 'recovery';
          h.phaseDuration = 1.05;
          h.phaseTimer = 1.05;
        }
      } else if (h.phase === 'recovery') {
        h.vx *= Math.exp(-3.4 * hdt);
        h.vy *= Math.exp(-3.4 * hdt);
        h.x += h.vx * hdt;
        h.y += h.vy * hdt;
        h.phaseTimer -= hdt;
        if (h.phaseTimer <= 0) {
          h.phase = 'patrol';
          h.homeX = Math.max(-WORLD_CORRIDOR_HALF_WIDTH + 60, Math.min(WORLD_CORRIDOR_HALF_WIDTH - 60, h.x));
          h.homeY = h.y;
          h.patrolPhase = 0;
        }
      }

      const hitRadius = h.phase === 'active' ? h.activeRadius : h.radius;
      if (!stealth && Math.hypot(p.x - h.x, p.y - h.y) < hitRadius + 14 && p.surgeActiveTimer <= 0) {
        applyPlayerDamage(world, events, p.x - h.x, p.y - h.y, 'Dev Kılıçbalığı Saldırısı');
      }
    } else if (h.kind === 'swell') {
      // Policy 3: Area-Denial Rogue Swell / Waterspout with 0.65s bubbling warning telegraph
      h.phaseTimer -= hdt;
      if (h.phase === 'patrol' && h.phaseTimer <= 0) {
        h.phase = 'telegraph';
        h.phaseDuration = 0.65;
        h.phaseTimer = 0.65;
        if (Math.hypot(h.x - p.x, h.y - p.y) < 460) {
          events.push({ type: 'telegraph', x: h.x, y: h.y, kind: 'swell' });
        }
      } else if (h.phase === 'telegraph' && h.phaseTimer <= 0) {
        h.phase = 'active';
        h.phaseDuration = 0.45;
        h.phaseTimer = 0.45;
      } else if (h.phase === 'active' && h.phaseTimer <= 0) {
        h.phase = 'patrol';
        h.phaseDuration = 2.75;
        h.phaseTimer = 2.75;
      }

      if (h.phase === 'active') {
        const dist = Math.hypot(p.x - h.x, p.y - h.y);
        if (!stealth && dist < h.activeRadius + 10 && p.surgeActiveTimer <= 0) {
          applyPlayerDamage(world, events, p.x - h.x, p.y - h.y, 'Dev Dalga Patlaması');
        }
      }
    } else if (h.kind === 'giant_squid' || h.kind === 'mako_boss') {
      // Deep-Water Mini-Boss Predators: Active stalking -> telegraphed apex lunge -> recovery
      const isSquid = h.kind === 'giant_squid';
      h.tentaclePhase = (h.tentaclePhase ?? 0) + hdt * (h.phase === 'active' ? 14 : 5.5);

      const toPlayerX = p.x - h.x;
      const toPlayerY = p.y - h.y;
      const distToPlayer = Math.hypot(toPlayerX, toPlayerY) || 1;

      // Record first encounter with this deep-sea mini-boss for Achievements & Trophies!
      if (!h.bossEncountered && distToPlayer < 640) {
        h.bossEncountered = true;
        events.push({
          type: 'boss_encounter',
          x: h.x,
          y: h.y,
          kind: h.kind,
        });
      }

      // Award escape bonus when player safely outruns a deep-water mini-boss northward!
      if (!h.bossEvaded && p.y < h.y - 640) {
        h.bossEvaded = true;
        const evadeBonus = 350 * world.combo;
        world.score += evadeBonus;
        events.push({
          type: 'boss_evade',
          x: p.x,
          y: p.y,
          value: evadeBonus,
          label: isSquid
            ? `Dev Mürekkep Balığından Kaçış +${evadeBonus}`
            : `Camgözden Kaçış +${evadeBonus}`,
        });
      }

      // Lose target lock immediately if shark turns invisible via Stealth Oyster!
      if (stealth && h.phase === 'telegraph') {
        h.phase = 'patrol';
      }

      if (h.phase === 'patrol') {
        const huntRange = isSquid ? 620 : 660;
        const strikeRange = isSquid ? 335 : 375;

        if (!stealth && distToPlayer < huntRange) {
          // Actively stalk the player through deep waters!
          const stalkSpeed = (isSquid ? 148 : 178) * knobs.sharkSpeedScale;
          const desiredVx = (toPlayerX / distToPlayer) * stalkSpeed;
          const desiredVy = (toPlayerY / distToPlayer) * stalkSpeed;
          const steer = 1 - Math.exp(-3.2 * hdt);
          h.vx += (desiredVx - h.vx) * steer;
          h.vy += (desiredVy - h.vy) * steer;
          h.x += h.vx * hdt;
          h.y += h.vy * hdt;
          h.angle = Math.atan2(h.vy, h.vx);

          if (distToPlayer < strikeRange && p.invulnTimer <= 0) {
            h.phase = 'telegraph';
            h.phaseDuration = isSquid ? 0.72 : 0.68;
            h.phaseTimer = h.phaseDuration;
            h.lungeDirX = toPlayerX / distToPlayer;
            h.lungeDirY = toPlayerY / distToPlayer;
            h.angle = Math.atan2(h.lungeDirY, h.lungeDirX);
            events.push({ type: 'telegraph', x: h.x, y: h.y, kind: h.kind });
          }
        } else {
          // Patrol deep-water territory lazily while player is distant or invisible
          h.patrolPhase += hdt * 0.85;
          const tx = h.homeX + Math.sin(h.patrolPhase) * h.patrolWidth;
          const ty = h.homeY + Math.cos(h.patrolPhase * 0.8) * 65;
          h.vx = (tx - h.x) * 1.8;
          h.vy = (ty - h.y) * 1.8;
          h.x += h.vx * hdt;
          h.y += h.vy * hdt;
          if (Math.hypot(h.vx, h.vy) > 6) {
            h.angle = Math.atan2(h.vy, h.vx);
          }
        }
      } else if (h.phase === 'telegraph') {
        // Coil back menacingly while aiming locked jet-lunge / apex bite
        h.x -= h.lungeDirX * 26 * hdt;
        h.y -= h.lungeDirY * 26 * hdt;
        h.phaseTimer -= hdt;
        if (h.phaseTimer <= 0) {
          h.phase = 'active';
          h.phaseDuration = isSquid ? 0.66 : 0.60;
          h.phaseTimer = h.phaseDuration;
        }
      } else if (h.phase === 'active') {
        const lungeSpeed = (isSquid ? 445 : 535) * knobs.sharkSpeedScale;
        h.vx = h.lungeDirX * lungeSpeed;
        h.vy = h.lungeDirY * lungeSpeed;
        h.x += h.vx * hdt;
        h.y += h.vy * hdt;
        h.phaseTimer -= hdt;
        if (h.phaseTimer <= 0) {
          h.phase = 'recovery';
          h.phaseDuration = isSquid ? 1.35 : 1.3;
          h.phaseTimer = h.phaseDuration;
        }
      } else if (h.phase === 'recovery') {
        h.vx *= Math.exp(-3.0 * hdt);
        h.vy *= Math.exp(-3.0 * hdt);
        h.x += h.vx * hdt;
        h.y += h.vy * hdt;
        h.phaseTimer -= hdt;
        if (h.phaseTimer <= 0) {
          h.phase = 'patrol';
          h.homeX = Math.max(
            -WORLD_CORRIDOR_HALF_WIDTH + 70,
            Math.min(WORLD_CORRIDOR_HALF_WIDTH - 70, h.x)
          );
          h.homeY = h.y;
        }
      }

      const hitRadius = h.phase === 'active' ? h.activeRadius : h.radius;
      if (
        !stealth &&
        Math.hypot(p.x - h.x, p.y - h.y) < hitRadius + 14 &&
        p.surgeActiveTimer <= 0 &&
        p.thermalBoostTimer <= 0
      ) {
        applyPlayerDamage(
          world,
          events,
          p.x - h.x,
          p.y - h.y,
          isSquid ? 'Dev Mürekkep Balığı Yakalaması' : 'Camgöz Köpekbalığı Saldırısı'
        );
      }
    }
  }
}

export function isPointInThermalPlume(x: number, y: number, vent: ThermalVent): boolean {
  const halfW = vent.plumeWidth * 0.56;
  return (
    Math.abs(x - vent.x) <= halfW &&
    y <= vent.y + 22 &&
    y >= vent.y - vent.plumeHeight
  );
}

function stepThermalVents(
  world: WorldState,
  events: GameEvent[],
  dt: number,
  isTitleDemo: boolean
): void {
  const p = world.player;
  for (let i = 0; i < world.vents.length; i++) {
    const v = world.vents[i];
    v.pulsePhase += dt * 3.8;
    if (v.cooldownTimer > 0) {
      v.cooldownTimer = Math.max(0, v.cooldownTimer - dt);
    }
    if (v.eruptionBurst > 0) {
      v.eruptionBurst = Math.max(0, v.eruptionBurst - dt * 1.45);
    }

    if (isTitleDemo || world.gameover || v.cooldownTimer > 0) continue;

    if (isPointInThermalPlume(p.x, p.y, v)) {
      // Propel the shark powerfully upward (north) with volcanic thermal super-speed!
      if (p.mode === 'orbit') {
        p.lastGyreId = p.gyreId;
        p.gyreId = null;
        p.mode = 'glide';
      }
      const nextVx = p.vx * 0.24;
      const nextVy = Math.min(p.vy - 360, -v.boostSpeed);
      p.vx = nextVx;
      p.vy = nextVy;
      p.heading = Math.atan2(p.vy, p.vx);
      p.reentryLockTimer = 0.42;
      p.glideTime = 0;
      p.thermalBoostTimer = THERMAL_BOOST_DURATION;
      p.thermalBoostMaxDuration = THERMAL_BOOST_DURATION;
      p.surgeActiveTimer = Math.max(p.surgeActiveTimer, 0.78);
      p.surgeEnergy = Math.min(100, p.surgeEnergy + 35);
      p.leapTimer = 0.44;
      p.leapHeight = 1;
      p.squashX = 1.34;
      p.squashY = 0.72;

      v.cooldownTimer = 1.05;
      v.eruptionBurst = 1;
      world.thermalVentsEntered += 1;
      world.comboTimer = Math.max(world.comboTimer, COMBO_DECAY_DURATION);

      const pts = 120 * world.combo;
      world.score += pts;
      events.push({
        type: 'thermal_boost',
        x: p.x,
        y: p.y,
        value: pts,
        label: `Termal Fırlatma +${pts}`,
      });
    }
  }
}

function stepFishingVessels(world: WorldState, events: GameEvent[], dt: number): void {
  const p = world.player;
  const frozen = world.currentFreezeTimer > 0;
  const stealth = p.stealthTimer > 0;
  const vdt = frozen ? dt * FROZEN_HAZARD_SCALE : dt;

  for (let i = 0; i < world.vessels.length; i++) {
    const v = world.vessels[i];
    if (!v.alive) continue;

    // Award evasion bonus & trophy progress once player safely sails past a fishing boat
    if (!v.evaded && p.y < v.y - 540) {
      v.evaded = true;
      const bonus =
        (v.tier === 'factory_trawler'
          ? 240
          : v.tier === 'harpoon_boat'
            ? 160
            : v.tier === 'net_skiff'
              ? 110
              : 75) * world.combo;
      world.score += bonus;
      events.push({
        type: 'ship_evade',
        x: p.x,
        y: p.y,
        value: bonus,
        kind: v.tier,
        label: `Gemiden Sıyrıldın +${bonus}`,
      });
    }

    // Patrol movement across ocean corridor
    const patrolRate =
      v.tier === 'factory_trawler'
        ? 0.48
        : v.tier === 'harpoon_boat'
          ? 0.85
          : v.tier === 'net_skiff'
            ? 0.92
            : 0.65;
    const moveScale = v.phase === 'telegraph' ? 0.3 : 1;
    v.patrolPhase += vdt * patrolRate * moveScale;
    const targetX = v.homeX + Math.sin(v.patrolPhase) * v.patrolWidth;
    const targetY = v.homeY + Math.cos(v.patrolPhase * 0.7) * (v.tier === 'factory_trawler' ? 18 : 28);
    v.vx = (targetX - v.x) * 2.1;
    v.vy = (targetY - v.y) * 2.1;
    v.x += v.vx * vdt;
    v.y += v.vy * vdt;
    if (Math.hypot(v.vx, v.vy) > 4) {
      v.heading = Math.atan2(v.vy, v.vx);
    }

    const dx = p.x - v.x;
    const dy = p.y - v.y;
    const dist = Math.hypot(dx, dy) || 1;
    const protectedByBurst = p.surgeActiveTimer > 0 || p.thermalBoostTimer > 0;

    // Hull collision damage if shark rams straight into a vessel
    if (!stealth && !protectedByBurst && dist < v.hullRadius + 14) {
      const reason =
        v.tier === 'factory_trawler'
          ? 'Büyük Trol Gemisine Çarpma'
          : v.tier === 'harpoon_boat'
            ? 'Zıpkın Teknesine Çarpma'
            : v.tier === 'net_skiff'
              ? 'Ağ Teknesine Çarpma'
              : 'Balıkçı Teknesine Çarpma';
      applyPlayerDamage(world, events, dx, dy, reason);
    }

    // Factory trawler always drags a huge stern trawl net behind its hull!
    if (v.tier === 'factory_trawler') {
      const sternX = v.x - Math.cos(v.heading) * 76;
      const sternY = v.y - Math.sin(v.heading) * 76;
      if (!stealth && !protectedByBurst && Math.hypot(p.x - sternX, p.y - sternY) < 48) {
        applyPlayerDamage(world, events, p.x - sternX, p.y - sternY, 'Dev Trol Ağına Yakalandın');
      }
    }

    if (stealth && v.phase === 'telegraph') {
      v.phase = 'patrol';
      v.phaseTimer = 1.0;
    }

    v.phaseTimer -= vdt;
    const engageRange =
      v.tier === 'factory_trawler'
        ? 470
        : v.tier === 'harpoon_boat'
          ? 430
          : v.tier === 'net_skiff'
            ? 340
            : 290;

    if (v.phase === 'patrol') {
      if (!stealth && dist < engageRange && v.phaseTimer <= 0 && p.invulnTimer <= 0) {
        v.phase = 'telegraph';
        v.phaseDuration =
          v.tier === 'harpoon_boat' || v.tier === 'factory_trawler' ? 0.74 : 0.72;
        v.phaseTimer = v.phaseDuration;
        // Lead target slightly ahead of shark's current velocity
        const leadT = v.tier === 'angler_boat' ? 0.25 : 0.38;
        const maxCast = v.tier === 'angler_boat' ? 185 : v.tier === 'net_skiff' ? 225 : 360;
        const rawAimX = p.x + p.vx * leadT;
        const rawAimY = p.y + p.vy * leadT;
        const adx = rawAimX - v.x;
        const ady = rawAimY - v.y;
        const adist = Math.hypot(adx, ady) || 1;
        const clamped = Math.min(maxCast, adist);
        v.aimX = v.x + (adx / adist) * clamped;
        v.aimY = v.y + (ady / adist) * clamped;
        v.aimAngle = Math.atan2(ady, adx);
        v.projX = v.x;
        v.projY = v.y;
        events.push({ type: 'telegraph', x: v.x, y: v.y, kind: v.tier });
      }
    } else if (v.phase === 'telegraph') {
      if (v.phaseTimer <= 0) {
        v.phase = 'active';
        if (v.tier === 'angler_boat') {
          v.phaseDuration = 1.25;
          v.projX = v.aimX;
          v.projY = v.aimY;
        } else if (v.tier === 'net_skiff') {
          v.phaseDuration = 1.45;
          v.projX = v.aimX;
          v.projY = v.aimY;
        } else {
          // Harpoon bolt fires fast from bow!
          v.phaseDuration = 0.78;
          v.projX = v.x + Math.cos(v.aimAngle) * (v.hullRadius + 8);
          v.projY = v.y + Math.sin(v.aimAngle) * (v.hullRadius + 8);
        }
        v.phaseTimer = v.phaseDuration;
      }
    } else if (v.phase === 'active') {
      if (v.tier === 'harpoon_boat' || v.tier === 'factory_trawler') {
        const boltSpeed = v.tier === 'factory_trawler' ? 580 : 540;
        v.projX += Math.cos(v.aimAngle) * boltSpeed * vdt;
        v.projY += Math.sin(v.aimAngle) * boltSpeed * vdt;
      }

      if (!stealth && !protectedByBurst) {
        const hitDist = Math.hypot(p.x - v.projX, p.y - v.projY);
        const threatRadius =
          v.tier === 'net_skiff'
            ? 44
            : v.tier === 'angler_boat'
              ? 22
              : 18;
        if (hitDist < threatRadius + 13) {
          const reason =
            v.tier === 'angler_boat'
              ? 'Balıkçı Oltasına Takıldın'
              : v.tier === 'net_skiff'
                ? 'Balıkçı Ağına Yakalandın'
                : 'Zıpkın İsabet Etti';
          applyPlayerDamage(world, events, p.x - v.projX, p.y - v.projY, reason);
        }
      }

      if (v.phaseTimer <= 0) {
        v.phase = 'recovery';
        v.phaseDuration = v.tier === 'factory_trawler' ? 1.55 : 1.7;
        v.phaseTimer = v.phaseDuration;
      }
    } else if (v.phase === 'recovery') {
      if (v.phaseTimer <= 0) {
        v.phase = 'patrol';
        v.phaseTimer = 0.9;
      }
    }
  }
}

export function stepWorld(
  world: WorldState,
  input: InputState,
  rawDt: number,
  isTitleDemo = false
): GameEvent[] {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  const events: GameEvent[] = [];
  const p = world.player;

  world.time += dt;

  // Pearl combo streak timer (powers dynamic ascending pearl collection chimes)
  if (world.pearlStreakTimer > 0) {
    world.pearlStreakTimer = Math.max(0, world.pearlStreakTimer - dt);
    if (world.pearlStreakTimer <= 0) {
      world.pearlStreak = 0;
    }
  }

  // Update gyre animations & active Volcanic Island eruption cycles + nearest weather tracking
  let nearestGyreForWeather: OceanGyre | null = null;
  let nearestWeatherDist = Infinity;
  const currentsFrozen = world.currentFreezeTimer > 0;
  const gyreDt = currentsFrozen ? dt * FROZEN_HAZARD_SCALE : dt;

  for (let i = 0; i < world.gyres.length; i++) {
    const g = world.gyres[i];
    if (g.visitFlash > 0) {
      g.visitFlash = Math.max(0, g.visitFlash - dt * 1.8);
    }
    if (g.kind === 'lighthouse') {
      g.lighthouseAngle += dt * 1.15;
    }

    const dPlayer = Math.hypot(p.x - g.x, p.y - g.y);
    if (dPlayer < nearestWeatherDist) {
      nearestWeatherDist = dPlayer;
      nearestGyreForWeather = g;
    }

    if (g.kind === 'volcanic' && g.volcanoPhase) {
      g.volcanoTimer = (g.volcanoTimer ?? 2.4) - gyreDt;
      if (g.volcanoPhase === 'dormant' && g.volcanoTimer <= 0) {
        g.volcanoPhase = 'rumble';
        g.volcanoDuration = 1.1;
        g.volcanoTimer = 1.1;
        if (!isTitleDemo && dPlayer < 460) {
          events.push({ type: 'telegraph', x: g.x, y: g.y, kind: 'volcanic' });
        }
      } else if (g.volcanoPhase === 'rumble' && g.volcanoTimer <= 0) {
        g.volcanoPhase = 'erupt';
        g.volcanoDuration = 0.55;
        g.volcanoTimer = 0.55;
        if (!isTitleDemo && dPlayer < 520) {
          events.push({ type: 'volcano_erupt', x: g.x, y: g.y });
        }
      } else if (g.volcanoPhase === 'erupt') {
        // Lava shockwave ring threatens inner orbit close to the volcanic cone — reward timing or outer orbit!
        if (
          !isTitleDemo &&
          p.stealthTimer <= 0 &&
          p.surgeActiveTimer <= 0 &&
          p.thermalBoostTimer <= 0 &&
          dPlayer < g.minOrbitRadius + 22
        ) {
          applyPlayerDamage(world, events, p.x - g.x, p.y - g.y, 'Volkanik Lav Patlaması');
        }
        if (g.volcanoTimer <= 0) {
          g.volcanoPhase = 'dormant';
          g.volcanoDuration = 3.3;
          g.volcanoTimer = 3.3;
        }
      }
    }
  }

  world.activeWeather =
    nearestGyreForWeather && nearestWeatherDist < 470
      ? nearestGyreForWeather.weather
      : 'clear';

  // Smooth squash-and-stretch recovery
  const spring = Math.min(1, dt * 12);
  p.squashX += (1 - p.squashX) * spring;
  p.squashY += (1 - p.squashY) * spring;

  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  if (p.hitFlashTimer > 0) p.hitFlashTimer = Math.max(0, p.hitFlashTimer - dt);
  if (p.reentryLockTimer > 0) p.reentryLockTimer = Math.max(0, p.reentryLockTimer - dt);
  if (p.surgeActiveTimer > 0) p.surgeActiveTimer = Math.max(0, p.surgeActiveTimer - dt);
  if (p.stealthTimer > 0) p.stealthTimer = Math.max(0, p.stealthTimer - dt);
  if (p.thermalBoostTimer > 0) p.thermalBoostTimer = Math.max(0, p.thermalBoostTimer - dt);
  if (world.currentFreezeTimer > 0) {
    world.currentFreezeTimer = Math.max(0, world.currentFreezeTimer - dt);
  }
  if (p.leapTimer > 0) {
    p.leapTimer = Math.max(0, p.leapTimer - dt);
    p.leapHeight = Math.sin((p.leapTimer / 0.36) * Math.PI);
  } else {
    p.leapHeight = 0;
  }

  // Delayed trailing drain ghost bar for Surge Energy
  if (p.surgeGhostEnergy > p.surgeEnergy) {
    p.surgeGhostEnergy = Math.max(p.surgeEnergy, p.surgeGhostEnergy - dt * 42);
  } else {
    p.surgeGhostEnergy = p.surgeEnergy;
  }

  if (world.gameover) {
    if (world.gameoverDelayTimer > 0) {
      world.gameoverDelayTimer = Math.max(0, world.gameoverDelayTimer - dt);
    }
    return events;
  }

  // Input buffering timers
  if (input.launchJustPressed) {
    input.launchBufferTimer = 0.12;
  } else if (input.launchBufferTimer > 0) {
    input.launchBufferTimer = Math.max(0, input.launchBufferTimer - dt);
  }

  if (input.surgeJustPressed) {
    input.surgeBufferTimer = 0.12;
  } else if (input.surgeBufferTimer > 0) {
    input.surgeBufferTimer = Math.max(0, input.surgeBufferTimer - dt);
  }

  // Combo decay only while gliding or lingering too long on same gyre
  if (!isTitleDemo && world.combo > 1) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) {
      world.combo = 1;
      world.comboTimer = 0;
    }
  }

  const prevX = p.x;
  const prevY = p.y;

  if (p.mode === 'orbit') {
    const gyre = getGyreById(world, p.gyreId);
    if (!gyre) {
      p.mode = 'glide';
    } else {
      // Passive gentle surge recharge while safely riding a current (boosted by Volcanic Surge fish elixir!)
      const regenRate = p.surgeRegenBuffActive ? 14.5 : 9;
      p.surgeEnergy = Math.min(100, p.surgeEnergy + dt * regenRate);

      // Radius adjustment (W/Up pulls inward for tighter faster whip, S/Down drifts wider)
      const currentsFrozen = world.currentFreezeTimer > 0;
      if (!isTitleDemo) {
        const radialControl = (input.orbitOutHeld ? 1 : 0) - (input.orbitInHeld ? 1 : 0);
        p.orbitRadius += radialControl * 92 * dt;
        // Whirlpool natural spiral pull inward (halted completely while currents are frozen!)
        if (gyre.inwardPull > 0 && !currentsFrozen) {
          p.orbitRadius -= gyre.inwardPull * dt;
        }
      }

      // Check whirlpool core / island reef collision if pulled too deep inside
      if (!isTitleDemo && gyre.kind === 'whirlpool' && p.orbitRadius <= gyre.coreRadius + 8) {
        applyPlayerDamage(world, events, Math.cos(p.orbitAngle), Math.sin(p.orbitAngle), 'Girdap Merkezine Kapıldın');
        p.orbitRadius = gyre.minOrbitRadius + 34;
      } else {
        p.orbitRadius = Math.max(gyre.minOrbitRadius, Math.min(gyre.maxOrbitRadius, p.orbitRadius));
      }

      // Angular velocity scales slightly faster on inner orbits (near-frozen for laser aim during Current Freeze!)
      const radiusFactor = 115 / Math.max(55, p.orbitRadius);
      const freezeMul = currentsFrozen ? FROZEN_CURRENT_SCALE : 1;
      const effectiveOmega = gyre.angularSpeed * (0.72 + 0.28 * radiusFactor) * freezeMul;
      p.orbitAngle += p.orbitDirection * effectiveOmega * dt;

      const pos = computeOrbitPosition(gyre, p.orbitAngle, p.orbitRadius);
      p.x = pos.x;
      p.y = pos.y;
      p.heading = computeTangentAngle(p.orbitAngle, p.orbitDirection);
      p.vx = Math.cos(p.heading) * effectiveOmega * p.orbitRadius;
      p.vy = Math.sin(p.heading) * effectiveOmega * p.orbitRadius;

      // Edge-triggered / buffered slingshot launch
      if (!isTitleDemo && input.launchBufferTimer > 0) {
        if (launchFromOrbit(world, events)) {
          input.launchBufferTimer = 0;
        }
      }
    }
  } else {
    // Free-glide open ocean physics
    p.glideTime += dt;

    // Gentle rudder steering with A / D
    const steer = (input.steerRightHeld ? 1 : 0) - (input.steerLeftHeld ? 1 : 0);
    if (steer !== 0) {
      const turnRate = 1.65;
      const curSpeed = Math.hypot(p.vx, p.vy);
      const newAngle = Math.atan2(p.vy, p.vx) + steer * turnRate * dt;
      p.vx = Math.cos(newAngle) * curSpeed;
      p.vy = Math.sin(newAngle) * curSpeed;
    }

    // Surge dash mid-flight (Shift or buffered Surge)
    if (input.surgeBufferTimer > 0) {
      if (triggerSurgeDash(world, events)) {
        input.surgeBufferTimer = 0;
      }
    }

    // Natural ocean boundary return current if drifting far laterally
    if (p.x < -WORLD_CORRIDOR_HALF_WIDTH - 140) {
      p.vx += 340 * dt;
    } else if (p.x > WORLD_CORRIDOR_HALF_WIDTH + 140) {
      p.vx -= 340 * dt;
    }

    // Subtle storm cross-current wind push in stormy weather zones
    if (world.activeWeather === 'storm' && p.thermalBoostTimer <= 0) {
      p.vx += Math.sin(world.time * 1.6) * 42 * dt;
    }

    // Mild hydrodynamic drag after initial crisp launch arc (minimal during volcanic thermal super-speed!)
    const dragRate =
      p.thermalBoostTimer > 0
        ? 0.16
        : world.activeWeather === 'blizzard'
          ? 0.12
          : p.surgeActiveTimer > 0
            ? 0.55
            : p.glideTime > 1.3
              ? 0.42
              : 0.14;
    const damp = Math.exp(-dragRate * dt);
    p.vx *= damp;
    p.vy *= damp;

    // Buoyant volcanic updraft sustain while riding a hydrothermal thermal boost
    if (p.thermalBoostTimer > 0 && p.vy > -640) {
      p.vy -= 440 * dt;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    const speed = Math.hypot(p.vx, p.vy);
    if (speed > 8) {
      p.heading = Math.atan2(p.vy, p.vx);
    }

    // Check core rock collision if player shoots straight into an island center
    for (let i = 0; i < world.gyres.length; i++) {
      const g = world.gyres[i];
      const dx = p.x - g.x;
      const dy = p.y - g.y;
      const dist = Math.hypot(dx, dy);
      if (dist < g.coreRadius + 10) {
        const mag = dist || 1;
        p.x = g.x + (dx / mag) * (g.coreRadius + 14);
        p.y = g.y + (dy / mag) * (g.coreRadius + 14);
        applyPlayerDamage(
          world,
          events,
          dx / mag,
          dy / mag,
          g.kind === 'whirlpool' ? 'Girdap Merkezine Çarpma' : 'Mercan Kayalığına Çarpma'
        );
        break;
      }
    }

    // Try capturing into any gyre's circular current
    tryCaptureGyre(world, events);

    // Prevent getting stranded forever in open ocean if stalled far from all gyres
    if (p.mode === 'glide' && (speed < 95 || p.glideTime > 5.2)) {
      let nearest: OceanGyre | null = null;
      let bestDist = Infinity;
      for (let i = 0; i < world.gyres.length; i++) {
        const g = world.gyres[i];
        const d = Math.hypot(g.x - p.x, g.y - p.y);
        if (d < bestDist) {
          bestDist = d;
          nearest = g;
        }
      }
      applyPlayerDamage(world, events, 0, -1, 'Açık Denizde Akıntıyı Kaybettin');
      if (!world.gameover && nearest) {
        p.mode = 'orbit';
        p.gyreId = nearest.id;
        p.orbitDirection = nearest.direction;
        p.orbitRadius = (nearest.minOrbitRadius + nearest.maxOrbitRadius) * 0.55;
        p.orbitAngle = Math.atan2(p.y - nearest.y, p.x - nearest.x);
        const pos = computeOrbitPosition(nearest, p.orbitAngle, p.orbitRadius);
        p.x = pos.x;
        p.y = pos.y;
        p.glideTime = 0;
      }
    }
  }

  // Distance-synced swim cycle (no skating!)
  const frameDist = Math.hypot(p.x - prevX, p.y - prevY);
  p.swimCycle += frameDist * 0.055 + dt * 2.2;

  // Track wake ribbon trail
  if (frameDist > 1.2) {
    p.wakePoints.push({ x: p.x, y: p.y, alpha: 0.72, width: p.surgeActiveTimer > 0 ? 14 : 9 });
    if (p.wakePoints.length > 34) {
      p.wakePoints.shift();
    }
  }
  for (let i = p.wakePoints.length - 1; i >= 0; i--) {
    p.wakePoints[i].alpha -= dt * 1.15;
    p.wakePoints[i].width += dt * 7;
    if (p.wakePoints[i].alpha <= 0) {
      p.wakePoints.splice(i, 1);
    }
  }

  // Update & check collectibles
  for (let i = 0; i < world.collectibles.length; i++) {
    const c = world.collectibles[i];
    if (c.collected) continue;
    c.bobPhase += dt * 2.6;

    if (c.gyreId !== null) {
      const g = getGyreById(world, c.gyreId);
      if (g) {
        c.orbitAngle += c.orbitSpeed * dt;
        c.x = g.x + Math.cos(c.orbitAngle) * c.orbitRadius;
        c.y = g.y + Math.sin(c.orbitAngle) * c.orbitRadius;
      }
    } else {
      c.x = c.baseX + Math.sin(c.bobPhase) * 6;
      c.y = c.baseY + Math.cos(c.bobPhase * 0.8) * 4;
    }

    if (!isTitleDemo) {
      // Crafted Golden Magnet Bait gently pulls nearby pearls & fish toward the shark!
      if (p.magnetBuffActive && (c.kind === 'pearl' || c.kind === 'fish')) {
        const mdx = p.x - c.x;
        const mdy = p.y - c.y;
        const mdist = Math.hypot(mdx, mdy);
        if (mdist > 4 && mdist < 138) {
          const pull = 280 * dt;
          c.x += (mdx / mdist) * pull;
          c.y += (mdy / mdist) * pull;
          c.baseX = c.x;
          c.baseY = c.y;
        }
      }

      const pickRadius =
        c.radius + (p.surgeActiveTimer > 0 ? 28 : 20) + (p.magnetBuffActive ? 14 : 0);
      if (Math.hypot(p.x - c.x, p.y - c.y) < pickRadius) {
        c.collected = true;
        world.pearlsCollected += 1;
        world.comboTimer = Math.max(world.comboTimer, COMBO_DECAY_DURATION * 0.85);
        const scoreMul = p.magnetBuffActive ? 1.25 : 1;

        if (c.kind === 'oyster_stealth') {
          p.stealthTimer = STEALTH_OYSTER_DURATION;
          p.stealthMaxDuration = STEALTH_OYSTER_DURATION;
          p.surgeEnergy = Math.min(100, p.surgeEnergy + 25);
          const pts = Math.round(100 * world.combo * scoreMul);
          world.score += pts;
          events.push({
            type: 'powerup_stealth',
            x: c.x,
            y: c.y,
            value: pts,
            label: 'Görünmezlik İstiridyesi!',
          });
        } else if (c.kind === 'oyster_freeze') {
          world.currentFreezeTimer = FREEZE_OYSTER_DURATION;
          world.currentFreezeMaxDuration = FREEZE_OYSTER_DURATION;
          p.surgeEnergy = Math.min(100, p.surgeEnergy + 25);
          const pts = Math.round(100 * world.combo * scoreMul);
          world.score += pts;
          events.push({
            type: 'powerup_freeze',
            x: c.x,
            y: c.y,
            value: pts,
            label: 'Akıntılar Dondu!',
          });
        } else if (c.kind === 'nautilus') {
          if (p.vitality < p.maxVitality) {
            p.vitality += 1;
            events.push({
              type: 'nautilus_heal',
              x: c.x,
              y: c.y,
              value: 1,
              label: '+1 Can (Altın Kabuk)',
            });
          } else {
            const pts = Math.round(150 * world.combo * scoreMul);
            world.score += pts;
            events.push({
              type: 'pickup',
              x: c.x,
              y: c.y,
              value: pts,
              kind: 'nautilus',
              label: `Altın Kabuk +${pts}`,
            });
          }
          p.surgeEnergy = 100;
        } else if (c.kind === 'fish') {
          const fishDef = getFishSpecies(c.fishSpeciesId ?? 'sardine');
          const pts = Math.round(fishDef.scoreValue * world.combo * scoreMul);
          world.score += pts;
          p.surgeEnergy = Math.min(100, p.surgeEnergy + 10);
          events.push({
            type: 'fish_catch',
            x: c.x,
            y: c.y,
            value: pts,
            kind: 'fish',
            fishSpeciesId: fishDef.id,
            label: `${fishDef.name} +${pts}`,
          });
        } else {
          world.pearlStreak = Math.min(10, world.pearlStreak + 1);
          world.pearlStreakTimer = 2.6;
          const pts = Math.round(25 * world.combo * scoreMul);
          world.score += pts;
          p.surgeEnergy = Math.min(100, p.surgeEnergy + 12);
          events.push({
            type: 'pickup',
            x: c.x,
            y: c.y,
            value: pts,
            intensity: world.pearlStreak,
            kind: 'pearl',
            label: `+${pts}`,
          });
        }
      }
    }
  }

  // Step hydrothermal vents & volcanic thermal plumes (super-speed upward jet propulsion!)
  stepThermalVents(world, events, dt, isTitleDemo);

  // Step shore swimmers (always alive — flee onto beach when shark approaches their island!)
  stepSwimmers(world, events, dt);

  // Step hazards & escalating fishing fleet (only during live play)
  if (!isTitleDemo) {
    stepHazards(world, events, dt);
    stepFishingVessels(world, events, dt);
  }

  // Track northward progress & record explored ocean breadcrumbs for cloud fog-of-war
  const northDist = Math.max(0, -p.y);
  if (northDist > world.maxNorthDistance) {
    world.maxNorthDistance = northDist;
  }
  const lastExplored = world.exploredPoints[world.exploredPoints.length - 1];
  if (!lastExplored || Math.hypot(p.x - lastExplored.x, p.y - lastExplored.y) >= 120) {
    world.exploredPoints.push({ x: p.x, y: p.y, radius: 245 });
    if (world.exploredPoints.length > 260) {
      world.exploredPoints.shift();
    }
  }
  generateArchipelagoAhead(world, p.y - 2400);

  // Prune far-behind entities (> 1700px south of player) so memory stays bounded
  const cullSouthY = p.y + 1700;
  if (world.gyres.length > 24) {
    world.gyres = world.gyres.filter((g) => g.y < cullSouthY || g.id === p.gyreId);
    const activeGyreIds = new Set(world.gyres.map((g) => g.id));
    world.collectibles = world.collectibles.filter((c) => !c.collected && c.y < cullSouthY);
    world.hazards = world.hazards.filter((h) => h.alive && h.y < cullSouthY);
    world.vessels = world.vessels.filter((v) => v.alive && v.y < cullSouthY);
    world.swimmers = world.swimmers.filter((s) => activeGyreIds.has(s.gyreId));
    world.vents = world.vents.filter((v) => v.y < cullSouthY + 350);
  }

  return events;
}

export function isPointRevealed(world: WorldState, x: number, y: number): boolean {
  const p = world.player;
  if (Math.hypot(p.x - x, p.y - y) <= 270) return true;
  for (let i = 0; i < world.exploredPoints.length; i++) {
    const ep = world.exploredPoints[i];
    if (Math.hypot(ep.x - x, ep.y - y) <= ep.radius) return true;
  }
  return false;
}

export function getVoyageProgress(world: WorldState): number {
  // Smooth 0..100 expedition gauge spanning Zone 1 (0-33%), Zone 2 (33-66%), Zone 3 (66-100%)
  const islandPct = (world.islandsCharted / 16) * 75;
  const distPct = Math.min(25, (world.maxNorthDistance / 5600) * 25);
  return Math.max(0, Math.min(100, Math.round(islandPct + distPct)));
}

export function buildExpeditionMapData(world: WorldState): ExpeditionMapData {
  const gyres = world.gyres.map((g) => ({
    id: g.id,
    kind: g.kind,
    x: g.x,
    y: g.y,
    visited: g.visited,
    revealed: g.visited || isPointRevealed(world, g.x, g.y),
  }));

  // Also include historical visited islands that were pruned from live gyres (with real biome kind!)
  const presentIds = new Set(gyres.map((g) => g.id));
  for (let i = 0; i < world.visitedRoute.length; i++) {
    const r = world.visitedRoute[i];
    if (!presentIds.has(r.gyreId)) {
      gyres.push({
        id: r.gyreId,
        kind: r.kind ?? 'atoll',
        x: r.x,
        y: r.y,
        visited: true,
        revealed: true,
      });
    }
  }

  // Include revealed hydrothermal vents, nearby fishing vessels, and deep-sea mini-bosses on chart
  const markers: ExpeditionMapData['markers'] = [];
  for (let i = 0; i < world.vents.length; i++) {
    const v = world.vents[i];
    if (isPointRevealed(world, v.x, v.y)) {
      markers.push({ id: v.id, kind: 'vent', x: v.x, y: v.y });
    }
  }
  for (let i = 0; i < world.vessels.length; i++) {
    const v = world.vessels[i];
    if (v.alive && isPointRevealed(world, v.x, v.y)) {
      markers.push({ id: v.id, kind: 'vessel', subKind: v.tier, x: v.x, y: v.y });
    }
  }
  for (let i = 0; i < world.hazards.length; i++) {
    const h = world.hazards[i];
    if (h.alive && h.isBoss && isPointRevealed(world, h.x, h.y)) {
      markers.push({ id: h.id, kind: 'boss', subKind: h.kind, x: h.x, y: h.y });
    }
  }

  // Ensure every visited route node also contributes a permanent clearing so past voyage never re-fogs
  const explored = world.exploredPoints.slice();
  for (let i = 0; i < world.visitedRoute.length; i++) {
    const r = world.visitedRoute[i];
    explored.push({ x: r.x, y: r.y, radius: 360 });
  }

  return {
    playerX: world.player.x,
    playerY: world.player.y,
    playerHeading: world.player.heading,
    playerMode: world.player.mode,
    gyres,
    markers,
    route: world.visitedRoute.slice(),
    explored,
    islandsCharted: world.islandsCharted,
    maxNorthMeters: Math.round(world.maxNorthDistance / 4),
    zoneIndex: world.zone.index,
    zoneName: world.zone.name,
    discoveryPercent: getVoyageProgress(world),
  };
}

export function getNearbyBoss(world: WorldState): OceanHazard | null {
  const p = world.player;
  let closest: OceanHazard | null = null;
  let bestDist = 680;
  for (let i = 0; i < world.hazards.length; i++) {
    const h = world.hazards[i];
    if (!h.alive || (h.kind !== 'giant_squid' && h.kind !== 'mako_boss')) continue;
    const d = Math.hypot(h.x - p.x, h.y - p.y);
    if (d < bestDist) {
      bestDist = d;
      closest = h;
    }
  }
  return closest;
}

export function getNearbyVessel(world: WorldState): FishingVessel | null {
  const p = world.player;
  let closest: FishingVessel | null = null;
  let bestDist = 520;
  for (let i = 0; i < world.vessels.length; i++) {
    const v = world.vessels[i];
    if (!v.alive) continue;
    const d = Math.hypot(v.x - p.x, v.y - p.y);
    if (d < bestDist) {
      bestDist = d;
      closest = v;
    }
  }
  return closest;
}

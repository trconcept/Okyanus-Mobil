export type TrophyTier = 'bronze' | 'silver' | 'gold' | 'legendary';

export type LifetimeStatKey =
  | 'totalOrbitsMade'
  | 'bestVortexChain'
  | 'totalVortexEscapes'
  | 'bossEncounters'
  | 'bossesEvaded'
  | 'totalPearlsCollected'
  | 'uniqueFishDiscovered'
  | 'shipsEvaded'
  | 'volcanicIslandsCharted'
  | 'glacialIslandsCharted'
  | 'maxNorthMeters'
  | 'bestScore';

export interface LifetimeStats {
  totalOrbitsMade: number;
  bestVortexChain: number;
  totalVortexEscapes: number;
  bossEncounters: number;
  bossesEvaded: number;
  totalPearlsCollected: number;
  uniqueFishDiscovered: number;
  shipsEvaded: number;
  volcanicIslandsCharted: number;
  glacialIslandsCharted: number;
  maxNorthMeters: number;
  bestScore: number;
}

export interface TrophyDefinition {
  id: string;
  title: string;
  description: string;
  tier: TrophyTier;
  tierLabel: string;
  statKey: LifetimeStatKey;
  target: number;
  unitLabel: string;
  pearlReward: number;
}

export interface TrophyState {
  stats: LifetimeStats;
  unlockedIds: string[];
  unlockedDates: Record<string, string>;
}

export interface LifetimeStatDeltas {
  orbitsMade?: number;
  vortexChain?: number;
  vortexEscapes?: number;
  bossEncounters?: number;
  bossesEvaded?: number;
  pearlsCollected?: number;
  uniqueFishDiscovered?: number;
  shipsEvaded?: number;
  volcanicIslandsCharted?: number;
  glacialIslandsCharted?: number;
  maxNorthMeters?: number;
  bestScore?: number;
}

export const TROPHY_STORAGE_KEY = 'okyanus_yorungesi_trophies_v1';

export const TROPHY_DEFINITIONS: TrophyDefinition[] = [
  {
    id: 'orbit_voyager',
    title: 'Yörünge Gezgini',
    description: 'Okyanus adaları ve akıntılar etrafında toplam 15 yörünge yakala.',
    tier: 'bronze',
    tierLabel: 'Bronz Kupa',
    statKey: 'totalOrbitsMade',
    target: 15,
    unitLabel: 'Yörünge',
    pearlReward: 8,
  },
  {
    id: 'orbit_master',
    title: 'Okyanus Uydusu',
    description: 'Tüm seferler boyunca toplam 60 yörünge tamamla.',
    tier: 'gold',
    tierLabel: 'Altın Kupa',
    statKey: 'totalOrbitsMade',
    target: 60,
    unitLabel: 'Yörünge',
    pearlReward: 20,
  },
  {
    id: 'vortex_dancer',
    title: 'Girdap Dansçısı',
    description: 'Tek seferde 3 veya daha yüksek girdap / kombo zinciri yakala.',
    tier: 'silver',
    tierLabel: 'Gümüş Kupa',
    statKey: 'bestVortexChain',
    target: 3,
    unitLabel: 'Zincir',
    pearlReward: 12,
  },
  {
    id: 'epic_vortex_chain',
    title: 'Epik Anafor Zinciri',
    description: 'Tek seferde 6x kombo / girdap zincirine ulaşarak okyanusa hükmet.',
    tier: 'legendary',
    tierLabel: 'Efsanevi Kupa',
    statKey: 'bestVortexChain',
    target: 6,
    unitLabel: 'Zincir',
    pearlReward: 30,
  },
  {
    id: 'deep_witness',
    title: 'Derinlik Tanığı',
    description: 'Derin sularda 2 nadir mini boss (Dev Mürekkep Balığı veya Camgöz) ile karşılaş.',
    tier: 'silver',
    tierLabel: 'Gümüş Kupa',
    statKey: 'bossEncounters',
    target: 2,
    unitLabel: 'Karşılaşma',
    pearlReward: 14,
  },
  {
    id: 'abyss_survivor',
    title: 'Abisal Kurtulan',
    description: 'Derin su mini boss avcılarından toplam 3 kez başarıyla kaç.',
    tier: 'gold',
    tierLabel: 'Altın Kupa',
    statKey: 'bossesEvaded',
    target: 3,
    unitLabel: 'Kaçış',
    pearlReward: 24,
  },
  {
    id: 'net_breaker',
    title: 'Filo Kaçakçısı',
    description: 'Olta, ağ, zıpkın ve trol balıkçı gemilerinden toplam 5 kez sıyrıl.',
    tier: 'silver',
    tierLabel: 'Gümüş Kupa',
    statKey: 'shipsEvaded',
    target: 5,
    unitLabel: 'Gemi',
    pearlReward: 15,
  },
  {
    id: 'fire_and_ice_lava',
    title: 'Volkan Kaşifi',
    description: 'Aktif volkanik adaların yörüngesine 3 kez girip sıcak akıntıyı aş.',
    tier: 'silver',
    tierLabel: 'Gümüş Kupa',
    statKey: 'volcanicIslandsCharted',
    target: 3,
    unitLabel: 'Volkan Adası',
    pearlReward: 16,
  },
  {
    id: 'fire_and_ice_glacier',
    title: 'Buzul Kaptanı',
    description: 'Kutup buzul adalarının soğuk akıntılarında 3 yörünge keşfet.',
    tier: 'silver',
    tierLabel: 'Gümüş Kupa',
    statKey: 'glacialIslandsCharted',
    target: 3,
    unitLabel: 'Buzul Adası',
    pearlReward: 16,
  },
  {
    id: 'marine_collector',
    title: 'Okyanus Koleksiyoncusu',
    description: 'Balık envanterinde 5 farklı nadir okyanus balık türünü keşfet.',
    tier: 'gold',
    tierLabel: 'Altın Kupa',
    statKey: 'uniqueFishDiscovered',
    target: 5,
    unitLabel: 'Balık Türü',
    pearlReward: 22,
  },
];

export function createDefaultLifetimeStats(): LifetimeStats {
  return {
    totalOrbitsMade: 0,
    bestVortexChain: 0,
    totalVortexEscapes: 0,
    bossEncounters: 0,
    bossesEvaded: 0,
    totalPearlsCollected: 0,
    uniqueFishDiscovered: 0,
    shipsEvaded: 0,
    volcanicIslandsCharted: 0,
    glacialIslandsCharted: 0,
    maxNorthMeters: 0,
    bestScore: 0,
  };
}

export function createDefaultTrophyState(): TrophyState {
  return {
    stats: createDefaultLifetimeStats(),
    unlockedIds: [],
    unlockedDates: {},
  };
}

export function applyLifetimeStatDeltas(
  current: TrophyState,
  deltas: LifetimeStatDeltas,
  dateLabel = ''
): { state: TrophyState; newlyUnlocked: TrophyDefinition[]; bonusPearls: number } {
  const s = current.stats;
  const nextStats: LifetimeStats = {
    totalOrbitsMade: s.totalOrbitsMade + Math.max(0, Math.round(deltas.orbitsMade ?? 0)),
    bestVortexChain: Math.max(s.bestVortexChain, Math.round(deltas.vortexChain ?? 0)),
    totalVortexEscapes: s.totalVortexEscapes + Math.max(0, Math.round(deltas.vortexEscapes ?? 0)),
    bossEncounters: s.bossEncounters + Math.max(0, Math.round(deltas.bossEncounters ?? 0)),
    bossesEvaded: s.bossesEvaded + Math.max(0, Math.round(deltas.bossesEvaded ?? 0)),
    totalPearlsCollected: s.totalPearlsCollected + Math.max(0, Math.round(deltas.pearlsCollected ?? 0)),
    uniqueFishDiscovered: Math.max(
      s.uniqueFishDiscovered,
      Math.round(deltas.uniqueFishDiscovered ?? 0)
    ),
    shipsEvaded: s.shipsEvaded + Math.max(0, Math.round(deltas.shipsEvaded ?? 0)),
    volcanicIslandsCharted:
      s.volcanicIslandsCharted + Math.max(0, Math.round(deltas.volcanicIslandsCharted ?? 0)),
    glacialIslandsCharted:
      s.glacialIslandsCharted + Math.max(0, Math.round(deltas.glacialIslandsCharted ?? 0)),
    maxNorthMeters: Math.max(s.maxNorthMeters, Math.round(deltas.maxNorthMeters ?? 0)),
    bestScore: Math.max(s.bestScore, Math.round(deltas.bestScore ?? 0)),
  };

  const unlockedSet = new Set<string>(current.unlockedIds);
  const nextDates = { ...current.unlockedDates };
  const newlyUnlocked: TrophyDefinition[] = [];
  let bonusPearls = 0;

  for (const def of TROPHY_DEFINITIONS) {
    if (unlockedSet.has(def.id)) continue;
    if (nextStats[def.statKey] >= def.target) {
      unlockedSet.add(def.id);
      if (dateLabel) nextDates[def.id] = dateLabel;
      newlyUnlocked.push(def);
      bonusPearls += def.pearlReward;
    }
  }

  return {
    state: {
      stats: nextStats,
      unlockedIds: Array.from(unlockedSet),
      unlockedDates: nextDates,
    },
    newlyUnlocked,
    bonusPearls,
  };
}

export function applyTrophyDemoSeed(state: TrophyState): TrophyState {
  const { state: seeded } = applyLifetimeStatDeltas(
    state,
    {
      orbitsMade: 24,
      vortexChain: 5,
      vortexEscapes: 8,
      bossEncounters: 3,
      bossesEvaded: 2,
      pearlsCollected: 48,
      uniqueFishDiscovered: 7,
      shipsEvaded: 6,
      volcanicIslandsCharted: 3,
      glacialIslandsCharted: 2,
      maxNorthMeters: 620,
      bestScore: 1840,
    },
    '15 Aralık 2026'
  );
  return seeded;
}

export function loadTrophyState(demoSeed = false): TrophyState {
  let state = createDefaultTrophyState();
  try {
    const raw = window.localStorage.getItem(TROPHY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TrophyState>;
      const base = createDefaultLifetimeStats();
      if (parsed.stats && typeof parsed.stats === 'object') {
        for (const key of Object.keys(base) as LifetimeStatKey[]) {
          base[key] = Math.max(0, Math.round(Number(parsed.stats[key]) || 0));
        }
      }
      state = {
        stats: base,
        unlockedIds: Array.isArray(parsed.unlockedIds)
          ? parsed.unlockedIds.filter((id): id is string => typeof id === 'string')
          : [],
        unlockedDates:
          parsed.unlockedDates && typeof parsed.unlockedDates === 'object'
            ? { ...parsed.unlockedDates }
            : {},
      };
    }
  } catch {
    // ignore storage read errors
  }

  if (demoSeed) {
    state = applyTrophyDemoSeed(state);
  }
  return state;
}

export function saveTrophyState(state: TrophyState): void {
  try {
    window.localStorage.setItem(TROPHY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

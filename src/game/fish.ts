export type FishSpeciesId =
  | 'sardine'
  | 'clownfish'
  | 'mackerel'
  | 'lanternfish'
  | 'lava_blenny'
  | 'arctic_cod'
  | 'golden_dorado'
  | 'abyssal_oarfish';

export type FishRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type FishBuffId = 'swift_current' | 'glacial_shield' | 'volcanic_surge' | 'pearl_magnet';

export interface FishSpeciesDefinition {
  id: FishSpeciesId;
  name: string;
  rarity: FishRarity;
  rarityLabel: string;
  habitat: string;
  description: string;
  pearlValue: number;
  scoreValue: number;
  bodyColor: string;
  accentColor: string;
  finColor: string;
  glowColor?: string;
  sizeScale: number;
}

export interface FishCraftRecipe {
  id: FishBuffId;
  name: string;
  description: string;
  effectLabel: string;
  costType: 'any_common' | 'specific';
  requiredSpeciesId?: FishSpeciesId;
  requiredCount: number;
  accentColor: string;
}

export interface FishSpeciesRecord {
  discovered: boolean;
  caughtTotal: number;
  inInventory: number;
}

export interface ActiveFishBuffs {
  shieldCharges: number; // absorbs 1 hit without losing vitality
  swiftCurrentRuns: number; // +18% launch & glide speed for current/next run
  volcanicSurgeRuns: number; // +60% surge recharge + starts at 100%
  pearlMagnetRuns: number; // wider pickup magnet + +25% bonus score
}

export interface FishInventoryState {
  species: Record<FishSpeciesId, FishSpeciesRecord>;
  activeBuffs: ActiveFishBuffs;
  totalFishCaught: number;
  totalPearlsTraded: number;
  totalBuffsCrafted: number;
}

export const FISH_STORAGE_KEY = 'okyanus_yorungesi_fish_v1';

export const FISH_SPECIES: FishSpeciesDefinition[] = [
  {
    id: 'sardine',
    name: 'Gümüş Sardalya',
    rarity: 'common',
    rarityLabel: 'Yaygın',
    habitat: 'Mercan Resifi',
    description: 'Sığ güneşli sularda sürüler halinde süzülen parlak gümüş pullu kıyı balığı.',
    pearlValue: 2,
    scoreValue: 18,
    bodyColor: '#c8e9f5',
    accentColor: '#ffffff',
    finColor: '#7ebad1',
    sizeScale: 1.0,
  },
  {
    id: 'clownfish',
    name: 'Palyaço Balığı',
    rarity: 'common',
    rarityLabel: 'Yaygın',
    habitat: 'Mercan Adaları',
    description: 'Mercan anemonları arasında hızla kıvrılan canlı turuncu ve beyaz bantlı resif balığı.',
    pearlValue: 3,
    scoreValue: 24,
    bodyColor: '#f57d3b',
    accentColor: '#fff8ef',
    finColor: '#2a221d',
    sizeScale: 0.96,
  },
  {
    id: 'mackerel',
    name: 'Kral Uskumru',
    rarity: 'uncommon',
    rarityLabel: 'Sıradışı',
    habitat: 'Akıntı Kuşağı',
    description: 'Açık okyanus akıntılarında yüksek hızla yüzen zümrüt-çelik çizgili pelajik balık.',
    pearlValue: 4,
    scoreValue: 34,
    bodyColor: '#3a91a8',
    accentColor: '#8ef0e4',
    finColor: '#1d4f63',
    sizeScale: 1.12,
  },
  {
    id: 'lava_blenny',
    name: 'Lav Kayabalığı',
    rarity: 'rare',
    rarityLabel: 'Nadir',
    habitat: 'Volkanik Adalar',
    description: 'Sıcak volkanik resiflerin çevresinde yaşayan, kor turuncusu yüzgeçli bazalt balığı.',
    pearlValue: 8,
    scoreValue: 55,
    bodyColor: '#3d2424',
    accentColor: '#ff963c',
    finColor: '#ff642e',
    glowColor: 'rgba(255, 134, 62, 0.5)',
    sizeScale: 1.08,
  },
  {
    id: 'arctic_cod',
    name: 'Buzul Morinası',
    rarity: 'rare',
    rarityLabel: 'Nadir',
    habitat: 'Buzul Bölgeleri',
    description: 'Soğuk kutup akıntılarına dayanıklı, buz mavisi pullu ve kristal sırt yüzgeçli balık.',
    pearlValue: 8,
    scoreValue: 55,
    bodyColor: '#8cd8eb',
    accentColor: '#eefcff',
    finColor: '#489bb8',
    glowColor: 'rgba(156, 238, 255, 0.45)',
    sizeScale: 1.14,
  },
  {
    id: 'lanternfish',
    name: 'Fener Balığı',
    rarity: 'rare',
    rarityLabel: 'Nadir',
    habitat: 'Alacakaranlık Koyu',
    description: 'Derin alacakaranlık sularında biyolüminesan yan benekleriyle parlayan gece avcısı.',
    pearlValue: 9,
    scoreValue: 62,
    bodyColor: '#24346b',
    accentColor: '#6bf6ff',
    finColor: '#3d5ea8',
    glowColor: 'rgba(104, 245, 255, 0.55)',
    sizeScale: 1.05,
  },
  {
    id: 'golden_dorado',
    name: 'Altın Mahi-Mahi',
    rarity: 'epic',
    rarityLabel: 'Epik',
    habitat: 'Açık Pelajik Sular',
    description: 'Güneş ışığını altın ve zümrüt yansımalarla kıran nadir okyanus yırtıcısı.',
    pearlValue: 15,
    scoreValue: 95,
    bodyColor: '#eab844',
    accentColor: '#7ce8c8',
    finColor: '#b8761c',
    glowColor: 'rgba(248, 206, 102, 0.52)',
    sizeScale: 1.24,
  },
  {
    id: 'abyssal_oarfish',
    name: 'Abisal Kurdele Balığı',
    rarity: 'legendary',
    rarityLabel: 'Efsanevi',
    habitat: 'Derin Çukurlar',
    description: 'Kızıl taçlı ve gümüş şeritli efsanevi derin deniz balığı; yalnızca cesur kaşifler görür.',
    pearlValue: 25,
    scoreValue: 160,
    bodyColor: '#d9ecff',
    accentColor: '#ff6464',
    finColor: '#e8485a',
    glowColor: 'rgba(255, 122, 134, 0.52)',
    sizeScale: 1.32,
  },
];

export const FISH_CRAFT_RECIPES: FishCraftRecipe[] = [
  {
    id: 'swift_current',
    name: 'Hız Akımı Besini',
    description: 'Fırlatma ve süzülme hızını artırarak uzun ada atlayışlarını kolaylaştırır.',
    effectLabel: '+%18 Fırlatma & Süzülme Hızı',
    costType: 'any_common',
    requiredCount: 2,
    accentColor: '#6de3ee',
  },
  {
    id: 'glacial_shield',
    name: 'Buzul Zırhı Özü',
    description: 'Köpekbalığını bir çarpma, ağ veya zıpkın darbesinden tamamen koruyan buz kalkanı ekler.',
    effectLabel: '+1 Koruyucu Zırh Kalkanı',
    costType: 'specific',
    requiredSpeciesId: 'arctic_cod',
    requiredCount: 1,
    accentColor: '#aef2ff',
  },
  {
    id: 'volcanic_surge',
    name: 'Volkanik Atılım Özütü',
    description: 'Atılım enerjisinin çok daha hızlı dolmasını sağlar ve enerji çubuğunu anında doldurur.',
    effectLabel: '+%60 Atılım Yenilenmesi',
    costType: 'specific',
    requiredSpeciesId: 'lava_blenny',
    requiredCount: 1,
    accentColor: '#ffae42',
  },
  {
    id: 'pearl_magnet',
    name: 'Altın Çekim Yemleri',
    description: 'Yakındaki inci ve balıkları daha geniş alandan çeker, toplanan puanları +%25 artırır.',
    effectLabel: 'Geniş Mıknatıs · +%25 Skor',
    costType: 'specific',
    requiredSpeciesId: 'lanternfish',
    requiredCount: 1,
    accentColor: '#f3d997',
  },
];

const FISH_MAP = new Map<FishSpeciesId, FishSpeciesDefinition>(
  FISH_SPECIES.map((f) => [f.id, f])
);

export function getFishSpecies(id: FishSpeciesId | string | undefined): FishSpeciesDefinition {
  if (id && FISH_MAP.has(id as FishSpeciesId)) {
    return FISH_MAP.get(id as FishSpeciesId)!;
  }
  return FISH_SPECIES[0];
}

export function createDefaultFishInventory(): FishInventoryState {
  const species = {} as Record<FishSpeciesId, FishSpeciesRecord>;
  for (const f of FISH_SPECIES) {
    species[f.id] = { discovered: false, caughtTotal: 0, inInventory: 0 };
  }
  return {
    species,
    activeBuffs: {
      shieldCharges: 0,
      swiftCurrentRuns: 0,
      volcanicSurgeRuns: 0,
      pearlMagnetRuns: 0,
    },
    totalFishCaught: 0,
    totalPearlsTraded: 0,
    totalBuffsCrafted: 0,
  };
}

export function getDiscoveredFishCount(inv: FishInventoryState): number {
  let count = 0;
  for (const f of FISH_SPECIES) {
    if (inv.species[f.id]?.discovered) count++;
  }
  return count;
}

export function getTotalFishInStock(inv: FishInventoryState): number {
  let total = 0;
  for (const f of FISH_SPECIES) {
    total += inv.species[f.id]?.inInventory ?? 0;
  }
  return total;
}

export function recordFishCatch(
  inv: FishInventoryState,
  speciesId: FishSpeciesId
): { state: FishInventoryState; newlyDiscovered: boolean; def: FishSpeciesDefinition } {
  const def = getFishSpecies(speciesId);
  const prev = inv.species[def.id] ?? { discovered: false, caughtTotal: 0, inInventory: 0 };
  const newlyDiscovered = !prev.discovered;
  return {
    state: {
      ...inv,
      totalFishCaught: inv.totalFishCaught + 1,
      species: {
        ...inv.species,
        [def.id]: {
          discovered: true,
          caughtTotal: prev.caughtTotal + 1,
          inInventory: prev.inInventory + 1,
        },
      },
    },
    newlyDiscovered,
    def,
  };
}

export function tradeFishForPearls(
  inv: FishInventoryState,
  speciesId: FishSpeciesId,
  quantity = 1
): { state: FishInventoryState; pearlsEarned: number; tradedCount: number } {
  const def = getFishSpecies(speciesId);
  const rec = inv.species[def.id];
  if (!rec || rec.inInventory <= 0 || quantity <= 0) {
    return { state: inv, pearlsEarned: 0, tradedCount: 0 };
  }
  const tradedCount = Math.min(rec.inInventory, Math.floor(quantity));
  const pearlsEarned = tradedCount * def.pearlValue;
  return {
    state: {
      ...inv,
      totalPearlsTraded: inv.totalPearlsTraded + pearlsEarned,
      species: {
        ...inv.species,
        [def.id]: {
          ...rec,
          inInventory: rec.inInventory - tradedCount,
        },
      },
    },
    pearlsEarned,
    tradedCount,
  };
}

export function canCraftFishBuff(inv: FishInventoryState, recipe: FishCraftRecipe): boolean {
  if (recipe.costType === 'any_common') {
    const commonStock =
      (inv.species.sardine?.inInventory ?? 0) +
      (inv.species.clownfish?.inInventory ?? 0) +
      (inv.species.mackerel?.inInventory ?? 0);
    return commonStock >= recipe.requiredCount;
  }
  if (!recipe.requiredSpeciesId) return false;
  return (inv.species[recipe.requiredSpeciesId]?.inInventory ?? 0) >= recipe.requiredCount;
}

export function craftFishBuff(
  inv: FishInventoryState,
  buffId: FishBuffId
): { state: FishInventoryState; crafted: boolean; recipe: FishCraftRecipe | null } {
  const recipe = FISH_CRAFT_RECIPES.find((r) => r.id === buffId) ?? null;
  if (!recipe || !canCraftFishBuff(inv, recipe)) {
    return { state: inv, crafted: false, recipe };
  }

  const nextSpecies: Record<FishSpeciesId, FishSpeciesRecord> = { ...inv.species };
  if (recipe.costType === 'any_common') {
    let remaining = recipe.requiredCount;
    const order: FishSpeciesId[] = ['sardine', 'clownfish', 'mackerel'];
    for (const id of order) {
      if (remaining <= 0) break;
      const cur = nextSpecies[id];
      const take = Math.min(cur.inInventory, remaining);
      if (take > 0) {
        nextSpecies[id] = { ...cur, inInventory: cur.inInventory - take };
        remaining -= take;
      }
    }
  } else if (recipe.requiredSpeciesId) {
    const cur = nextSpecies[recipe.requiredSpeciesId];
    nextSpecies[recipe.requiredSpeciesId] = {
      ...cur,
      inInventory: Math.max(0, cur.inInventory - recipe.requiredCount),
    };
  }

  const nextBuffs: ActiveFishBuffs = { ...inv.activeBuffs };
  if (buffId === 'glacial_shield') {
    nextBuffs.shieldCharges = Math.min(3, nextBuffs.shieldCharges + 1);
  } else if (buffId === 'swift_current') {
    nextBuffs.swiftCurrentRuns = Math.min(3, nextBuffs.swiftCurrentRuns + 1);
  } else if (buffId === 'volcanic_surge') {
    nextBuffs.volcanicSurgeRuns = Math.min(3, nextBuffs.volcanicSurgeRuns + 1);
  } else if (buffId === 'pearl_magnet') {
    nextBuffs.pearlMagnetRuns = Math.min(3, nextBuffs.pearlMagnetRuns + 1);
  }

  return {
    state: {
      ...inv,
      species: nextSpecies,
      activeBuffs: nextBuffs,
      totalBuffsCrafted: inv.totalBuffsCrafted + 1,
    },
    crafted: true,
    recipe,
  };
}

export function pickFishSpeciesForContext(
  zoneIndex: number,
  gyreKind: string | null,
  rand01: number
): FishSpeciesId {
  if (gyreKind === 'volcanic') {
    if (rand01 < 0.58) return 'lava_blenny';
    if (rand01 < 0.85) return 'mackerel';
    return 'golden_dorado';
  }
  if (gyreKind === 'glacial') {
    if (rand01 < 0.62) return 'arctic_cod';
    if (rand01 < 0.88) return 'mackerel';
    return 'lanternfish';
  }
  if (zoneIndex >= 3) {
    if (rand01 < 0.36) return 'lanternfish';
    if (rand01 < 0.56) return 'abyssal_oarfish';
    if (rand01 < 0.78) return 'golden_dorado';
    return 'mackerel';
  }
  if (zoneIndex === 2) {
    if (rand01 < 0.42) return 'mackerel';
    if (rand01 < 0.62) return 'clownfish';
    if (rand01 < 0.78) return 'golden_dorado';
    if (rand01 < 0.9) return 'arctic_cod';
    return 'lava_blenny';
  }
  // Zone 1 sunlit coral reef
  if (rand01 < 0.54) return 'sardine';
  if (rand01 < 0.88) return 'clownfish';
  return 'mackerel';
}

export function applyFishDemoSeed(inv: FishInventoryState): FishInventoryState {
  const next: FishInventoryState = {
    ...createDefaultFishInventory(),
    ...inv,
    species: { ...inv.species },
    activeBuffs: { ...inv.activeBuffs },
  };
  next.species.sardine = { discovered: true, caughtTotal: 11, inInventory: 4 };
  next.species.clownfish = { discovered: true, caughtTotal: 7, inInventory: 3 };
  next.species.mackerel = { discovered: true, caughtTotal: 5, inInventory: 2 };
  next.species.lava_blenny = { discovered: true, caughtTotal: 3, inInventory: 2 };
  next.species.arctic_cod = { discovered: true, caughtTotal: 3, inInventory: 2 };
  next.species.lanternfish = { discovered: true, caughtTotal: 2, inInventory: 1 };
  next.species.golden_dorado = { discovered: true, caughtTotal: 1, inInventory: 1 };
  next.totalFishCaught = Math.max(next.totalFishCaught, 32);
  return next;
}

export function loadFishInventory(demoSeed = false): FishInventoryState {
  let state = createDefaultFishInventory();
  try {
    const raw = window.localStorage.getItem(FISH_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<FishInventoryState>;
      const mergedSpecies = { ...state.species };
      if (parsed.species && typeof parsed.species === 'object') {
        for (const f of FISH_SPECIES) {
          const item = (parsed.species as Record<string, Partial<FishSpeciesRecord>>)[f.id];
          if (item) {
            mergedSpecies[f.id] = {
              discovered: Boolean(item.discovered),
              caughtTotal: Math.max(0, Math.round(Number(item.caughtTotal) || 0)),
              inInventory: Math.max(0, Math.round(Number(item.inInventory) || 0)),
            };
          }
        }
      }
      state = {
        species: mergedSpecies,
        activeBuffs: {
          shieldCharges: Math.max(0, Math.min(3, Math.round(Number(parsed.activeBuffs?.shieldCharges) || 0))),
          swiftCurrentRuns: Math.max(0, Math.min(3, Math.round(Number(parsed.activeBuffs?.swiftCurrentRuns) || 0))),
          volcanicSurgeRuns: Math.max(0, Math.min(3, Math.round(Number(parsed.activeBuffs?.volcanicSurgeRuns) || 0))),
          pearlMagnetRuns: Math.max(0, Math.min(3, Math.round(Number(parsed.activeBuffs?.pearlMagnetRuns) || 0))),
        },
        totalFishCaught: Math.max(0, Math.round(Number(parsed.totalFishCaught) || 0)),
        totalPearlsTraded: Math.max(0, Math.round(Number(parsed.totalPearlsTraded) || 0)),
        totalBuffsCrafted: Math.max(0, Math.round(Number(parsed.totalBuffsCrafted) || 0)),
      };
    }
  } catch {
    // ignore storage errors
  }

  if (demoSeed) {
    state = applyFishDemoSeed(state);
  }
  return state;
}

export function saveFishInventory(state: FishInventoryState): void {
  try {
    window.localStorage.setItem(FISH_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

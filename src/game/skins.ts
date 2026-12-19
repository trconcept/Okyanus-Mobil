export type SharkSkinId =
  | 'pelagic_white'
  | 'coral_reef'
  | 'tiger_amber'
  | 'arctic_slate'
  | 'neon_mako'
  | 'ancient_relic'
  | 'abyssal_kraken'
  | 'volcanic_thermal'
  | 'biolum_empress'
  | 'golden_leviathan';

export type SharkSkinCategory = 'palette' | 'rare';

export type SharkPatternKind =
  | 'classic'
  | 'coral_tips'
  | 'tiger_stripes'
  | 'arctic_frost'
  | 'neon_circuit'
  | 'ancient_runes'
  | 'abyssal_bio'
  | 'volcanic_magma'
  | 'biolum_constellation'
  | 'golden_crown';

export type UnlockMetric =
  | 'none'
  | 'pearls'
  | 'islands'
  | 'boss_evades'
  | 'best_score'
  | 'thermal_vents'
  | 'daily_quests';

export interface SharkSkinPalette {
  bodyDark: string;
  bodyMid: string;
  bodyLight: string;
  pectoralFin: string;
  pelvicFin: string;
  tailFin: string;
  dorsalFin: string;
  dorsalTrim: string;
  bellyHighlight: string;
  gillColor: string;
  eyeColor: string;
  outline: string;
  accent: string;
  accentGlow?: string;
  wakeTint: string;
  surgeTint: string;
  swatches: [string, string, string];
}

export interface SharkSkinDefinition {
  id: SharkSkinId;
  name: string;
  category: SharkSkinCategory;
  rarityLabel: string;
  description: string;
  pattern: SharkPatternKind;
  unlockMetric: UnlockMetric;
  unlockTarget: number;
  unlockRequirementLabel: string;
  palette: SharkSkinPalette;
}

export interface SharkProfile {
  selectedSkinId: SharkSkinId;
  totalPearls: number;
  totalIslands: number;
  bossesEvaded: number;
  thermalVentsEntered: number;
  dailyMissionsCompleted: number;
  bestScore: number;
  unlockedSkinIds: SharkSkinId[];
}

export interface SkinUnlockProgress {
  unlocked: boolean;
  current: number;
  target: number;
  ratio: number;
  progressText: string;
}

export const SHARK_SKINS: SharkSkinDefinition[] = [
  {
    id: 'pelagic_white',
    name: 'Büyük Beyaz',
    category: 'palette',
    rarityLabel: 'Doğal Palet',
    description: 'Açık okyanusun klasik çelik mavisi sırtı ve gümüşi yan hatlarıyla dengeli görünüm.',
    pattern: 'classic',
    unlockMetric: 'none',
    unlockTarget: 0,
    unlockRequirementLabel: 'Başlangıçtan itibaren açık',
    palette: {
      bodyDark: '#365166',
      bodyMid: '#547791',
      bodyLight: '#84a7bd',
      pectoralFin: '#3d5a70',
      pelvicFin: '#354f63',
      tailFin: '#334d61',
      dorsalFin: '#243c4f',
      dorsalTrim: 'rgba(218, 244, 252, 0.55)',
      bellyHighlight: 'rgba(220, 240, 248, 0.35)',
      gillColor: 'rgba(14, 34, 48, 0.65)',
      eyeColor: '#091926',
      outline: 'rgba(6, 26, 40, 0.68)',
      accent: '#84a7bd',
      wakeTint: 'rgba(232, 248, 252, 0.38)',
      surgeTint: 'rgba(176, 246, 252, 0.56)',
      swatches: ['#365166', '#547791', '#b4d6e6'],
    },
  },
  {
    id: 'coral_reef',
    name: 'Mercan Yüzgeci',
    category: 'palette',
    rarityLabel: 'Doğal Palet',
    description: 'Sığ lagünlerin turkuaz tonlarını ve güneş gören altın uçlu yüzgeçleri taşır.',
    pattern: 'coral_tips',
    unlockMetric: 'none',
    unlockTarget: 0,
    unlockRequirementLabel: 'Başlangıçtan itibaren açık',
    palette: {
      bodyDark: '#195461',
      bodyMid: '#2a858d',
      bodyLight: '#6cc8c4',
      pectoralFin: '#1d6572',
      pelvicFin: '#175460',
      tailFin: '#185966',
      dorsalFin: '#134752',
      dorsalTrim: 'rgba(246, 214, 134, 0.72)',
      bellyHighlight: 'rgba(224, 252, 248, 0.38)',
      gillColor: 'rgba(9, 41, 48, 0.65)',
      eyeColor: '#072229',
      outline: 'rgba(6, 32, 40, 0.68)',
      accent: '#f0cb78',
      wakeTint: 'rgba(196, 248, 244, 0.4)',
      surgeTint: 'rgba(148, 244, 232, 0.58)',
      swatches: ['#195461', '#2a858d', '#f0cb78'],
    },
  },
  {
    id: 'tiger_amber',
    name: 'Kaplan Köpekbalığı',
    category: 'palette',
    rarityLabel: 'Doğal Palet',
    description: 'Zeytin yeşili sırt boyunca uzanan doğal koyu kaplan şeritleriyle avcı kamuflajı.',
    pattern: 'tiger_stripes',
    unlockMetric: 'none',
    unlockTarget: 0,
    unlockRequirementLabel: 'Başlangıçtan itibaren açık',
    palette: {
      bodyDark: '#384a36',
      bodyMid: '#5c7253',
      bodyLight: '#97ab84',
      pectoralFin: '#3d513a',
      pelvicFin: '#334430',
      tailFin: '#354732',
      dorsalFin: '#253624',
      dorsalTrim: 'rgba(228, 235, 198, 0.5)',
      bellyHighlight: 'rgba(235, 242, 212, 0.3)',
      gillColor: 'rgba(20, 32, 18, 0.7)',
      eyeColor: '#121b10',
      outline: 'rgba(16, 28, 16, 0.72)',
      accent: '#233020',
      wakeTint: 'rgba(234, 246, 224, 0.36)',
      surgeTint: 'rgba(198, 238, 174, 0.54)',
      swatches: ['#384a36', '#5c7253', '#b8c9a1'],
    },
  },
  {
    id: 'arctic_slate',
    name: 'Kutup Buzulu',
    category: 'palette',
    rarityLabel: 'Doğal Palet',
    description: 'Soğuk kuzey akıntılarından ilham alan buz gümüşü ve berrak arduvaz paleti.',
    pattern: 'arctic_frost',
    unlockMetric: 'none',
    unlockTarget: 0,
    unlockRequirementLabel: 'Başlangıçtan itibaren açık',
    palette: {
      bodyDark: '#47617a',
      bodyMid: '#799db9',
      bodyLight: '#cfe5f4',
      pectoralFin: '#52708c',
      pelvicFin: '#46617a',
      tailFin: '#4a6884',
      dorsalFin: '#324a61',
      dorsalTrim: 'rgba(244, 252, 255, 0.8)',
      bellyHighlight: 'rgba(246, 252, 255, 0.5)',
      gillColor: 'rgba(25, 45, 66, 0.58)',
      eyeColor: '#0e2236',
      outline: 'rgba(16, 38, 58, 0.65)',
      accent: '#e6f7ff',
      wakeTint: 'rgba(226, 248, 255, 0.45)',
      surgeTint: 'rgba(180, 240, 255, 0.62)',
      swatches: ['#47617a', '#799db9', '#dff2fc'],
    },
  },
  {
    id: 'neon_mako',
    name: 'Neon Camgöz',
    category: 'rare',
    rarityLabel: 'Nadir Kostüm',
    description: 'Derin sularda parlayan biyolüminesan camgöz damarları ve ışıldayan turkuaz yüzgeç hatları.',
    pattern: 'neon_circuit',
    unlockMetric: 'pearls',
    unlockTarget: 12,
    unlockRequirementLabel: 'Toplam 12 İnci Topla',
    palette: {
      bodyDark: '#0b1936',
      bodyMid: '#15305e',
      bodyLight: '#21538a',
      pectoralFin: '#0f2347',
      pelvicFin: '#0c1d3d',
      tailFin: '#0e2042',
      dorsalFin: '#09152e',
      dorsalTrim: '#5ef7ff',
      bellyHighlight: 'rgba(94, 247, 255, 0.25)',
      gillColor: '#5ef7ff',
      eyeColor: '#76fbff',
      outline: 'rgba(84, 245, 255, 0.72)',
      accent: '#5ef7ff',
      accentGlow: 'rgba(72, 242, 255, 0.55)',
      wakeTint: 'rgba(94, 247, 255, 0.44)',
      surgeTint: 'rgba(116, 252, 255, 0.72)',
      swatches: ['#0b1936', '#1c4a82', '#5ef7ff'],
    },
  },
  {
    id: 'ancient_relic',
    name: 'Antik Kalıntı',
    category: 'rare',
    rarityLabel: 'Nadir Kostüm',
    description: 'Batık tapınak taşından esinlenen yosunlu bazalt gövde ve altın oyma okyanus rünleri.',
    pattern: 'ancient_runes',
    unlockMetric: 'islands',
    unlockTarget: 6,
    unlockRequirementLabel: 'Toplam 6 Ada Keşfet',
    palette: {
      bodyDark: '#233638',
      bodyMid: '#3a5758',
      bodyLight: '#60827d',
      pectoralFin: '#2a4244',
      pelvicFin: '#223638',
      tailFin: '#263c3e',
      dorsalFin: '#1b2c2e',
      dorsalTrim: '#f2ce74',
      bellyHighlight: 'rgba(242, 206, 116, 0.22)',
      gillColor: 'rgba(242, 206, 116, 0.78)',
      eyeColor: '#f7d87c',
      outline: 'rgba(14, 24, 26, 0.78)',
      accent: '#f2ce74',
      accentGlow: 'rgba(242, 206, 116, 0.36)',
      wakeTint: 'rgba(242, 224, 174, 0.38)',
      surgeTint: 'rgba(247, 214, 128, 0.62)',
      swatches: ['#233638', '#4b6e6c', '#f2ce74'],
    },
  },
  {
    id: 'abyssal_kraken',
    name: 'Abisal Avcı',
    category: 'rare',
    rarityLabel: 'Nadir Kostüm',
    description: 'Karanlık çukurların kızıl-obsidyen zırhı ve kor mercan biyolüminesan benekleri.',
    pattern: 'abyssal_bio',
    unlockMetric: 'boss_evades',
    unlockTarget: 1,
    unlockRequirementLabel: '1 Derin Su Mini Boss’undan Kaç',
    palette: {
      bodyDark: '#260f20',
      bodyMid: '#4e1d36',
      bodyLight: '#85334d',
      pectoralFin: '#331326',
      pelvicFin: '#270f1e',
      tailFin: '#2f1224',
      dorsalFin: '#1d0a16',
      dorsalTrim: '#ff966b',
      bellyHighlight: 'rgba(255, 168, 122, 0.24)',
      gillColor: '#ff966b',
      eyeColor: '#ffbe66',
      outline: 'rgba(18, 6, 14, 0.8)',
      accent: '#ff966b',
      accentGlow: 'rgba(255, 134, 92, 0.45)',
      wakeTint: 'rgba(255, 186, 150, 0.38)',
      surgeTint: 'rgba(255, 152, 108, 0.64)',
      swatches: ['#260f20', '#692742', '#ff966b'],
    },
  },
  {
    id: 'volcanic_thermal',
    name: 'Volkanik Termal',
    category: 'rare',
    rarityLabel: 'Keşif Ödülü',
    description: 'Derin deniz hidrotermal bacalarından doğan bazalt zırh ve akkor magma damarları.',
    pattern: 'volcanic_magma',
    unlockMetric: 'thermal_vents',
    unlockTarget: 2,
    unlockRequirementLabel: 'Keşif Görevi: 2 Termal Bacadan Fırlatıl',
    palette: {
      bodyDark: '#1c1518',
      bodyMid: '#362326',
      bodyLight: '#66342c',
      pectoralFin: '#24181b',
      pelvicFin: '#1d1316',
      tailFin: '#22171a',
      dorsalFin: '#140e10',
      dorsalTrim: '#ffae42',
      bellyHighlight: 'rgba(255, 168, 76, 0.28)',
      gillColor: '#ff8a3d',
      eyeColor: '#ffd452',
      outline: 'rgba(255, 132, 56, 0.72)',
      accent: '#ff9638',
      accentGlow: 'rgba(255, 126, 48, 0.55)',
      wakeTint: 'rgba(255, 178, 96, 0.48)',
      surgeTint: 'rgba(255, 214, 118, 0.78)',
      swatches: ['#1c1518', '#5e2c24', '#ff9e3d'],
    },
  },
  {
    id: 'biolum_empress',
    name: 'Biyolüminesan Kraliçe',
    category: 'rare',
    rarityLabel: 'Efsanevi Ödül',
    description: 'Gece yarısı okyanusunun safir pulları üzerinde parlayan takımyıldızı spor desenleri.',
    pattern: 'biolum_constellation',
    unlockMetric: 'daily_quests',
    unlockTarget: 3,
    unlockRequirementLabel: 'Keşif Görevi: 3 Günlük Görev Tamamla',
    palette: {
      bodyDark: '#111638',
      bodyMid: '#24316b',
      bodyLight: '#4968ad',
      pectoralFin: '#18204d',
      pelvicFin: '#131a42',
      tailFin: '#171f4a',
      dorsalFin: '#0d1230',
      dorsalTrim: '#98f5ff',
      bellyHighlight: 'rgba(196, 176, 255, 0.34)',
      gillColor: '#86f2ff',
      eyeColor: '#d9c4ff',
      outline: 'rgba(148, 240, 255, 0.75)',
      accent: '#b99cff',
      accentGlow: 'rgba(130, 232, 255, 0.55)',
      wakeTint: 'rgba(166, 232, 255, 0.48)',
      surgeTint: 'rgba(202, 178, 255, 0.76)',
      swatches: ['#111638', '#3c569c', '#9ef5ff'],
    },
  },
  {
    id: 'golden_leviathan',
    name: 'Altın Leviathan',
    category: 'rare',
    rarityLabel: 'Efsanevi Kostüm',
    description: 'Kraliyet laciverti pulları dövme deniz altını sırt tacıyla birleştiren efsanevi kostüm.',
    pattern: 'golden_crown',
    unlockMetric: 'best_score',
    unlockTarget: 1500,
    unlockRequirementLabel: '1.500 En İyi Skora Ulaş',
    palette: {
      bodyDark: '#123854',
      bodyMid: '#1f5d80',
      bodyLight: '#d8ae50',
      pectoralFin: '#164566',
      pelvicFin: '#123954',
      tailFin: '#18496b',
      dorsalFin: '#c99838',
      dorsalTrim: '#fff2c4',
      bellyHighlight: 'rgba(255, 240, 194, 0.42)',
      gillColor: 'rgba(250, 224, 148, 0.82)',
      eyeColor: '#fff0b8',
      outline: 'rgba(8, 28, 44, 0.78)',
      accent: '#f7d87c',
      accentGlow: 'rgba(247, 216, 124, 0.46)',
      wakeTint: 'rgba(252, 238, 192, 0.46)',
      surgeTint: 'rgba(252, 220, 128, 0.68)',
      swatches: ['#123854', '#1f5d80', '#f5d276'],
    },
  },
];

const SKIN_MAP = new Map<SharkSkinId, SharkSkinDefinition>(
  SHARK_SKINS.map((skin) => [skin.id, skin])
);

export const PROFILE_STORAGE_KEY = 'okyanus_yorungesi_profile_v1';

export function getDefaultUnlockedSkinIds(): SharkSkinId[] {
  return SHARK_SKINS.filter((s) => s.unlockMetric === 'none').map((s) => s.id);
}

export function createDefaultProfile(bestScore = 0): SharkProfile {
  const base: SharkProfile = {
    selectedSkinId: 'pelagic_white',
    totalPearls: 0,
    totalIslands: 0,
    bossesEvaded: 0,
    thermalVentsEntered: 0,
    dailyMissionsCompleted: 0,
    bestScore: Math.max(0, Math.round(bestScore)),
    unlockedSkinIds: getDefaultUnlockedSkinIds(),
  };
  return syncProfileUnlocks(base).profile;
}

export function getSharkSkin(id: string | null | undefined): SharkSkinDefinition {
  if (id && SKIN_MAP.has(id as SharkSkinId)) {
    return SKIN_MAP.get(id as SharkSkinId)!;
  }
  return SHARK_SKINS[0];
}

export function evaluateSkinUnlockProgress(
  skin: SharkSkinDefinition,
  profile: SharkProfile,
  forceUnlockAll = false
): SkinUnlockProgress {
  const alreadyUnlocked =
    forceUnlockAll ||
    skin.unlockMetric === 'none' ||
    profile.unlockedSkinIds.includes(skin.id);

  if (skin.unlockMetric === 'none') {
    return {
      unlocked: true,
      current: 1,
      target: 1,
      ratio: 1,
      progressText: 'Açık',
    };
  }

  let current = 0;
  let unit = '';
  switch (skin.unlockMetric) {
    case 'pearls':
      current = profile.totalPearls;
      unit = 'İnci';
      break;
    case 'islands':
      current = profile.totalIslands;
      unit = 'Ada';
      break;
    case 'boss_evades':
      current = profile.bossesEvaded;
      unit = 'Kaçış';
      break;
    case 'best_score':
      current = profile.bestScore;
      unit = 'Skor';
      break;
    case 'thermal_vents':
      current = profile.thermalVentsEntered ?? 0;
      unit = 'Baca';
      break;
    case 'daily_quests':
      current = profile.dailyMissionsCompleted ?? 0;
      unit = 'Görev';
      break;
  }

  const target = Math.max(1, skin.unlockTarget);
  const clamped = Math.min(target, Math.max(0, Math.round(current)));
  // Quest-reward skins (thermal_vents / daily_quests) unlock when claimed via Quest Log OR when auto-unlocked
  const isQuestGated = skin.unlockMetric === 'thermal_vents' || skin.unlockMetric === 'daily_quests';
  const unlocked = alreadyUnlocked || (!isQuestGated && clamped >= target);

  return {
    unlocked,
    current: unlocked ? target : clamped,
    target,
    ratio: unlocked ? 1 : clamped / target,
    progressText: unlocked
      ? 'Açık'
      : `${clamped.toLocaleString('tr-TR')} / ${target.toLocaleString('tr-TR')} ${unit}`,
  };
}

export function syncProfileUnlocks(
  profile: SharkProfile
): { profile: SharkProfile; newlyUnlocked: SharkSkinDefinition[] } {
  const unlockedSet = new Set<SharkSkinId>([
    ...getDefaultUnlockedSkinIds(),
    ...profile.unlockedSkinIds,
  ]);
  const newlyUnlocked: SharkSkinDefinition[] = [];

  for (let i = 0; i < SHARK_SKINS.length; i++) {
    const skin = SHARK_SKINS[i];
    if (unlockedSet.has(skin.id)) continue;
    const progress = evaluateSkinUnlockProgress(skin, profile, false);
    if (progress.unlocked) {
      unlockedSet.add(skin.id);
      newlyUnlocked.push(skin);
    }
  }

  const selectedSkinId = unlockedSet.has(profile.selectedSkinId)
    ? profile.selectedSkinId
    : 'pelagic_white';

  return {
    profile: {
      ...profile,
      selectedSkinId,
      unlockedSkinIds: Array.from(unlockedSet),
    },
    newlyUnlocked,
  };
}

export function loadSharkProfile(fallbackBestScore = 0, unlockAll = false): SharkProfile {
  let profile = createDefaultProfile(fallbackBestScore);
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SharkProfile>;
      const validIds = Array.isArray(parsed.unlockedSkinIds)
        ? parsed.unlockedSkinIds.filter((id): id is SharkSkinId =>
            SKIN_MAP.has(id as SharkSkinId)
          )
        : [];
      profile = {
        selectedSkinId:
          parsed.selectedSkinId && SKIN_MAP.has(parsed.selectedSkinId)
            ? parsed.selectedSkinId
            : 'pelagic_white',
        totalPearls: Math.max(0, Math.round(Number(parsed.totalPearls) || 0)),
        totalIslands: Math.max(0, Math.round(Number(parsed.totalIslands) || 0)),
        bossesEvaded: Math.max(0, Math.round(Number(parsed.bossesEvaded) || 0)),
        thermalVentsEntered: Math.max(0, Math.round(Number(parsed.thermalVentsEntered) || 0)),
        dailyMissionsCompleted: Math.max(0, Math.round(Number(parsed.dailyMissionsCompleted) || 0)),
        bestScore: Math.max(
          fallbackBestScore,
          Math.round(Number(parsed.bestScore) || 0)
        ),
        unlockedSkinIds: Array.from(new Set([...getDefaultUnlockedSkinIds(), ...validIds])),
      };
    }
  } catch {
    // ignore storage read errors
  }

  if (unlockAll) {
    profile = {
      ...profile,
      unlockedSkinIds: SHARK_SKINS.map((s) => s.id),
    };
  }

  return syncProfileUnlocks(profile).profile;
}

export function saveSharkProfile(profile: SharkProfile): void {
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
}

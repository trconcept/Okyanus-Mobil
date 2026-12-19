import {
  syncProfileUnlocks,
  type SharkProfile,
  type SharkSkinId,
} from './skins';

export type QuestCategory = 'daily' | 'expedition';

export type QuestMetric =
  | 'pearls'
  | 'islands'
  | 'thermal_vents'
  | 'perfect_catches'
  | 'oysters'
  | 'surges'
  | 'boss_evades'
  | 'max_combo'
  | 'north_meters'
  | 'daily_claimed';

export interface QuestEntry {
  id: string;
  category: QuestCategory;
  title: string;
  description: string;
  metric: QuestMetric;
  progress: number;
  target: number;
  pearlBonus: number;
  rewardSkinId?: SharkSkinId;
  claimed: boolean;
}

export interface QuestLogState {
  dailyDateKey: string;
  dailyMissions: QuestEntry[];
  expeditionQuests: QuestEntry[];
}

export interface QuestRunDeltas {
  pearls?: number;
  islands?: number;
  thermalVents?: number;
  perfectCatches?: number;
  oysters?: number;
  surges?: number;
  bossEvades?: number;
  maxCombo?: number;
  maxNorthMeters?: number;
}

export interface ClaimQuestResult {
  state: QuestLogState;
  profile: SharkProfile;
  claimedQuest: QuestEntry | null;
  unlockedSkinId: SharkSkinId | null;
  pearlsAwarded: number;
}

export const QUEST_STORAGE_KEY = 'okyanus_yorungesi_quests_v1';

interface DailyTemplate {
  slug: string;
  title: string;
  description: string;
  metric: QuestMetric;
  target: number;
  pearlBonus: number;
}

const DAILY_MISSION_POOL: DailyTemplate[] = [
  {
    slug: 'daily_pearls',
    title: 'Mercan İnci Avı',
    description: 'Akıntılar arasında 8 inci veya balık topla.',
    metric: 'pearls',
    target: 8,
    pearlBonus: 10,
  },
  {
    slug: 'daily_islands',
    title: 'Günlük Ada Keşfi',
    description: 'Tek ya da birden fazla seferde 4 yeni ada haritala.',
    metric: 'islands',
    target: 4,
    pearlBonus: 12,
  },
  {
    slug: 'daily_thermal',
    title: 'Volkanik Akım Sörfü',
    description: '1 derin deniz hidrotermal bacasından süper hızla fırlatıl.',
    metric: 'thermal_vents',
    target: 1,
    pearlBonus: 14,
  },
  {
    slug: 'daily_perfect',
    title: 'Kusursuz Yörünge',
    description: '2 adanın altın yörünge halkasına kusursuz iniş yap.',
    metric: 'perfect_catches',
    target: 2,
    pearlBonus: 12,
  },
  {
    slug: 'daily_oysters',
    title: 'İstiridye Koleksiyoncusu',
    description: '2 özel güçlendirme istiridyesi topla.',
    metric: 'oysters',
    target: 2,
    pearlBonus: 14,
  },
  {
    slug: 'daily_surge',
    title: 'Akıntı Atılımı',
    description: 'Açık denizde 3 kez akıntı atılımı kullan.',
    metric: 'surges',
    target: 3,
    pearlBonus: 10,
  },
  {
    slug: 'daily_combo',
    title: 'Kesintisiz Zincir',
    description: 'Tek seferde ×4 yörünge kombosuna ulaş.',
    metric: 'max_combo',
    target: 4,
    pearlBonus: 15,
  },
  {
    slug: 'daily_north',
    title: 'Kuzey Akıntısı',
    description: 'Tek seferde kuzeye doğru 350m derinliğe ilerle.',
    metric: 'north_meters',
    target: 350,
    pearlBonus: 12,
  },
];

const EXPEDITION_TEMPLATES: Array<Omit<QuestEntry, 'progress' | 'claimed'>> = [
  {
    id: 'exp_reef_scout',
    category: 'expedition',
    title: 'Resif Haritacısı',
    description: 'Okyanus boyunca toplam 6 yeni ada keşfet.',
    metric: 'islands',
    target: 6,
    pearlBonus: 15,
    rewardSkinId: 'ancient_relic',
  },
  {
    id: 'exp_thermal_rider',
    category: 'expedition',
    title: 'Volkanik Termal Dalga',
    description: 'Derin deniz hidrotermal bacalarından 2 kez fırlatıl.',
    metric: 'thermal_vents',
    target: 2,
    pearlBonus: 20,
    rewardSkinId: 'volcanic_thermal',
  },
  {
    id: 'exp_pearl_vault',
    category: 'expedition',
    title: 'Derinliklerin İncisi',
    description: 'Seferlerde toplam 18 inci veya balık topla.',
    metric: 'pearls',
    target: 18,
    pearlBonus: 20,
    rewardSkinId: 'neon_mako',
  },
  {
    id: 'exp_abyss_escape',
    category: 'expedition',
    title: 'Alacakaranlık Avcısı',
    description: 'Derin sulardaki 2 mini boss avcısından başarıyla kaç.',
    metric: 'boss_evades',
    target: 2,
    pearlBonus: 25,
    rewardSkinId: 'abyssal_kraken',
  },
  {
    id: 'exp_daily_master',
    category: 'expedition',
    title: 'Günlük Keşif Ustası',
    description: 'Toplam 3 günlük görevi tamamlayıp ödülünü al.',
    metric: 'daily_claimed',
    target: 3,
    pearlBonus: 35,
    rewardSkinId: 'biolum_empress',
  },
];

const TURKISH_MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

export function getDailyDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatTurkishDateLabel(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (!Number.isFinite(year) || !Number.isFinite(day) || monthIdx < 0 || monthIdx > 11) {
    return dateKey;
  }
  return `${day} ${TURKISH_MONTHS[monthIdx]} ${year}`;
}

function hashDateSeed(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededNext(state: { value: number }): number {
  let t = (state.value += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function generateDailyMissions(dateKey: string): QuestEntry[] {
  const rng = { value: hashDateSeed(dateKey) || 20261215 };
  const pool = DAILY_MISSION_POOL.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(seededNext(rng) * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }

  return pool.slice(0, 3).map((tpl) => ({
    id: `${tpl.slug}_${dateKey}`,
    category: 'daily',
    title: tpl.title,
    description: tpl.description,
    metric: tpl.metric,
    progress: 0,
    target: tpl.target,
    pearlBonus: tpl.pearlBonus,
    claimed: false,
  }));
}

export function createDefaultExpeditionQuests(): QuestEntry[] {
  return EXPEDITION_TEMPLATES.map((tpl) => ({
    ...tpl,
    progress: 0,
    claimed: false,
  }));
}

export function createDefaultQuestLog(dateKey: string = getDailyDateKey()): QuestLogState {
  return {
    dailyDateKey: dateKey,
    dailyMissions: generateDailyMissions(dateKey),
    expeditionQuests: createDefaultExpeditionQuests(),
  };
}

export function refreshQuestLogForDate(
  state: QuestLogState,
  dateKey: string
): QuestLogState {
  if (state.dailyDateKey === dateKey && state.dailyMissions.length === 3) {
    return state;
  }
  return {
    dailyDateKey: dateKey,
    dailyMissions: generateDailyMissions(dateKey),
    expeditionQuests: state.expeditionQuests.map((q) => ({ ...q })),
  };
}

function isHighWaterMetric(metric: QuestMetric): boolean {
  return metric === 'max_combo' || metric === 'north_meters';
}

function readMetricDelta(metric: QuestMetric, deltas: QuestRunDeltas): number {
  switch (metric) {
    case 'pearls':
      return Math.max(0, deltas.pearls ?? 0);
    case 'islands':
      return Math.max(0, deltas.islands ?? 0);
    case 'thermal_vents':
      return Math.max(0, deltas.thermalVents ?? 0);
    case 'perfect_catches':
      return Math.max(0, deltas.perfectCatches ?? 0);
    case 'oysters':
      return Math.max(0, deltas.oysters ?? 0);
    case 'surges':
      return Math.max(0, deltas.surges ?? 0);
    case 'boss_evades':
      return Math.max(0, deltas.bossEvades ?? 0);
    case 'max_combo':
      return Math.max(0, deltas.maxCombo ?? 0);
    case 'north_meters':
      return Math.max(0, deltas.maxNorthMeters ?? 0);
    case 'daily_claimed':
      return 0;
  }
}

function advanceQuestList(
  list: QuestEntry[],
  deltas: QuestRunDeltas,
  newlyCompleted: QuestEntry[]
): QuestEntry[] {
  let changed = false;
  const next = list.map((q) => {
    if (q.claimed || q.progress >= q.target) return q;
    const raw = readMetricDelta(q.metric, deltas);
    if (raw <= 0) return q;

    const updatedProgress = isHighWaterMetric(q.metric)
      ? Math.min(q.target, Math.max(q.progress, Math.round(raw)))
      : Math.min(q.target, q.progress + Math.round(raw));

    if (updatedProgress === q.progress) return q;
    changed = true;
    const updated: QuestEntry = { ...q, progress: updatedProgress };
    if (updated.progress >= updated.target) {
      newlyCompleted.push(updated);
    }
    return updated;
  });

  return changed ? next : list;
}

export function applyQuestDeltas(
  state: QuestLogState,
  deltas: QuestRunDeltas
): { state: QuestLogState; newlyCompleted: QuestEntry[] } {
  const newlyCompleted: QuestEntry[] = [];
  const dailyMissions = advanceQuestList(state.dailyMissions, deltas, newlyCompleted);
  const expeditionQuests = advanceQuestList(state.expeditionQuests, deltas, newlyCompleted);

  if (dailyMissions === state.dailyMissions && expeditionQuests === state.expeditionQuests) {
    return { state, newlyCompleted };
  }

  return {
    state: {
      ...state,
      dailyMissions,
      expeditionQuests,
    },
    newlyCompleted,
  };
}

export function isQuestClaimable(q: QuestEntry): boolean {
  return !q.claimed && q.progress >= q.target;
}

export function getClaimableQuestCount(state: QuestLogState): number {
  let count = 0;
  for (let i = 0; i < state.dailyMissions.length; i++) {
    if (isQuestClaimable(state.dailyMissions[i])) count++;
  }
  for (let i = 0; i < state.expeditionQuests.length; i++) {
    if (isQuestClaimable(state.expeditionQuests[i])) count++;
  }
  return count;
}

export function claimQuestReward(
  state: QuestLogState,
  profile: SharkProfile,
  questId: string
): ClaimQuestResult {
  let targetQuest: QuestEntry | null = null;
  let isDaily = false;

  for (let i = 0; i < state.dailyMissions.length; i++) {
    if (state.dailyMissions[i].id === questId) {
      targetQuest = state.dailyMissions[i];
      isDaily = true;
      break;
    }
  }
  if (!targetQuest) {
    for (let i = 0; i < state.expeditionQuests.length; i++) {
      if (state.expeditionQuests[i].id === questId) {
        targetQuest = state.expeditionQuests[i];
        break;
      }
    }
  }

  if (!targetQuest || !isQuestClaimable(targetQuest)) {
    return {
      state,
      profile,
      claimedQuest: null,
      unlockedSkinId: null,
      pearlsAwarded: 0,
    };
  }

  const nextDaily = state.dailyMissions.map((q) =>
    q.id === questId ? { ...q, claimed: true } : q
  );
  const nextExpedition = state.expeditionQuests.map((q) => {
    if (q.id === questId) return { ...q, claimed: true };
    if (isDaily && q.metric === 'daily_claimed' && !q.claimed) {
      return { ...q, progress: Math.min(q.target, q.progress + 1) };
    }
    return q;
  });

  const rewardSkinId = targetQuest.rewardSkinId ?? null;
  const alreadyOwnedSkin =
    rewardSkinId !== null && profile.unlockedSkinIds.includes(rewardSkinId);
  const duplicateSkinPearlBonus = alreadyOwnedSkin ? 15 : 0;
  const pearlsAwarded = targetQuest.pearlBonus + duplicateSkinPearlBonus;

  const unlockedSet = new Set<SharkSkinId>(profile.unlockedSkinIds);
  let newlyUnlockedSkinId: SharkSkinId | null = null;
  if (rewardSkinId && !unlockedSet.has(rewardSkinId)) {
    unlockedSet.add(rewardSkinId);
    newlyUnlockedSkinId = rewardSkinId;
  }

  const updatedProfileBase: SharkProfile = {
    ...profile,
    totalPearls: profile.totalPearls + pearlsAwarded,
    dailyMissionsCompleted: profile.dailyMissionsCompleted + (isDaily ? 1 : 0),
    unlockedSkinIds: Array.from(unlockedSet),
  };

  const syncedProfile = syncProfileUnlocks(updatedProfileBase).profile;

  return {
    state: {
      ...state,
      dailyMissions: nextDaily,
      expeditionQuests: nextExpedition,
    },
    profile: syncedProfile,
    claimedQuest: { ...targetQuest, claimed: true },
    unlockedSkinId: newlyUnlockedSkinId,
    pearlsAwarded,
  };
}

export function applyQuestDemoSeed(state: QuestLogState): QuestLogState {
  const dailyMissions = state.dailyMissions.map((q, idx) =>
    idx === 0
      ? { ...q, progress: q.target, claimed: false }
      : idx === 1
        ? { ...q, progress: Math.max(1, Math.floor(q.target * 0.5)), claimed: false }
        : q
  );
  const expeditionQuests = state.expeditionQuests.map((q) =>
    q.id === 'exp_thermal_rider'
      ? { ...q, progress: q.target, claimed: false }
      : q.id === 'exp_reef_scout'
        ? { ...q, progress: Math.min(q.target - 1, 4), claimed: false }
        : q
  );
  return {
    ...state,
    dailyMissions,
    expeditionQuests,
  };
}

export function loadQuestLog(
  dateKey: string = getDailyDateKey(),
  questDemo = false
): QuestLogState {
  let state = createDefaultQuestLog(dateKey);
  try {
    const raw = window.localStorage.getItem(QUEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<QuestLogState>;
      const defaultExpeditions = createDefaultExpeditionQuests();
      const savedExpeditions = Array.isArray(parsed.expeditionQuests)
        ? parsed.expeditionQuests
        : [];
      const savedExpMap = new Map<string, QuestEntry>();
      for (let i = 0; i < savedExpeditions.length; i++) {
        const entry = savedExpeditions[i];
        if (entry && typeof entry.id === 'string') {
          savedExpMap.set(entry.id, entry);
        }
      }

      const mergedExpeditions = defaultExpeditions.map((def) => {
        const saved = savedExpMap.get(def.id);
        if (!saved) return def;
        return {
          ...def,
          progress: Math.max(0, Math.min(def.target, Math.round(Number(saved.progress) || 0))),
          claimed: Boolean(saved.claimed),
        };
      });

      const savedDailyKey = typeof parsed.dailyDateKey === 'string' ? parsed.dailyDateKey : '';
      if (savedDailyKey === dateKey && Array.isArray(parsed.dailyMissions) && parsed.dailyMissions.length === 3) {
        const freshDaily = generateDailyMissions(dateKey);
        const savedDailyMap = new Map<string, QuestEntry>();
        for (let i = 0; i < parsed.dailyMissions.length; i++) {
          const entry = parsed.dailyMissions[i];
          if (entry && typeof entry.id === 'string') {
            savedDailyMap.set(entry.id, entry);
          }
        }
        state = {
          dailyDateKey: dateKey,
          dailyMissions: freshDaily.map((def) => {
            const saved = savedDailyMap.get(def.id);
            if (!saved) return def;
            return {
              ...def,
              progress: Math.max(0, Math.min(def.target, Math.round(Number(saved.progress) || 0))),
              claimed: Boolean(saved.claimed),
            };
          }),
          expeditionQuests: mergedExpeditions,
        };
      } else {
        state = {
          dailyDateKey: dateKey,
          dailyMissions: generateDailyMissions(dateKey),
          expeditionQuests: mergedExpeditions,
        };
      }
    }
  } catch {
    // ignore storage errors
  }

  return questDemo ? applyQuestDemoSeed(state) : state;
}

export function saveQuestLog(state: QuestLogState): void {
  try {
    window.localStorage.setItem(QUEST_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

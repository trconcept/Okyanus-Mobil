import {
  TROPHY_DEFINITIONS,
  type TrophyDefinition,
  type TrophyState,
  type TrophyTier,
} from '../game/achievements';
import { GameFrame, type CaptainNavMeta } from './GameFrame';

interface AchievementsModalProps {
  trophyState: TrophyState;
  totalPearls: number;
  nav?: CaptainNavMeta;
  onClose: () => void;
}

const TIER_STYLES: Record<
  TrophyTier,
  { metal: string; rim: string; text: string; bar: string }
> = {
  bronze: {
    metal: '#c9885b',
    rim: '#8c5330',
    text: '#e6b28c',
    bar: '#d9986c',
  },
  silver: {
    metal: '#cfe2ed',
    rim: '#7c9eb3',
    text: '#d8ebf5',
    bar: '#9bd2e8',
  },
  gold: {
    metal: '#f3d997',
    rim: '#a67d2e',
    text: '#f5dd9d',
    bar: '#f3d997',
  },
  legendary: {
    metal: '#8ff2f8',
    rim: '#2d9ab5',
    text: '#9af5fa',
    bar: '#6ce6f2',
  },
};

function TrophyEmblem({ tier, unlocked }: { tier: TrophyTier; unlocked: boolean }) {
  const s = TIER_STYLES[tier];
  const fill = unlocked ? s.metal : '#1c384d';
  const stroke = unlocked ? s.rim : '#385870';

  return (
    <svg viewBox="0 0 38 38" className="h-10 w-10 shrink-0" aria-hidden="true">
      <circle
        cx="19"
        cy="19"
        r="17"
        fill={unlocked ? '#0b324e' : '#051a2b'}
        stroke={unlocked ? s.metal : 'rgba(139, 216, 224, 0.22)'}
        strokeWidth="1.8"
      />
      <path
        d="M13 11h12v5.2c0 3.4-2.5 6.2-6 6.2s-6-2.8-6-6.2V11z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M13 12.8h-2.5c0 2.6 1.1 4.2 3 4.6M25 12.8h2.5c0 2.6-1.1 4.2-3 4.6"
        fill="none"
        stroke={unlocked ? s.metal : '#3a5970'}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M19 22.4v3.4M15 27.8h8l-.8-2h-6.4l-.8 2z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      {unlocked && <circle cx="16.5" cy="14.5" r="1.4" fill="#ffffff" opacity="0.72" />}
    </svg>
  );
}

function TrophyCard({
  def,
  currentValue,
  unlocked,
  unlockedDate,
}: {
  def: TrophyDefinition;
  currentValue: number;
  unlocked: boolean;
  unlockedDate?: string;
}) {
  const s = TIER_STYLES[def.tier];
  const clamped = Math.min(def.target, currentValue);
  const ratio = Math.max(0, Math.min(1, clamped / Math.max(1, def.target)));

  return (
    <div
      data-testid={`trophy-card-${def.id}`}
      data-unlocked={unlocked ? 'true' : 'false'}
      className={`flex flex-col justify-between gap-3 rounded-lg p-3.5 ${
        unlocked ? 'game-slot-selected' : 'game-hull-well opacity-85'
      }`}
    >
      <div className="flex items-start gap-3">
        <TrophyEmblem tier={def.tier} unlocked={unlocked} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="truncate font-display text-sm font-bold text-[#fbf6e9]">{def.title}</h3>
            <span
              className="shrink-0 text-[11px] font-bold whitespace-nowrap"
              style={{ color: unlocked ? s.text : '#7baab8' }}
            >
              {def.tierLabel}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#b2d6e2]">{def.description}</p>
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between text-[11px]">
          <span className="font-mono-num text-[#cbe5ed]">
            {clamped.toLocaleString('tr-TR')} / {def.target.toLocaleString('tr-TR')} {def.unitLabel}
          </span>
          <span className="font-mono-num font-bold text-[#f7df99]">
            {unlocked
              ? unlockedDate
                ? `Açıldı · ${unlockedDate}`
                : 'Kazanıldı'
              : `Ödül: +${def.pearlReward} İnci`}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-sm border border-[#8bd8e0]/18 bg-[#031321]">
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${Math.round(ratio * 100)}%`,
              backgroundColor: unlocked ? s.bar : '#4d8ca3',
            }}
          />
        </div>
      </div>
    </div>
  );
}

export function AchievementsModal({
  trophyState,
  totalPearls,
  nav,
  onClose,
}: AchievementsModalProps) {
  const { stats, unlockedIds, unlockedDates } = trophyState;
  const unlockedSet = new Set(unlockedIds);

  return (
    <GameFrame
      activePanel="trophies"
      title="Kaptan Kupaları & Rekorlar"
      titleId="achievements-modal-title"
      testId="achievements-modal"
      shortcutKey="T"
      nav={nav}
      onClose={onClose}
      subtitle={
        <>
          <span data-testid="trophies-count" className="font-mono-num font-bold text-[#f7df99]">
            {unlockedIds.length} / {TROPHY_DEFINITIONS.length} Kupa Açıldı
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">İnci Hazinesi: {totalPearls}</span>
        </>
      }
      footer={
        <>
          <span>Açılan her kupa otomatik olarak İnci Hazinene bonus ekler.</span>
          <span className="hidden text-[11px] text-[#78afc0] sm:inline">Esc / T: Kapat</span>
        </>
      }
    >
      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
        {/* Engraved Brass Telemetry Plaques */}
        <section aria-label="Tüm Zamanlar İstatistikleri" className="mb-5">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="game-hull-well rounded-lg p-3">
              <div className="text-[11px] font-semibold text-[#8bc1d1]">Toplam Yörünge</div>
              <div
                data-testid="stat-total-orbits"
                className="font-mono-num mt-1 text-2xl font-extrabold text-[#fbf6e9]"
              >
                {stats.totalOrbitsMade.toLocaleString('tr-TR')}
              </div>
            </div>
            <div className="game-hull-well rounded-lg p-3">
              <div className="text-[11px] font-semibold text-[#8bc1d1]">En Uzun Zincir</div>
              <div
                data-testid="stat-vortex-chain"
                className="font-mono-num mt-1 text-2xl font-extrabold text-[#f7df99]"
              >
                ×{Math.max(1, stats.bestVortexChain)}
              </div>
            </div>
            <div className="game-hull-well rounded-lg p-3">
              <div className="text-[11px] font-semibold text-[#8bc1d1]">Mini Boss Karşılaşması</div>
              <div
                data-testid="stat-boss-encounters"
                className="font-mono-num mt-1 text-2xl font-extrabold text-[#ff9f87]"
              >
                {stats.bossEncounters}
              </div>
            </div>
            <div className="game-hull-well rounded-lg p-3">
              <div className="text-[11px] font-semibold text-[#8bc1d1]">Sıyrılınan Gemi</div>
              <div
                data-testid="stat-ships-evaded"
                className="font-mono-num mt-1 text-2xl font-extrabold text-[#8fe3e8]"
              >
                {stats.shipsEvaded}
              </div>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-y border-[#c49e56]/24 py-2 text-xs text-[#b6dce6]">
            <span>
              Balık Türü:{' '}
              <strong className="font-mono-num text-[#fbf6e9]">{stats.uniqueFishDiscovered}/8</strong>
            </span>
            <span>
              Volkan Adası:{' '}
              <strong className="font-mono-num text-[#ffba7a]">{stats.volcanicIslandsCharted}</strong>
            </span>
            <span>
              Buzul Adası:{' '}
              <strong className="font-mono-num text-[#aef2ff]">{stats.glacialIslandsCharted}</strong>
            </span>
            <span>
              En Kuzey Mesafe:{' '}
              <strong className="font-mono-num text-[#f7df99]">{stats.maxNorthMeters} m</strong>
            </span>
            <span>
              Girdap Kaçışı:{' '}
              <strong className="font-mono-num text-[#8fe3e8]">{stats.totalVortexEscapes}</strong>
            </span>
          </div>
        </section>

        {/* Sculpted Trophy Medallion Cabinet */}
        <section aria-label="Kupa Koleksiyonu">
          <h3 className="mb-2.5 text-[11px] font-bold tracking-wider text-[#90c7d6] uppercase">
            Okyanus Kupaları
          </h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {TROPHY_DEFINITIONS.map((def) => (
              <TrophyCard
                key={def.id}
                def={def}
                currentValue={stats[def.statKey]}
                unlocked={unlockedSet.has(def.id)}
                unlockedDate={unlockedDates[def.id]}
              />
            ))}
          </div>
        </section>
      </div>
    </GameFrame>
  );
}

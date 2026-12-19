import type { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  onToggleMute: () => void;
  onOpenMap: () => void;
  onOpenCustomizer: () => void;
  onOpenQuestLog: () => void;
  onOpenTrophies: () => void;
  onOpenFishInventory: () => void;
  onPause: () => void;
  onRestart: () => void;
}

function NautilusVitalitySocket({ state }: { state: 'full' | 'critical' | 'empty' }) {
  const isFull = state === 'full';
  const isCritical = state === 'critical';

  return (
    <svg
      viewBox="0 0 28 28"
      className="h-6 w-6 sm:h-7 sm:w-7 shrink-0"
      aria-hidden="true"
    >
      {/* Dark outer silhouette socket */}
      <circle
        cx="14"
        cy="14"
        r="12"
        fill={state === 'empty' ? 'rgba(5, 25, 40, 0.72)' : '#051e30'}
        stroke={
          isFull
            ? '#f3d997'
            : isCritical
              ? '#f08764'
              : 'rgba(138, 198, 214, 0.34)'
        }
        strokeWidth="1.8"
      />
      {state !== 'empty' ? (
        <>
          {/* Interior nautilus shell fill */}
          <circle
            cx="14"
            cy="14"
            r="8.8"
            fill={isCritical ? '#e87854' : '#e8c474'}
          />
          {/* Top sunlight highlight */}
          <path
            d="M8.5 11a6 6 0 0 1 9-3.2"
            fill="none"
            stroke="#fff7df"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Nautilus inner spiral detail */}
          <path
            d="M14 14 m0 -1 a1.5 1.5 0 1 1 1.5 1.5 a3 3 0 1 1 -3 -3 a4.8 4.8 0 1 1 5.2 4.8"
            fill="none"
            stroke="#062236"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          {/* Cracked line on last critical vitality */}
          {isCritical && (
            <path
              d="M9 8 L13 13 L11 16 L16 20"
              fill="none"
              stroke="#fff0e8"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          )}
        </>
      ) : (
        /* Hollow socket inner ring */
        <circle
          cx="14"
          cy="14"
          r="5.5"
          fill="none"
          stroke="rgba(138, 198, 214, 0.25)"
          strokeWidth="1.2"
          strokeDasharray="2.5 2.5"
        />
      )}
    </svg>
  );
}

const WEATHER_LABELS: Record<HudSnapshot['activeWeather'], string | null> = {
  clear: null,
  storm: 'Fırtına',
  blizzard: 'Buzul Tipisi',
  ashfall: 'Volkanik Kül',
};

const VESSEL_ALERT_LABELS: Record<NonNullable<HudSnapshot['nearbyVesselTier']>, string> = {
  angler_boat: 'KIYI TEKNESİ · OLTAYA DİKKAT',
  net_skiff: 'BALIKÇI FİLOSU · AĞ TEKNESİ',
  harpoon_boat: 'BALIKÇI FİLOSU · ZIPKINLI AVCI',
  factory_trawler: 'BALIKÇI FİLOSU · BÜYÜK TROL GEMİSİ',
};

export function GameHud({
  hud,
  onToggleMute,
  onOpenMap,
  onOpenCustomizer,
  onOpenQuestLog,
  onOpenTrophies,
  onOpenFishInventory,
  onPause,
  onRestart,
}: GameHudProps) {
  const surgeRatio = Math.max(0, Math.min(1, hud.surgeEnergy / 100));
  const ghostRatio = Math.max(surgeRatio, Math.min(1, hud.surgeGhostEnergy / 100));
  const surgeReady = hud.surgeEnergy >= 35;
  const weatherLabel = WEATHER_LABELS[hud.activeWeather];

  return (
    <div
      className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-6"
      aria-label="Oyun Göstergeleri"
    >
      {/* Top Perimeter Row — <= 2 compact corner clusters, >= 85% viewport unobstructed */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left Cluster: Nautilus Vitality Sockets + Surge Energy + Zone */}
        <div className="flex flex-col gap-1.5 sm:gap-2 min-w-0">
          <div className="flex items-center gap-2 sm:gap-3">
            <div
              data-testid="hud-vitality"
              aria-label={`Can: ${hud.vitality} / ${hud.maxVitality}`}
              className="flex items-center gap-1 sm:gap-1.5"
            >
              {Array.from({ length: hud.maxVitality }).map((_, idx) => {
                const socketState =
                  idx < hud.vitality
                    ? hud.vitality === 1
                      ? 'critical'
                      : 'full'
                    : 'empty';
                return <NautilusVitalitySocket key={idx} state={socketState} />;
              })}
            </div>
            <span className="hidden sm:inline font-mono-num text-xs font-semibold text-[#d6edf2] hud-text-shadow whitespace-nowrap">
              {hud.vitality}/{hud.maxVitality}
            </span>
          </div>

          {/* Surge Energy Bar with delayed trailing drain ghost bar */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] sm:text-[11px] font-semibold tracking-wider text-[#9bd6e0] hud-text-shadow whitespace-nowrap">
              ATILIM
            </span>
            <div className="relative h-2.5 w-20 sm:w-36 overflow-hidden rounded-sm border border-[#96dce6]/35 bg-[#041b2c]/85 shrink-0">
              {/* Trailing drain ghost fill */}
              <div
                className="absolute inset-0 origin-left bg-[#f3d997]/75"
                style={{ transform: `scaleX(${ghostRatio})` }}
              />
              {/* Live Surge energy fill */}
              <div
                className="absolute inset-0 origin-left transition-colors duration-150"
                style={{
                  transform: `scaleX(${surgeRatio})`,
                  backgroundColor: surgeReady ? '#5fd4de' : '#6c98ab',
                }}
              />
              {/* 35% threshold tick mark (minimum needed for Surge Dash) */}
              <div
                aria-hidden="true"
                className="absolute inset-y-0 left-[35%] w-[1.5px] bg-[#041b2c]/85"
              />
            </div>
            <span className="hidden sm:inline font-mono-num text-[11px] text-[#cde8ef] hud-text-shadow whitespace-nowrap">
              {hud.surgeEnergy}%
            </span>
          </div>

          {/* Clean unboxed Zone + Active Island Weather metadata (zero pills!) */}
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-[#b8dde6] hud-text-shadow whitespace-nowrap">
            <span className="font-medium text-[#f3deab]">Bölge {hud.zoneIndex}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{hud.zoneName}</span>
            {weatherLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  data-testid="hud-weather"
                  className={
                    hud.activeWeather === 'ashfall'
                      ? 'font-semibold text-[#ffba7a]'
                      : hud.activeWeather === 'blizzard'
                        ? 'font-semibold text-[#aef2ff]'
                        : 'font-semibold text-[#c2e4f5]'
                  }
                >
                  {weatherLabel}
                </span>
              </>
            )}
          </div>

          {/* Active Glacial Shield Charge Indicator (unboxed flat line) */}
          {hud.shieldCharges > 0 && (
            <div
              data-testid="hud-shield"
              className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#9cf2ff] hud-text-shadow whitespace-nowrap"
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M8 1.5L13.5 4v3.8c0 3.2-2.2 5.4-5.5 6.7C4.7 13.2 2.5 11 2.5 7.8V4L8 1.5z" />
              </svg>
              <span className="font-mono-num">+{hud.shieldCharges} Kalkan</span>
            </div>
          )}

          {/* Active Special Oyster Power-Up Bars (shown only while active) */}
          {hud.stealthRemaining > 0 && (
            <div data-testid="hud-stealth" className="flex items-center gap-2 pt-0.5">
              <span className="text-[10px] font-bold tracking-wider text-[#dfd0ff] hud-text-shadow whitespace-nowrap">
                GÖRÜNMEZLİK
              </span>
              <div className="relative h-2 w-20 sm:w-28 overflow-hidden rounded-sm border border-[#d6c2ff]/45 bg-[#120d26]/85 shrink-0">
                <div
                  className="absolute inset-0 origin-left bg-[#cbb4ff]"
                  style={{
                    transform: `scaleX(${Math.max(0, Math.min(1, hud.stealthRemaining / Math.max(0.1, hud.stealthDuration)))})`,
                  }}
                />
              </div>
              <span className="font-mono-num text-[10px] font-semibold text-[#e6dcff] hud-text-shadow whitespace-nowrap">
                {hud.stealthRemaining.toFixed(1)}s
              </span>
            </div>
          )}

          {hud.freezeRemaining > 0 && (
            <div data-testid="hud-freeze" className="flex items-center gap-2 pt-0.5">
              <span className="text-[10px] font-bold tracking-wider text-[#aef2ff] hud-text-shadow whitespace-nowrap">
                AKINTI DONDURMA
              </span>
              <div className="relative h-2 w-20 sm:w-28 overflow-hidden rounded-sm border border-[#9ceeff]/45 bg-[#042336]/85 shrink-0">
                <div
                  className="absolute inset-0 origin-left bg-[#80eaff]"
                  style={{
                    transform: `scaleX(${Math.max(0, Math.min(1, hud.freezeRemaining / Math.max(0.1, hud.freezeDuration)))})`,
                  }}
                />
              </div>
              <span className="font-mono-num text-[10px] font-semibold text-[#ccf8ff] hud-text-shadow whitespace-nowrap">
                {hud.freezeRemaining.toFixed(1)}s
              </span>
            </div>
          )}

          {hud.thermalRemaining > 0 && (
            <div data-testid="hud-thermal" className="flex items-center gap-2 pt-0.5">
              <span className="text-[10px] font-bold tracking-wider text-[#ffd48a] hud-text-shadow whitespace-nowrap">
                TERMAL AKIM
              </span>
              <div className="relative h-2 w-20 sm:w-28 overflow-hidden rounded-sm border border-[#ffb44d]/55 bg-[#2a1506]/85 shrink-0">
                <div
                  className="absolute inset-0 origin-left bg-[#ffae42]"
                  style={{
                    transform: `scaleX(${Math.max(0, Math.min(1, hud.thermalRemaining / Math.max(0.1, hud.thermalDuration)))})`,
                  }}
                />
              </div>
              <span className="font-mono-num text-[10px] font-semibold text-[#ffe6b8] hud-text-shadow whitespace-nowrap">
                {hud.thermalRemaining.toFixed(1)}s
              </span>
            </div>
          )}
        </div>

        {/* Unboxed Top-Center Mini-Boss or Fishing Fleet Proximity Warning */}
        {hud.nearbyBossKind ? (
          <div
            data-testid="hud-boss-alert"
            className="hidden md:flex items-center gap-2 pt-1 text-xs font-bold tracking-wider text-[#ffaa8f] hud-text-shadow whitespace-nowrap"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4 text-[#ff7c66] shrink-0" fill="currentColor" aria-hidden="true">
              <path d="M10 2.5L18.2 17H1.8L10 2.5zm0 4.8a.9.9 0 00-.9.9v3.6a.9.9 0 001.8 0V8.2a.9.9 0 00-.9-.9zm0 7.6a1.1 1.1 0 100-2.2 1.1 1.1 0 000 2.2z" />
            </svg>
            <span>
              {hud.nearbyBossKind === 'giant_squid'
                ? 'DERİN SU AVCISI · DEV MÜREKKEP BALIĞI'
                : 'DERİN SU AVCISI · CAMGÖZ KÖPEKBALIĞI'}
            </span>
          </div>
        ) : hud.nearbyVesselTier ? (
          <div
            data-testid="hud-vessel-alert"
            className="hidden md:flex items-center gap-2 pt-1 text-xs font-bold tracking-wider text-[#f5d28c] hud-text-shadow whitespace-nowrap"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4 text-[#f5b95b] shrink-0" fill="currentColor" aria-hidden="true">
              <path d="M10 2.5L18.2 17H1.8L10 2.5zm0 4.8a.9.9 0 00-.9.9v3.6a.9.9 0 001.8 0V8.2a.9.9 0 00-.9-.9zm0 7.6a1.1 1.1 0 100-2.2 1.1 1.1 0 000 2.2z" />
            </svg>
            <span>{VESSEL_ALERT_LABELS[hud.nearbyVesselTier]}</span>
          </div>
        ) : null}

        {/* Top-Right Cluster: Hero Tabular Score + Combo + Utility Icon Controls */}
        <div className="flex items-start gap-2 sm:gap-5 shrink-0">
          <div className="text-right">
            <div className="flex items-baseline justify-end gap-1.5 sm:gap-2.5">
              {hud.combo > 1 && (
                <span
                  data-testid="hud-combo"
                  className="font-mono-num text-sm sm:text-lg font-bold text-[#f3d997] hud-text-shadow whitespace-nowrap"
                >
                  ×{hud.combo}
                </span>
              )}
              <span
                data-testid="hud-score"
                className="font-mono-num text-xl sm:text-3xl font-bold leading-none text-[#f8f5ea] hud-text-shadow whitespace-nowrap"
              >
                {hud.score.toLocaleString('tr-TR')}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-end gap-1.5 text-[11px] sm:text-xs text-[#b5dae4] hud-text-shadow whitespace-nowrap">
              <span data-testid="hud-islands">Ada {hud.islandsCharted}</span>
              <span className="hidden sm:inline" aria-hidden="true">·</span>
              <span className="hidden sm:inline font-mono-num">
                En İyi {hud.bestScore.toLocaleString('tr-TR')}
              </span>
            </div>
          </div>

          {/* Compact Square Utility Buttons (Quests [Q], Customizer [C], Map [M], Mute [V], Pause [P], Restart [R]) */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-quests-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenQuestLog();
              }}
              aria-label={
                hud.claimableQuests > 0
                  ? `Görev Günlüğü (Q) — ${hud.claimableQuests} ödül hazır`
                  : 'Görev Günlüğü (Q)'
              }
              title="Görevler [Q]"
              className={`pointer-events-auto relative flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-lg border transition-colors duration-150 cursor-pointer ${
                hud.claimableQuests > 0
                  ? 'border-[#f3d997]/75 bg-[#0a3350]/92 text-[#f3d997] hover:bg-[#0e4266]'
                  : 'border-[#8bd8e0]/28 bg-[#052136]/85 text-[#f3d997] hover:border-[#f3d997]/75 hover:bg-[#09304d]'
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
                <rect x="9" y="3" width="6" height="4" rx="1" />
                <path d="M9 12l2 2 4-4" />
              </svg>
              {hud.claimableQuests > 0 && (
                <span className="font-mono-num absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-sm bg-[#f3d997] px-1 text-[10px] font-bold leading-none text-[#052034]">
                  {hud.claimableQuests}
                </span>
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-customizer-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenCustomizer();
              }}
              aria-label="Köpekbalığı Özelleştirme (C)"
              title="Kostümler [C]"
              className="pointer-events-auto flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-lg border border-[#8bd8e0]/28 bg-[#052136]/85 text-[#8fe3e8] transition-colors duration-150 hover:border-[#f3d997]/75 hover:bg-[#09304d] hover:text-[#f3d997] cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="13.5" cy="6.5" r="0.9" fill="currentColor" />
                <circle cx="17.5" cy="10.5" r="0.9" fill="currentColor" />
                <circle cx="8.5" cy="7.5" r="0.9" fill="currentColor" />
                <circle cx="6.5" cy="12.5" r="0.9" fill="currentColor" />
                <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-4.9-4.5-8.6-10-8.6z" />
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-fish-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenFishInventory();
              }}
              aria-label="Balık Envanteri (I)"
              title="Balık Envanteri [I]"
              className="pointer-events-auto hidden sm:flex relative h-10 w-10 items-center justify-center rounded-lg border border-[#8bd8e0]/28 bg-[#052136]/85 text-[#8fe3e8] transition-colors duration-150 hover:border-[#8fe3e8]/80 hover:bg-[#09304d] cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6.5 12c2.5-4.5 7.5-6 13-4-1.5 2.5-1.5 5.5 0 8-5.5 2-10.5.5-13-4Z" />
                <path d="M6.5 12 2.5 8.5v7L6.5 12Z" />
                <circle cx="15" cy="11" r="0.9" fill="currentColor" />
              </svg>
              {hud.fishInStockCount > 0 && (
                <span className="font-mono-num absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-sm bg-[#8fe3e8] px-1 text-[10px] font-bold leading-none text-[#052034]">
                  {hud.fishInStockCount}
                </span>
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-trophies-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenTrophies();
              }}
              aria-label="Başarımlar ve Kupalar (T)"
              title="Başarımlar [T]"
              className="pointer-events-auto hidden sm:flex h-10 w-10 items-center justify-center rounded-lg border border-[#8bd8e0]/28 bg-[#052136]/85 text-[#f3d997] transition-colors duration-150 hover:border-[#f3d997]/75 hover:bg-[#09304d] cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                <path d="M4 22h16" />
                <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenMap();
              }}
              aria-label="Keşif Haritası (M)"
              title="Keşif Haritası [M]"
              className="pointer-events-auto hidden sm:flex h-10 w-10 items-center justify-center rounded-lg border border-[#8bd8e0]/28 bg-[#052136]/85 text-[#f3d997] transition-colors duration-150 hover:border-[#f3d997]/75 hover:bg-[#09304d] cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
                <line x1="9" y1="3" x2="9" y2="18" />
                <line x1="15" y1="6" x2="15" y2="21" />
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={hud.muted ? 'Sesi Aç (V)' : 'Sesi Kapat (V)'}
              title="Ses [V]"
              className="pointer-events-auto flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-lg border border-[#8bd8e0]/28 bg-[#052136]/85 text-[#e4f5f8] transition-colors duration-150 hover:border-[#f3d997]/70 hover:text-[#f3d997] cursor-pointer"
            >
              {hud.muted ? (
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 5L6 9H3v6h3l5 4V5z" />
                  <path d="M22 9l-6 6" />
                  <path d="M16 9l6 6" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 5L6 9H3v6h3l5 4V5z" />
                  <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                </svg>
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Oyunu Duraklat (P)"
              title="Duraklat [P]"
              className="pointer-events-auto flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-lg border border-[#8bd8e0]/28 bg-[#052136]/85 text-[#e4f5f8] transition-colors duration-150 hover:border-[#f3d997]/70 hover:text-[#f3d997] cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              aria-label="Yeniden Başlat (R)"
              title="Yeniden Başlat [R]"
              className="pointer-events-auto flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-lg border border-[#8bd8e0]/28 bg-[#052136]/85 text-[#e4f5f8] transition-colors duration-150 hover:border-[#f3d997]/70 hover:text-[#f3d997] cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Subtle bottom contextual cue (unboxed flat text, never obscures playfield) */}
      <div className="flex items-end justify-center">
        <p className="text-xs text-[#c2e2eb]/85 hud-text-shadow">
          {hud.isOrbiting
            ? hud.currentGyreKind === 'whirlpool'
              ? 'Girdap çekiyor — Boşluk veya Tıkla ile fırlat'
              : 'Boşluk / Tıkla Fırlat · W/S Yörünge'
            : 'A/D Dümen · Shift / Tıkla Akıntı Atılımı'}
          <span className="hidden sm:inline"> · M Harita · C Kostüm · Q Görev · T Kupa · I Balık</span>
        </p>
      </div>
    </div>
  );
}

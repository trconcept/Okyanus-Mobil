interface ProgressRailProps {
  voyageProgress: number; // 0..100
  zoneIndex: number;
  maxNorthMeters: number;
  islandsCharted: number;
  onOpenMap: () => void;
}

export function ProgressRail({
  voyageProgress,
  zoneIndex,
  maxNorthMeters,
  islandsCharted,
  onOpenMap,
}: ProgressRailProps) {
  const clamped = Math.max(0, Math.min(100, voyageProgress));
  const fillScale = Math.max(0.03, clamped / 100);

  return (
    <aside
      aria-label="Okyanus İlerleme Çubuğu"
      data-testid="progress-rail"
      className="fixed right-2.5 sm:right-5 top-1/2 z-10 -translate-y-1/2 pointer-events-none flex flex-col items-center gap-2"
    >
      {/* North Compass Tip */}
      <div className="flex flex-col items-center gap-0.5 hud-text-shadow">
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-[#f3d997]" fill="currentColor" aria-hidden="true">
          <path d="M8 1.5 L12.5 13 L8 10.2 L3.5 13 Z" />
        </svg>
        <span className="font-mono-num text-[10px] font-semibold text-[#cbe7ef]">
          {clamped}%
        </span>
      </div>

      {/* Clickable Vertical Progress Track */}
      <button
        type="button"
        tabIndex={-1}
        onClick={(e) => {
          e.currentTarget.blur();
          onOpenMap();
        }}
        aria-label={`İlerleme haritasını aç (M) — %${clamped}, ${islandsCharted} ada`}
        title="Keşif Haritası [M]"
        className="pointer-events-auto group relative flex h-44 sm:h-56 w-7 items-center justify-center rounded-full border border-[#8bd8e0]/28 bg-[#041b2c]/82 py-2 transition-colors duration-150 hover:border-[#f3d997]/75 cursor-pointer"
      >
        {/* Inner Track Groove */}
        <div className="relative h-full w-2 overflow-hidden rounded-full bg-[#092f4a]">
          {/* Zone milestone dividers (Zone 2 at 33%, Zone 3 at 66%) */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-[33%] h-[1.5px] bg-[#8bd8e0]/35 z-10"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-[66%] h-[1.5px] bg-[#f3d997]/40 z-10"
          />

          {/* Rising Expedition Progress Fill */}
          <div
            className="absolute inset-0 origin-bottom rounded-full"
            style={{
              transform: `scaleY(${fillScale})`,
              background:
                zoneIndex === 3
                  ? 'linear-gradient(0deg, #2fb5bf 0%, #58c8dc 55%, #f3d997 100%)'
                  : zoneIndex === 2
                    ? 'linear-gradient(0deg, #2fb5bf 0%, #5ed6e6 100%)'
                    : '#4fd2db',
            }}
          />
        </div>

        {/* Live Shark Fin Position Indicator sliding up the rail */}
        <div
          aria-hidden="true"
          className="absolute left-1/2 -translate-x-1/2 transition-transform duration-200"
          style={{
            bottom: `calc(${Math.max(4, Math.min(94, clamped))}% - 7px)`,
          }}
        >
          <div className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#041b2c] bg-[#f3d997] shadow-[0_0_8px_rgba(243,217,151,0.65)]">
            <div className="h-1.5 w-1.5 rounded-full bg-[#052034]" />
          </div>
        </div>

        {/* Quiet Zone Labels to the left of the rail on desktop */}
        <span
          aria-hidden="true"
          className={`hidden sm:block absolute right-8 bottom-[14%] font-mono-num text-[10px] hud-text-shadow ${
            zoneIndex === 1 ? 'font-bold text-[#8fe3e8]' : 'text-[#8db9c7]/70'
          }`}
        >
          B1
        </span>
        <span
          aria-hidden="true"
          className={`hidden sm:block absolute right-8 bottom-[48%] font-mono-num text-[10px] hud-text-shadow ${
            zoneIndex === 2 ? 'font-bold text-[#8fe3e8]' : 'text-[#8db9c7]/70'
          }`}
        >
          B2
        </span>
        <span
          aria-hidden="true"
          className={`hidden sm:block absolute right-8 bottom-[82%] font-mono-num text-[10px] hud-text-shadow ${
            zoneIndex === 3 ? 'font-bold text-[#f3d997]' : 'text-[#8db9c7]/70'
          }`}
        >
          B3
        </span>
      </button>

      {/* Distance + Map [M] Shortcut Trigger */}
      <div className="flex flex-col items-center gap-1">
        <span className="font-mono-num text-[10px] text-[#a9d4e0] hud-text-shadow whitespace-nowrap">
          {maxNorthMeters}m
        </span>
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenMap();
          }}
          aria-label="Keşif Haritası (M)"
          title="Keşif Haritası [M]"
          className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-md border border-[#8bd8e0]/35 bg-[#052136]/90 font-mono-num text-[11px] font-bold text-[#f3d997] transition-colors duration-150 hover:border-[#f3d997] hover:bg-[#09324f] cursor-pointer"
        >
          M
        </button>
      </div>
    </aside>
  );
}

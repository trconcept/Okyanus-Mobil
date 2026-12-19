interface TitleScreenProps {
  bestScore: number;
  muted: boolean;
  claimableQuests: number;
  unlockedTrophiesCount: number;
  discoveredFishCount: number;
  onStart: () => void;
  onOpenCustomizer: () => void;
  onOpenQuestLog: () => void;
  onOpenTrophies: () => void;
  onOpenFishInventory: () => void;
  onToggleMute: () => void;
}

export function TitleScreen({
  bestScore,
  muted,
  claimableQuests,
  unlockedTrophiesCount,
  discoveredFishCount,
  onStart,
  onOpenCustomizer,
  onOpenQuestLog,
  onOpenTrophies,
  onOpenFishInventory,
  onToggleMute,
}: TitleScreenProps) {
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-6 sm:p-10 md:p-14">
      {/* Subtle left-side ocean depth scrim for 4.5:1+ contrast over animated water */}
      <div
        aria-hidden="true"
        className="fixed inset-y-0 left-0 w-full md:w-[56%] pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(4, 24, 40, 0.84) 0%, rgba(4, 24, 40, 0.52) 65%, rgba(4, 24, 40, 0) 100%)',
        }}
      />

      {/* Top-right single mute icon button */}
      <div className="relative z-10 flex justify-end">
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? 'Sesi Aç' : 'Sesi Kapat'}
          className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-lg border border-[#8bd8e0]/25 bg-[#06243b]/85 text-[#e6f5f7] transition-colors duration-150 hover:border-[#f3deab]/60 hover:text-[#f3deab] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3deab]"
        >
          {muted ? (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 5L6 9H3v6h3l5 4V5z" />
              <path d="M22 9l-6 6" />
              <path d="M16 9l6 6" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 5L6 9H3v6h3l5 4V5z" />
              <path d="M15.5 8.5a5 5 0 0 1 0 7" />
              <path d="M19 5a9.5 9.5 0 0 1 0 14" />
            </svg>
          )}
        </button>
      </div>

      {/* Main Left-Third Focal Lockup over calm ocean negative space */}
      <main className="relative z-10 my-auto max-w-lg">
        {/* Bespoke inline SVG Nautical Compass-Wave Title Emblem */}
        <div className="mb-5">
          <svg
            viewBox="0 0 420 162"
            role="img"
            aria-label="Okyanus Yörüngesi"
            className="w-full max-w-[400px] overflow-visible"
          >
            {/* Compass rose & orbital current ring crest */}
            <g transform="translate(30, 30)">
              <circle
                cx="0"
                cy="0"
                r="24"
                fill="rgba(7, 38, 60, 0.72)"
                stroke="#e8cf95"
                strokeWidth="1.5"
                strokeDasharray="6 4"
              />
              <circle cx="0" cy="0" r="14.5" fill="none" stroke="#62ced6" strokeWidth="1.4" />
              {/* Four-point nautical compass star */}
              <path
                d="M0 -20 L3.8 -3.8 L20 0 L3.8 3.8 L0 20 L-3.8 3.8 L-20 0 L-3.8 -3.8 Z"
                fill="#f4e0ae"
                stroke="#062236"
                strokeWidth="1"
              />
              <circle cx="0" cy="0" r="3" fill="#062236" />
              {/* Sweeping wave crest arc */}
              <path
                d="M-28 13 Q-11 2 6 11 T32 5"
                fill="none"
                stroke="#7adbe2"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </g>

            {/* Editorial serif display title lockup */}
            <text
              x="0"
              y="108"
              fill="#f8f4e8"
              fontFamily="Fraunces, Georgia, serif"
              fontSize="48"
              fontWeight="700"
              letterSpacing="-0.02em"
              style={{
                paintOrder: 'stroke fill',
                stroke: 'rgba(4, 22, 36, 0.9)',
                strokeWidth: '5.5px',
                strokeLinejoin: 'round',
              }}
            >
              Okyanus
            </text>
            <text
              x="0"
              y="152"
              fill="#8fe3e8"
              fontFamily="Fraunces, Georgia, serif"
              fontSize="44"
              fontWeight="600"
              letterSpacing="-0.015em"
              style={{
                paintOrder: 'stroke fill',
                stroke: 'rgba(4, 22, 36, 0.9)',
                strokeWidth: '5.5px',
                strokeLinejoin: 'round',
              }}
            >
              Yörüngesi
            </text>
          </svg>
        </div>

        <p className="mb-8 max-w-md text-[15px] leading-relaxed text-[#d4e8ee] hud-text-shadow">
          Köpekbalığı olarak mercan adaları, deniz fenerleri ve okyanus girdaplarının doğal akıntıları arasında yörünge atlayışları yap.
        </p>

        <div className="flex flex-wrap items-center gap-3.5 sm:gap-4">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="pointer-events-auto inline-flex min-h-[48px] items-center justify-center gap-3 rounded-lg bg-[#f3d997] px-7 py-3 text-base font-bold text-[#052034] shadow-[0_6px_22px_rgba(3,18,30,0.45)] transition-transform duration-150 hover:scale-[1.02] hover:bg-[#fae4ae] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffffff] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Oyuna Başla</span>
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
              <path d="M6.5 4.2L15.2 10l-8.7 5.8V4.2z" />
            </svg>
          </button>

          <button
            type="button"
            data-testid="title-customizer-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenCustomizer();
            }}
            className="pointer-events-auto inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-lg border border-[#8bd8e0]/38 bg-[#06243b]/88 px-5 py-3 text-sm font-semibold text-[#e6f5f8] shadow-[0_6px_18px_rgba(3,18,30,0.35)] transition-colors duration-150 hover:border-[#f3d997]/75 hover:bg-[#093250] hover:text-[#f3d997] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3d997] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="13.5" cy="6.5" r="1" fill="currentColor" />
              <circle cx="17.5" cy="10.5" r="1" fill="currentColor" />
              <circle cx="8.5" cy="7.5" r="1" fill="currentColor" />
              <circle cx="6.5" cy="12.5" r="1" fill="currentColor" />
              <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-4.9-4.5-8.6-10-8.6z" />
            </svg>
            <span>Özelleştir</span>
          </button>

          <button
            type="button"
            data-testid="title-quests-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenQuestLog();
            }}
            className={`pointer-events-auto inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border px-5 py-3 text-sm font-semibold shadow-[0_6px_18px_rgba(3,18,30,0.35)] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3d997] whitespace-nowrap shrink-0 cursor-pointer ${
              claimableQuests > 0
                ? 'border-[#f3d997]/75 bg-[#093250]/92 text-[#f8f4e8] hover:bg-[#0d4066] hover:text-[#f3d997]'
                : 'border-[#8bd8e0]/38 bg-[#06243b]/88 text-[#e6f5f8] hover:border-[#f3d997]/75 hover:bg-[#093250] hover:text-[#f3d997]'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
              <rect x="9" y="3" width="6" height="4" rx="1" />
              <path d="M9 12l2 2 4-4" />
            </svg>
            <span>Görevler</span>
            {claimableQuests > 0 && (
              <span className="font-mono-num text-xs font-bold text-[#f3d997]">
                ({claimableQuests})
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="title-trophies-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenTrophies();
            }}
            className="pointer-events-auto inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[#8bd8e0]/38 bg-[#06243b]/88 px-5 py-3 text-sm font-semibold text-[#e6f5f8] shadow-[0_6px_18px_rgba(3,18,30,0.35)] transition-colors duration-150 hover:border-[#f3d997]/75 hover:bg-[#093250] hover:text-[#f3d997] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3d997] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
              <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
              <path d="M4 22h16" />
              <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
              <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
              <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
            </svg>
            <span>Başarımlar</span>
            {unlockedTrophiesCount > 0 && (
              <span className="font-mono-num text-xs font-bold text-[#f3d997]">
                ({unlockedTrophiesCount})
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="title-fish-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenFishInventory();
            }}
            className="pointer-events-auto inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[#8bd8e0]/38 bg-[#06243b]/88 px-5 py-3 text-sm font-semibold text-[#e6f5f8] shadow-[0_6px_18px_rgba(3,18,30,0.35)] transition-colors duration-150 hover:border-[#8fe3e8]/80 hover:bg-[#093250] hover:text-[#8fe3e8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8fe3e8] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6.5 12c2.5-4.5 7.5-6 13-4-1.5 2.5-1.5 5.5 0 8-5.5 2-10.5.5-13-4Z" />
              <path d="M6.5 12 2.5 8.5v7L6.5 12Z" />
              <circle cx="15" cy="11" r="0.9" fill="currentColor" />
            </svg>
            <span>Balık Envanteri</span>
            {discoveredFishCount > 0 && (
              <span className="font-mono-num text-xs font-bold text-[#8fe3e8]">
                ({discoveredFishCount}/8)
              </span>
            )}
          </button>

          {bestScore > 0 && (
            <div className="flex items-center gap-2 text-sm text-[#c8e4ec] hud-text-shadow">
              <span className="text-[#92c6d4]">En İyi Skor</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-base font-semibold text-[#f3d997]">
                {bestScore.toLocaleString('tr-TR')}
              </span>
            </div>
          )}
        </div>
      </main>

      {/* Single flat borderless control-hint line at bottom safe margin */}
      <footer className="relative z-10 flex items-center justify-between text-xs sm:text-[13px] text-[#b4d7e2] hud-text-shadow">
        <p className="truncate">
          Boşluk / Tıkla Fırlat · W/S Yörünge · A/D Dümen · Shift Atılım · M Harita · C Kostüm · Q Görevler · T Başarımlar · I Balıklar
        </p>
      </footer>
    </div>
  );
}

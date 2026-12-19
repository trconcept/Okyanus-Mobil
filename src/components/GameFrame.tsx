import type { ReactNode } from 'react';

export type CaptainPanelId = 'map' | 'fish' | 'skins' | 'quests' | 'trophies';

export interface CaptainNavMeta {
  canOpenMap: boolean;
  claimableQuests: number;
  fishInStockCount: number;
  discoveredFishCount: number;
  unlockedTrophiesCount: number;
  onSwitchPanel: (panel: CaptainPanelId) => void;
}

interface GameFrameProps {
  activePanel: CaptainPanelId;
  title: string;
  subtitle?: ReactNode;
  titleId: string;
  testId: string;
  shortcutKey: string;
  maxWidthClass?: string;
  nav?: CaptainNavMeta;
  headerRight?: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}

function BrassCorner({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`pointer-events-none absolute h-5 w-5 text-[#d7b264] ${className}`}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2 16V4a2 2 0 0 1 2-2h12"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="7" cy="7" r="2" fill="#f7df99" stroke="#5b4114" strokeWidth="1" />
    </svg>
  );
}

function PanelIcon({ panel }: { panel: CaptainPanelId }) {
  switch (panel) {
    case 'map':
      return (
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 5.2l4.5-1.7 5 1.8L17 3.6v11.2l-4.5 1.7-5-1.8L3 16.4V5.2z" />
          <path d="M7.5 3.5v11.2M12.5 5.3v11.2" />
        </svg>
      );
    case 'fish':
      return (
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16.5 10c-2 2.9-5 4.2-8.2 3.3L4 15.2l1.2-3.7c-.6-.4-1-.9-1.2-1.5.2-.6.6-1.1 1.2-1.5L4 4.8l4.3 1.9C11.5 5.8 14.5 7.1 16.5 10z" />
          <circle cx="13" cy="9.2" r="0.9" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'skins':
      return (
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16.8 10.6c-2.6 2.8-6.4 3.5-9.8 2.2L3.5 15l1.4-4-1.4-3.8L7 9.1c2.5-2 6.8-2.2 9.8 1.5z" />
          <path d="M9.5 7.3l2.2-3.5 1.2 3.6" />
        </svg>
      );
    case 'quests':
      return (
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5.5 3.5h9a1.5 1.5 0 0 1 1.5 1.5v10.5l-3.2-2-2.8 2-2.8-2-3.2 2V5a1.5 1.5 0 0 1 1.5-1.5z" />
          <path d="M7.5 7.5h5M7.5 10.5h3.5" />
        </svg>
      );
    case 'trophies':
      return (
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6.5 4h7v4a3.5 3.5 0 1 1-7 0V4z" />
          <path d="M6.5 5.5H4.2a1.8 1.8 0 0 0 2.3 2.7M13.5 5.5h2.3a1.8 1.8 0 0 1-2.3 2.7" />
          <path d="M10 11.5v3.3M7.2 16.5h5.6" />
        </svg>
      );
  }
}

export function GameFrame({
  activePanel,
  title,
  subtitle,
  titleId,
  testId,
  shortcutKey,
  maxWidthClass = 'max-w-5xl',
  nav,
  headerRight,
  footer,
  onClose,
  children,
}: GameFrameProps) {
  const tabs: Array<{
    id: CaptainPanelId;
    label: string;
    keyHint: string;
    disabled?: boolean;
    badge?: string | null;
    highlight?: boolean;
  }> = [
    {
      id: 'map',
      label: 'Harita',
      keyHint: 'M',
      disabled: nav ? !nav.canOpenMap : true,
    },
    {
      id: 'fish',
      label: 'Balıklar',
      keyHint: 'I',
      badge: nav && nav.fishInStockCount > 0 ? String(nav.fishInStockCount) : null,
    },
    {
      id: 'skins',
      label: 'Kostümler',
      keyHint: 'C',
    },
    {
      id: 'quests',
      label: 'Görevler',
      keyHint: 'Q',
      badge: nav && nav.claimableQuests > 0 ? String(nav.claimableQuests) : null,
      highlight: Boolean(nav && nav.claimableQuests > 0),
    },
    {
      id: 'trophies',
      label: 'Kupalar',
      keyHint: 'T',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-testid={testId}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#020e1a]/86 p-2.5 sm:p-5"
    >
      <div
        className={`animate-modal-enter game-hull-panel relative flex max-h-[93vh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-xl`}
      >
        {/* Sculpted Brass Corner Rivet Brackets */}
        <BrassCorner className="left-1.5 top-1.5 z-20" />
        <BrassCorner className="right-1.5 top-1.5 z-20 rotate-90" />
        <BrassCorner className="bottom-1.5 left-1.5 z-20 -rotate-90" />
        <BrassCorner className="bottom-1.5 right-1.5 z-20 rotate-180" />

        {/* Unified In-Game Captain's Navigation Dock */}
        {nav && (
          <nav
            aria-label="Kaptan Menüsü"
            data-testid="captain-menu-dock"
            className="flex items-center justify-between gap-2 border-b border-[#c49e56]/28 bg-[#041422] px-6 py-2 sm:px-7"
          >
            <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
              {tabs.map((tab) => {
                const isActive = activePanel === tab.id;
                const isDisabled = Boolean(tab.disabled);
                return (
                  <button
                    key={tab.id}
                    type="button"
                    disabled={isDisabled}
                    data-testid={`captain-tab-${tab.id}`}
                    onClick={() => {
                      if (!isActive && !isDisabled) nav.onSwitchPanel(tab.id);
                    }}
                    className={`relative inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-all ${
                      isActive
                        ? 'border border-[#f3d997] bg-gradient-to-b from-[#174d72] to-[#0c314c] text-[#fce7ad] shadow-[inset_0_1px_0_rgba(255,242,202,0.35),0_2px_8px_rgba(2,10,18,0.5)]'
                        : isDisabled
                          ? 'border border-transparent text-[#43687a] cursor-not-allowed'
                          : 'border border-[#8bd8e0]/16 bg-[#08243a] text-[#a7d4e2] hover:border-[#f3d997]/55 hover:text-[#f8f4e8] cursor-pointer'
                    }`}
                  >
                    <PanelIcon panel={tab.id} />
                    <span>{tab.label}</span>
                    <span className="font-mono-num hidden text-[10px] opacity-65 sm:inline">
                      [{tab.keyHint}]
                    </span>
                    {tab.badge && (
                      <span
                        className={`font-mono-num ml-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-sm px-1 text-[10px] font-extrabold ${
                          tab.highlight
                            ? 'bg-[#f3d997] text-[#051d30]'
                            : 'bg-[#195a7a] text-[#dff9ff]'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={`Kapat (${shortcutKey})`}
              className="game-btn-gold inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-extrabold whitespace-nowrap cursor-pointer"
            >
              <span>Oyuna Dön</span>
              <span className="font-mono-num text-[10px] opacity-80">[{shortcutKey}]</span>
            </button>
          </nav>
        )}

        {/* Engraved Maritime Title Crest */}
        <div className="game-hull-header flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#e2be70]/60 bg-gradient-to-b from-[#174d70] to-[#0a2940] text-[#f3d997] shadow-[inset_0_1px_0_rgba(255,245,212,0.3)]">
              <PanelIcon panel={activePanel} />
            </div>
            <div className="min-w-0">
              <h2
                id={titleId}
                className="font-display truncate text-xl font-bold tracking-tight text-[#fbf6e9] sm:text-2xl"
              >
                {title}
              </h2>
              {subtitle && (
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#9ed0de]">
                  {subtitle}
                </div>
              )}
            </div>
          </div>

          {headerRight && <div className="flex items-center gap-3">{headerRight}</div>}
        </div>

        {/* Main Diegetic Content */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>

        {/* Optional Engraved Brass-Trimmed Footer */}
        {footer && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#c49e56]/28 bg-[#041422] px-6 py-2.5 text-xs text-[#9bc9d8] sm:px-8">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

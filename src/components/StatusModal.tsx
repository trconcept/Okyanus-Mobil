import type { HudSnapshot } from '../game/types';

interface StatusModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onOpenCustomizer: () => void;
  onOpenTrophies: () => void;
  onOpenFishInventory: () => void;
  onTitle: () => void;
}

export function StatusModal({
  hud,
  onResume,
  onRestart,
  onOpenCustomizer,
  onOpenTrophies,
  onOpenFishInventory,
  onTitle,
}: StatusModalProps) {
  const isPause = hud.phase === 'paused';
  const isGameOver = hud.phase === 'gameover';
  if (!isPause && !isGameOver) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="status-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#031625]/76 p-5"
    >
      <div className="animate-modal-enter w-full max-w-md rounded-xl border border-[#8bd8e0]/30 bg-[#062236]/96 p-7 shadow-[0_24px_60px_rgba(2,12,22,0.72)]">
        <div className="mb-6">
          <h2
            id="status-modal-title"
            className="font-display text-3xl font-bold tracking-tight text-[#f8f4e8]"
          >
            {isPause ? 'Duraklatıldı' : 'Yolculuk Sona Erdi'}
          </h2>
          {isGameOver && hud.defeatReason && (
            <p className="mt-1.5 text-sm text-[#f2a88c]">{hud.defeatReason}</p>
          )}
          {isPause && (
            <p className="mt-1.5 text-sm text-[#a8d2de]">
              Bölge {hud.zoneIndex} · {hud.zoneName}
            </p>
          )}
        </div>

        {/* 3 Clean Tabular Stat Tiles */}
        <div className="mb-7 grid grid-cols-3 gap-3 border-y border-[#8bd8e0]/16 py-5">
          <div>
            <div className="text-[11px] font-medium text-[#8dc2d1]">Skor</div>
            <div className="font-mono-num mt-1 text-xl font-bold text-[#f8f4e8]">
              {hud.score.toLocaleString('tr-TR')}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-[#8dc2d1]">En İyi</div>
            <div className="font-mono-num mt-1 text-xl font-bold text-[#f3d997]">
              {hud.bestScore.toLocaleString('tr-TR')}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-[#8dc2d1]">Keşfedilen Ada</div>
            <div className="font-mono-num mt-1 text-xl font-bold text-[#8fe3e8]">
              {hud.islandsCharted}
            </div>
          </div>
        </div>

        {/* Focused Action Buttons */}
        <div className="flex flex-col gap-2.5">
          {isPause ? (
            <>
              <button
                type="button"
                onClick={onResume}
                className="flex min-h-[46px] w-full items-center justify-center rounded-lg bg-[#f3d997] px-5 py-2.5 text-sm font-bold text-[#052034] transition-colors duration-150 hover:bg-[#fae4ae] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffffff] cursor-pointer"
              >
                Devam Et
              </button>
              <button
                type="button"
                onClick={onOpenCustomizer}
                className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-[#8bd8e0]/28 bg-[#09314d] px-4 py-2 text-sm font-semibold text-[#e6f5f7] transition-colors duration-150 hover:border-[#f3d997]/65 hover:text-[#f3d997] cursor-pointer"
              >
                Köpekbalığını Özelleştir
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onOpenTrophies}
                  className="flex min-h-[42px] items-center justify-center rounded-lg border border-[#8bd8e0]/24 bg-[#082c45] px-3 py-2 text-xs font-semibold text-[#f3d997] transition-colors duration-150 hover:border-[#f3d997]/65 cursor-pointer"
                >
                  Başarımlar
                </button>
                <button
                  type="button"
                  onClick={onOpenFishInventory}
                  className="flex min-h-[42px] items-center justify-center rounded-lg border border-[#8bd8e0]/24 bg-[#082c45] px-3 py-2 text-xs font-semibold text-[#8fe3e8] transition-colors duration-150 hover:border-[#8fe3e8]/65 cursor-pointer"
                >
                  Balık Envanteri
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onRestart}
                  className="flex min-h-[44px] items-center justify-center rounded-lg border border-[#8bd8e0]/24 bg-[#072940] px-4 py-2 text-sm font-medium text-[#d8eef2] transition-colors duration-150 hover:border-[#f3d997]/60 hover:text-[#f3d997] cursor-pointer"
                >
                  Yeniden Başla
                </button>
                <button
                  type="button"
                  onClick={onTitle}
                  className="flex min-h-[44px] items-center justify-center rounded-lg border border-[#8bd8e0]/20 bg-transparent px-4 py-2 text-sm font-medium text-[#b5dae4] transition-colors duration-150 hover:border-[#8bd8e0]/45 hover:text-[#ffffff] cursor-pointer"
                >
                  Ana Menü
                </button>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                data-start="true"
                onClick={onRestart}
                className="flex min-h-[46px] w-full items-center justify-center rounded-lg bg-[#f3d997] px-5 py-2.5 text-sm font-bold text-[#052034] transition-colors duration-150 hover:bg-[#fae4ae] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffffff] cursor-pointer"
              >
                Tekrar Oyna
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onOpenTrophies}
                  className="flex min-h-[42px] items-center justify-center rounded-lg border border-[#8bd8e0]/24 bg-[#082c45] px-3 py-2 text-xs font-semibold text-[#f3d997] transition-colors duration-150 hover:border-[#f3d997]/65 cursor-pointer"
                >
                  Başarımlar
                </button>
                <button
                  type="button"
                  onClick={onOpenFishInventory}
                  className="flex min-h-[42px] items-center justify-center rounded-lg border border-[#8bd8e0]/24 bg-[#082c45] px-3 py-2 text-xs font-semibold text-[#8fe3e8] transition-colors duration-150 hover:border-[#8fe3e8]/65 cursor-pointer"
                >
                  Balık Envanteri
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onOpenCustomizer}
                  className="flex min-h-[44px] items-center justify-center rounded-lg border border-[#8bd8e0]/28 bg-[#09314d] px-4 py-2 text-sm font-semibold text-[#e6f5f7] transition-colors duration-150 hover:border-[#f3d997]/65 hover:text-[#f3d997] cursor-pointer"
                >
                  Kostümler
                </button>
                <button
                  type="button"
                  onClick={onTitle}
                  className="flex min-h-[44px] items-center justify-center rounded-lg border border-[#8bd8e0]/22 bg-transparent px-4 py-2 text-sm font-medium text-[#b5dae4] transition-colors duration-150 hover:border-[#8bd8e0]/45 hover:text-[#ffffff] cursor-pointer"
                >
                  Ana Menü
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

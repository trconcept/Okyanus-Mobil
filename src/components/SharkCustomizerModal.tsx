import { useEffect, useMemo, useRef, useState } from 'react';
import { isSoftwareRenderer } from '../game/mapProjection';
import { drawSharkAvatar } from '../game/renderer';
import {
  SHARK_SKINS,
  evaluateSkinUnlockProgress,
  getSharkSkin,
  type SharkProfile,
  type SharkSkinCategory,
  type SharkSkinId,
} from '../game/skins';
import { GameFrame, type CaptainNavMeta } from './GameFrame';

interface SharkCustomizerModalProps {
  profile: SharkProfile;
  forceUnlockAll?: boolean;
  nav?: CaptainNavMeta;
  onSelectSkin: (skinId: SharkSkinId) => void;
  onPreviewSound?: () => void;
  onClose: () => void;
}

type FilterTab = 'all' | SharkSkinCategory;

function SharkPortholeTank({ skinId, locked }: { skinId: SharkSkinId; locked: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isSoftware = isSoftwareRenderer();
    const skin = getSharkSkin(skinId);
    let rafId = 0;
    let timerId: number | null = null;
    let active = true;
    const startMs = performance.now();

    const drawFrame = (nowMs: number) => {
      if (!active) return;
      const frameStart = performance.now();
      const t = (nowMs - startMs) / 1000;
      const dpr = isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      const cssW = canvas.clientWidth || 240;
      const cssH = canvas.clientHeight || 240;
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Luminous porthole abyssal / coral viewing basin
      const bg = ctx.createRadialGradient(
        cssW * 0.45,
        cssH * 0.36,
        12,
        cssW * 0.5,
        cssH * 0.5,
        Math.max(cssW, cssH) * 0.65
      );
      if (skin.category === 'rare') {
        bg.addColorStop(0, '#124669');
        bg.addColorStop(0.58, '#07243b');
        bg.addColorStop(1, '#031220');
      } else {
        bg.addColorStop(0, '#196b86');
        bg.addColorStop(0.6, '#0b3c57');
        bg.addColorStop(1, '#041c2e');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cssW, cssH);

      // Soft descending underwater light shafts
      ctx.save();
      ctx.fillStyle = 'rgba(182, 245, 255, 0.06)';
      for (let r = 0; r < 3; r++) {
        const rx = cssW * (0.24 + r * 0.25) + Math.sin(t * 0.7 + r) * 8;
        ctx.beginPath();
        ctx.moveTo(rx - 14, 0);
        ctx.lineTo(rx + 18, 0);
        ctx.lineTo(rx + 46, cssH);
        ctx.lineTo(rx + 2, cssH);
        ctx.closePath();
        ctx.fill();
      }

      // Smooth current streaks
      ctx.strokeStyle =
        skin.category === 'rare'
          ? 'rgba(130, 224, 240, 0.16)'
          : 'rgba(182, 238, 244, 0.18)';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const speed = 44 + (i % 3) * 16;
        const rawX = cssW + 90 - ((t * speed + i * 68) % (cssW + 130));
        const y = 28 + i * ((cssH - 56) / 5) + Math.sin(t * 1.5 + i) * 4;
        ctx.beginPath();
        ctx.moveTo(rawX, y);
        ctx.quadraticCurveTo(rawX + 24, y - 4, rawX + 48, y);
        ctx.stroke();
      }

      // Rising oxygen bubbles
      ctx.fillStyle = 'rgba(218, 250, 255, 0.3)';
      for (let b = 0; b < 7; b++) {
        const bx = 30 + ((b * 46 + Math.sin(t * 1.1 + b) * 10) % Math.max(40, cssW - 44));
        const by = cssH - ((t * (18 + b * 4) + b * 39) % (cssH + 16));
        ctx.beginPath();
        ctx.arc(bx, by, 1.4 + (b % 2) * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      const centerX = cssW * 0.54;
      const centerY = cssH * 0.52 + Math.sin(t * 2.2) * 5;
      const tailSweep = Math.sin(t * 6.5) * 7.5;

      // Flowing wake behind shark
      ctx.save();
      ctx.strokeStyle = skin.palette.wakeTint;
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(centerX - 38, centerY + tailSweep * 0.4);
      ctx.quadraticCurveTo(
        centerX - 82,
        centerY - tailSweep * 0.85,
        centerX - 130,
        centerY + tailSweep * 0.35
      );
      ctx.stroke();
      ctx.restore();

      // Scaled animated shark avatar
      ctx.save();
      ctx.translate(centerX, centerY);
      const scale = Math.min(2.1, Math.max(1.5, cssW / 128));
      ctx.scale(scale, scale);

      ctx.save();
      ctx.translate(4, 7);
      ctx.fillStyle = 'rgba(2, 12, 22, 0.42)';
      ctx.beginPath();
      ctx.ellipse(-2, 0, 27, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      drawSharkAvatar(ctx, {
        skinId,
        time: t,
        tailSweep,
        showSurfaceWake: false,
      });
      ctx.restore();

      // Subtle porthole glass specular arc
      ctx.save();
      ctx.strokeStyle = 'rgba(220, 250, 255, 0.16)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cssW * 0.5, cssH * 0.5, Math.min(cssW, cssH) * 0.43, -Math.PI * 0.82, -Math.PI * 0.38);
      ctx.stroke();
      ctx.restore();

      const frameMs = performance.now() - frameStart;
      if (isSoftware || frameMs > 20) {
        timerId = window.setTimeout(() => {
          timerId = null;
          if (active) rafId = requestAnimationFrame(drawFrame);
        }, isSoftware ? 75 : 20);
      } else {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      if (timerId !== null) clearTimeout(timerId);
    };
  }, [skinId]);

  return (
    <div className="relative mx-auto flex items-center justify-center py-1">
      {/* Riveted Brass Porthole Frame */}
      <div className="game-porthole-ring relative h-[210px] w-[210px] overflow-hidden rounded-full bg-[#041828] sm:h-[224px] sm:w-[224px]">
        <canvas
          ref={canvasRef}
          data-testid="shark-preview-canvas"
          aria-label="Seçili köpekbalığı canlı önizlemesi"
          className="block h-full w-full"
        />
        {locked && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-sm border border-[#f3d997]/45 bg-[#041828]/92 px-2.5 py-0.5 text-[11px] font-bold text-[#f3d997]">
            <svg
              viewBox="0 0 20 20"
              className="h-3.5 w-3.5 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              aria-hidden="true"
            >
              <rect x="4" y="9" width="12" height="8" rx="1.5" />
              <path d="M6.5 9V6.5a3.5 3.5 0 0 1 7 0V9" />
            </svg>
            <span>Kilitli</span>
          </div>
        )}
      </div>

      {/* Brass Porthole Rivets */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <span
          key={deg}
          aria-hidden="true"
          className="pointer-events-none absolute h-2 w-2 rounded-full border border-[#523912] bg-[#f3d997]"
          style={{
            transform: `rotate(${deg}deg) translateY(-106px)`,
          }}
        />
      ))}
    </div>
  );
}

export function SharkCustomizerModal({
  profile,
  forceUnlockAll = false,
  nav,
  onSelectSkin,
  onPreviewSound,
  onClose,
}: SharkCustomizerModalProps) {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [previewId, setPreviewId] = useState<SharkSkinId>(profile.selectedSkinId);

  useEffect(() => {
    setPreviewId(profile.selectedSkinId);
  }, [profile.selectedSkinId]);

  const previewSkin = useMemo(() => getSharkSkin(previewId), [previewId]);
  const previewProgress = useMemo(
    () => evaluateSkinUnlockProgress(previewSkin, profile, forceUnlockAll),
    [previewSkin, profile, forceUnlockAll]
  );

  const visibleSkins = useMemo(() => {
    if (filter === 'all') return SHARK_SKINS;
    return SHARK_SKINS.filter((s) => s.category === filter);
  }, [filter]);

  const unlockedCount = useMemo(
    () =>
      SHARK_SKINS.filter((s) => evaluateSkinUnlockProgress(s, profile, forceUnlockAll).unlocked)
        .length,
    [profile, forceUnlockAll]
  );

  const isEquipped = profile.selectedSkinId === previewSkin.id;

  const handleCardClick = (skinId: SharkSkinId, unlocked: boolean) => {
    setPreviewId(skinId);
    onPreviewSound?.();
    if (unlocked) {
      onSelectSkin(skinId);
    }
  };

  return (
    <GameFrame
      activePanel="skins"
      title="Köpekbalığı Tersanesi"
      titleId="customizer-title"
      testId="shark-customizer-modal"
      shortcutKey="C"
      nav={nav}
      onClose={onClose}
      subtitle={
        <>
          <span>
            Koleksiyon{' '}
            <strong className="font-mono-num text-[#f3d997]">
              {unlockedCount}/{SHARK_SKINS.length}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>Doğal paletler ve açılabilir nadir okyanus kostümleri</span>
        </>
      }
      footer={
        <>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#a5d0dc]">
            <span>
              İnci{' '}
              <strong className="font-mono-num text-[#f8f4e8]">
                {profile.totalPearls.toLocaleString('tr-TR')}
              </strong>
            </span>
            <span>
              Ada{' '}
              <strong className="font-mono-num text-[#f8f4e8]">
                {profile.totalIslands.toLocaleString('tr-TR')}
              </strong>
            </span>
            <span>
              Mini Boss Kaçışı{' '}
              <strong className="font-mono-num text-[#f8f4e8]">{profile.bossesEvaded}</strong>
            </span>
            <span>
              En İyi{' '}
              <strong className="font-mono-num text-[#f3d997]">
                {profile.bestScore.toLocaleString('tr-TR')}
              </strong>
            </span>
          </div>
          <span className="hidden text-[11px] text-[#78afc0] sm:inline">Esc / C: Kapat</span>
        </>
      }
    >
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 sm:p-5 md:grid-cols-[0.95fr_1.45fr]">
        {/* Left Column: Riveted Brass Porthole Tank & Equip Console */}
        <div className="game-hull-well flex flex-col justify-between gap-4 rounded-lg p-4">
          <div className="flex flex-col items-center text-center">
            <SharkPortholeTank skinId={previewSkin.id} locked={!previewProgress.unlocked} />

            <div className="mt-3 flex items-center gap-2 text-xs text-[#9ecdd9]">
              <span
                className={
                  previewSkin.category === 'rare'
                    ? 'font-bold text-[#f3d997]'
                    : 'font-semibold text-[#8fe3e8]'
                }
              >
                {previewSkin.rarityLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isEquipped
                  ? 'Kuşanılı'
                  : previewProgress.unlocked
                    ? 'Hazır'
                    : 'Kilitli'}
              </span>
            </div>

            <h3
              data-testid="customizer-preview-name"
              className="font-display mt-0.5 text-2xl font-bold text-[#fbf6e9]"
            >
              {previewSkin.name}
            </h3>

            <p className="mt-1.5 text-xs leading-relaxed text-[#c6e2eb]">
              {previewSkin.description}
            </p>
          </div>

          <div className="border-t border-[#8bd8e0]/16 pt-3.5">
            {previewProgress.unlocked ? (
              <button
                type="button"
                data-testid="customizer-equip-btn"
                disabled={isEquipped}
                onClick={() => {
                  onPreviewSound?.();
                  onSelectSkin(previewSkin.id);
                }}
                className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md px-5 py-2 text-sm font-extrabold whitespace-nowrap ${
                  isEquipped
                    ? 'border border-[#f3d997]/45 bg-[#092d47] text-[#f3d997] cursor-default'
                    : 'game-btn-gold cursor-pointer'
                }`}
              >
                {isEquipped ? (
                  <>
                    <svg
                      viewBox="0 0 20 20"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M4.5 10.5l3.5 3.5 7.5-8" />
                    </svg>
                    <span>Seçili Kostüm</span>
                  </>
                ) : (
                  <span>Kostümü Kuşan</span>
                )}
              </button>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#f3d997]">
                    {previewSkin.unlockRequirementLabel}
                  </span>
                  <span className="font-mono-num text-[#cbe5ec]">
                    {previewProgress.progressText}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-sm border border-[#8bd8e0]/20 bg-[#031321]">
                  <div
                    className="h-full origin-left bg-gradient-to-r from-[#d69f3a] to-[#fce5a4] transition-transform duration-200"
                    style={{ transform: `scaleX(${Math.max(0.03, previewProgress.ratio)})` }}
                  />
                </div>
                <p className="text-[11px] text-[#8bc1d1]">
                  Seferlerde ilerledikçe bu nadir kostüm otomatik açılır.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Category Switches + Recessed Kostüm Dolabı Grid */}
        <div className="game-hull-well flex flex-col gap-3 rounded-lg p-3.5 sm:p-4">
          <div
            role="tablist"
            aria-label="Kostüm kategorileri"
            className="grid grid-cols-3 gap-1.5"
          >
            {(
              [
                { id: 'all', label: 'Tümü' },
                { id: 'palette', label: 'Renk Paletleri' },
                { id: 'rare', label: 'Nadir Kostümler' },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    onPreviewSound?.();
                    setFilter(tab.id);
                  }}
                  className={`min-h-[36px] rounded-md px-2.5 py-1.5 text-xs font-extrabold whitespace-nowrap cursor-pointer ${
                    active ? 'game-btn-gold' : 'game-btn-hull'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {visibleSkins.map((skin) => {
              const prog = evaluateSkinUnlockProgress(skin, profile, forceUnlockAll);
              const selectedForPreview = previewSkin.id === skin.id;
              const equipped = profile.selectedSkinId === skin.id;

              return (
                <button
                  key={skin.id}
                  type="button"
                  data-testid={`skin-card-${skin.id}`}
                  onClick={() => handleCardClick(skin.id, prog.unlocked)}
                  aria-label={`${skin.name} — ${skin.rarityLabel}${equipped ? ', seçili' : prog.unlocked ? ', açık' : ', kilitli'}`}
                  className={`flex h-full flex-col justify-between gap-2.5 rounded-lg p-3 text-left cursor-pointer ${
                    selectedForPreview ? 'game-slot-selected' : 'game-slot'
                  } ${!prog.unlocked && !selectedForPreview ? 'opacity-80' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-[#fbf6e9]">
                        {skin.name}
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-[#98cad6]">
                        <span
                          className={
                            skin.category === 'rare' ? 'font-semibold text-[#f3d997]' : ''
                          }
                        >
                          {skin.rarityLabel}
                        </span>
                        {!prog.unlocked && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="font-mono-num text-[#f3d997]">
                              {prog.progressText}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {equipped ? (
                      <span
                        aria-hidden="true"
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border border-[#f3d997]/60 bg-[#174d72] text-[#f7df99]"
                      >
                        <svg
                          viewBox="0 0 20 20"
                          className="h-3.5 w-3.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M4.5 10.5l3.5 3.5 7.5-8" />
                        </svg>
                      </span>
                    ) : !prog.unlocked ? (
                      <span
                        aria-hidden="true"
                        className="flex h-6 w-6 shrink-0 items-center justify-center text-[#7ca9b8]"
                      >
                        <svg
                          viewBox="0 0 20 20"
                          className="h-3.5 w-3.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.9"
                        >
                          <rect x="4" y="9" width="12" height="8" rx="1.5" />
                          <path d="M6.5 9V6.5a3.5 3.5 0 0 1 7 0V9" />
                        </svg>
                      </span>
                    ) : null}
                  </div>

                  {/* Sculpted Fin-Tone Swatch Strip */}
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    {skin.palette.swatches.map((hex, i) => (
                      <span
                        key={i}
                        className="h-3.5 flex-1 rounded-xs border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </GameFrame>
  );
}

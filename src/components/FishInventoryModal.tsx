import { useState } from 'react';
import {
  canCraftFishBuff,
  FISH_CRAFT_RECIPES,
  FISH_SPECIES,
  getDiscoveredFishCount,
  getFishSpecies,
  getTotalFishInStock,
  type FishBuffId,
  type FishCraftRecipe,
  type FishInventoryState,
  type FishSpeciesDefinition,
  type FishSpeciesId,
} from '../game/fish';
import { GameFrame, type CaptainNavMeta } from './GameFrame';

interface FishInventoryModalProps {
  inventory: FishInventoryState;
  totalPearls: number;
  nav?: CaptainNavMeta;
  onTradeFish: (
    speciesId: FishSpeciesId,
    quantity?: number
  ) => { pearlsEarned: number; tradedCount: number };
  onCraftBuff: (
    buffId: FishBuffId
  ) => { crafted: boolean; recipe: FishCraftRecipe | null };
  onClose: () => void;
}

const RARITY_COLOR: Record<FishSpeciesDefinition['rarity'], string> = {
  common: '#b8dce6',
  uncommon: '#7ae8d4',
  rare: '#8ed8ff',
  epic: '#f3d997',
  legendary: '#ff958a',
};

function FishIllustration({
  species,
  discovered,
  sizeClass = 'h-12 w-24',
  animated = false,
}: {
  species: FishSpeciesDefinition;
  discovered: boolean;
  sizeClass?: string;
  animated?: boolean;
}) {
  const body = discovered ? species.bodyColor : '#173245';
  const accent = discovered ? species.accentColor : '#274960';
  const fin = discovered ? species.finColor : '#102433';

  return (
    <svg
      viewBox="0 0 72 36"
      className={`${sizeClass} shrink-0 ${animated && discovered ? 'animate-fish-float' : ''}`}
      aria-hidden="true"
    >
      {discovered && species.glowColor && (
        <ellipse cx="38" cy="18" rx="26" ry="12" fill={species.glowColor} opacity="0.38" />
      )}
      <path
        d={
          species.id === 'abyssal_oarfish'
            ? 'M20 18 L5 9 L11 18 L5 27 Z'
            : 'M24 18 L11 10 L16 18 L11 26 Z'
        }
        fill={fin}
      />
      <path d="M32 10 L42 5 L45 11 Z" fill={fin} />
      <path d="M34 25 L41 30 L44 25 Z" fill={fin} />
      <ellipse
        cx="41"
        cy="18"
        rx={species.id === 'abyssal_oarfish' ? 22 : 18}
        ry={species.id === 'abyssal_oarfish' ? 5.8 : 8.4}
        fill={body}
        stroke="#051c2d"
        strokeWidth="1.2"
      />
      {discovered && species.id === 'clownfish' && (
        <>
          <rect x="44" y="10.5" width="3.8" height="15" rx="1.2" fill={accent} />
          <rect x="33" y="11" width="3.4" height="14" rx="1.2" fill={accent} />
        </>
      )}
      {discovered && species.id === 'lanternfish' && (
        <>
          <circle cx="31" cy="20" r="1.6" fill={accent} />
          <circle cx="37" cy="21" r="1.6" fill={accent} />
          <circle cx="43" cy="21" r="1.6" fill={accent} />
          <circle cx="49" cy="19.8" r="1.6" fill={accent} />
        </>
      )}
      {discovered && species.id === 'abyssal_oarfish' && (
        <path
          d="M57 15 L66 7 M56 17 L64 11"
          stroke={accent}
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}
      {discovered &&
        species.id !== 'clownfish' &&
        species.id !== 'lanternfish' &&
        species.id !== 'abyssal_oarfish' && (
          <ellipse cx="44" cy="15.5" rx="10" ry="2.2" fill={accent} opacity="0.72" />
        )}
      <circle cx="52" cy="16" r="1.9" fill={discovered ? '#061a29' : '#395d74'} />
      {discovered && <circle cx="52.6" cy="15.4" r="0.65" fill="#ffffff" />}
    </svg>
  );
}

function BuffEmblem({ id, color }: { id: FishBuffId; color: string }) {
  return (
    <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0" fill="none" aria-hidden="true">
      <rect
        x="2"
        y="2"
        width="32"
        height="32"
        rx="7"
        fill="#051c2e"
        stroke={color}
        strokeWidth="1.6"
        opacity="0.9"
      />
      {id === 'glacial_shield' && (
        <path
          d="M18 8l8 3.5v6.5c0 5.2-3.4 8.5-8 10.2-4.6-1.7-8-5-8-10.2v-6.5L18 8z"
          fill={color}
          fillOpacity="0.22"
          stroke={color}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      )}
      {id === 'swift_current' && (
        <path
          d="M9 15c3.5-3 7.5-3 11 0s7.5 3 8-1M9 22c3.5-3 7.5-3 11 0s7.5 3 8-1"
          stroke={color}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      )}
      {id === 'volcanic_surge' && (
        <path
          d="M19.5 8l-8 11.2h6.2L16.5 28l8-11.2h-6.2L19.5 8z"
          fill={color}
          fillOpacity="0.26"
          stroke={color}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      )}
      {id === 'pearl_magnet' && (
        <path
          d="M12 10v8a6 6 0 0 0 12 0v-8M12 13h3M21 13h3"
          stroke={color}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

export function FishInventoryModal({
  inventory,
  totalPearls,
  nav,
  onTradeFish,
  onCraftBuff,
  onClose,
}: FishInventoryModalProps) {
  const [activeTab, setActiveTab] = useState<'species' | 'craft'>('species');
  const [selectedSpeciesId, setSelectedSpeciesId] = useState<FishSpeciesId>(() => {
    const firstStocked = FISH_SPECIES.find((s) => (inventory.species[s.id]?.inInventory ?? 0) > 0);
    const firstDiscovered = FISH_SPECIES.find((s) => inventory.species[s.id]?.discovered);
    return firstStocked?.id ?? firstDiscovered?.id ?? 'sardine';
  });
  const [feedback, setFeedback] = useState<string | null>(null);

  const discoveredCount = getDiscoveredFishCount(inventory);
  const stockCount = getTotalFishInStock(inventory);

  const selectedSpecies = getFishSpecies(selectedSpeciesId);
  const selectedRec = inventory.species[selectedSpecies.id];
  const selectedDiscovered = selectedRec?.discovered ?? false;
  const selectedStock = selectedRec?.inInventory ?? 0;
  const selectedCaught = selectedRec?.caughtTotal ?? 0;

  const handleTrade = (species: FishSpeciesDefinition, qty = 1) => {
    const res = onTradeFish(species.id, qty);
    if (res.tradedCount > 0) {
      setFeedback(
        `${res.tradedCount}× ${species.name} takas edildi: +${res.pearlsEarned} İnci kazanıldı.`
      );
    }
  };

  const handleCraft = (recipe: FishCraftRecipe) => {
    const res = onCraftBuff(recipe.id);
    if (res.crafted) {
      setFeedback(`${recipe.name} hazırlandı ve sefer güçlendirmelerine eklendi.`);
    }
  };

  const getActiveBuffCount = (id: FishBuffId): number => {
    if (id === 'glacial_shield') return inventory.activeBuffs.shieldCharges;
    if (id === 'swift_current') return inventory.activeBuffs.swiftCurrentRuns;
    if (id === 'volcanic_surge') return inventory.activeBuffs.volcanicSurgeRuns;
    return inventory.activeBuffs.pearlMagnetRuns;
  };

  const getRequirementLabel = (recipe: FishCraftRecipe): string => {
    if (recipe.costType === 'any_common') {
      const stock =
        (inventory.species.sardine?.inInventory ?? 0) +
        (inventory.species.clownfish?.inInventory ?? 0) +
        (inventory.species.mackerel?.inInventory ?? 0);
      return `${recipe.requiredCount} Kıyı Balığı (Stok: ${stock})`;
    }
    const sp = getFishSpecies(recipe.requiredSpeciesId);
    const have = inventory.species[sp.id]?.inInventory ?? 0;
    return `${recipe.requiredCount}× ${sp.name} (Stok: ${have})`;
  };

  return (
    <GameFrame
      activePanel="fish"
      title="Balık Kasası & Güçlendirme Tezgahı"
      titleId="fish-inventory-title"
      testId="fish-inventory-modal"
      shortcutKey="I"
      nav={nav}
      onClose={onClose}
      subtitle={
        <>
          <span data-testid="fish-discovered-count" className="font-mono-num font-semibold text-[#8fe3e8]">
            {discoveredCount} / {FISH_SPECIES.length} Tür Keşfedildi
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">Ağda: {stockCount} Balık</span>
          <span aria-hidden="true">·</span>
          <span data-testid="fish-pearl-total" className="font-mono-num font-semibold text-[#f3d997]">
            {totalPearls} İnci
          </span>
        </>
      }
      headerRight={
        <div role="tablist" aria-label="Balık Envanteri Sekmeleri" className="flex items-center gap-1.5">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'species'}
            data-testid="fish-tab-species"
            onClick={() => setActiveTab('species')}
            className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-extrabold whitespace-nowrap cursor-pointer ${
              activeTab === 'species' ? 'game-btn-gold' : 'game-btn-hull'
            }`}
          >
            Balık Kasası ({discoveredCount}/{FISH_SPECIES.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'craft'}
            data-testid="fish-tab-craft"
            onClick={() => setActiveTab('craft')}
            className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-extrabold whitespace-nowrap cursor-pointer ${
              activeTab === 'craft' ? 'game-btn-aqua' : 'game-btn-hull'
            }`}
          >
            Tezgah &amp; Güçlendirme
          </button>
        </div>
      }
      footer={
        <>
          {feedback ? (
            <span data-testid="fish-feedback" className="font-semibold text-[#f7df99]">
              {feedback}
            </span>
          ) : (
            <span>Bir balık slotunu seçip incele, İnciye çevir veya sefer güçlendirmesi hazırla.</span>
          )}
          <span className="hidden text-[11px] text-[#78afc0] sm:inline">Esc / I: Kapat</span>
        </>
      }
    >
      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
        {activeTab === 'species' ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.35fr_0.95fr]">
            {/* Left: Recessed 4x2 Specimen Locker Grid */}
            <div className="game-hull-well rounded-lg p-3 sm:p-4">
              <div className="mb-2.5 flex items-center justify-between text-[11px] font-bold tracking-wider text-[#8fc7d6] uppercase">
                <span>Örnek Dolabı (8 Okyanus Türü)</span>
                <span className="font-mono-num text-[#f3d997]">Stok: {stockCount}</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {FISH_SPECIES.map((sp) => {
                  const rec = inventory.species[sp.id];
                  const discovered = rec?.discovered ?? false;
                  const inStock = rec?.inInventory ?? 0;
                  const isSelected = selectedSpecies.id === sp.id;
                  const rarityHex = RARITY_COLOR[sp.rarity];

                  return (
                    <div
                      key={sp.id}
                      data-testid={`fish-card-${sp.id}`}
                      onClick={() => setSelectedSpeciesId(sp.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedSpeciesId(sp.id);
                        }
                      }}
                      className={`relative flex flex-col items-center justify-between gap-1.5 rounded-lg p-2.5 text-center cursor-pointer ${
                        isSelected ? 'game-slot-selected' : 'game-slot'
                      }`}
                    >
                      {/* Top Rarity Indicator & Corner Stock Badge */}
                      <div className="flex w-full items-center justify-between gap-1 text-[10px]">
                        <span
                          className="h-2 w-2 rounded-xs"
                          style={{ backgroundColor: discovered ? rarityHex : '#325368' }}
                          title={sp.rarityLabel}
                        />
                        <span
                          className={`font-mono-num rounded-sm px-1.5 py-0.5 text-[10px] font-extrabold ${
                            inStock > 0
                              ? 'bg-[#124969] text-[#f7df99]'
                              : 'bg-[#041422] text-[#557c8f]'
                          }`}
                        >
                          ×{inStock}
                        </span>
                      </div>

                      {/* Recessed Aquarium Cell Illustration */}
                      <div className="flex h-12 w-full items-center justify-center">
                        <FishIllustration
                          species={sp}
                          discovered={discovered}
                          sizeClass="h-11 w-20"
                          animated={isSelected}
                        />
                      </div>

                      <div className="w-full truncate text-xs font-bold text-[#f4f7f8]">
                        {discovered ? sp.name : '???'}
                      </div>

                      {/* Quick Inline Pearl Trade Trigger */}
                      <button
                        type="button"
                        disabled={inStock <= 0}
                        data-testid={`trade-fish-${sp.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedSpeciesId(sp.id);
                          handleTrade(sp, 1);
                        }}
                        className={`mt-0.5 flex min-h-[30px] w-full items-center justify-center gap-1 rounded-sm px-2 py-1 text-[11px] font-extrabold whitespace-nowrap ${
                          inStock > 0 ? 'game-btn-gold cursor-pointer' : 'game-btn-disabled'
                        }`}
                      >
                        <span className="font-mono-num">+{sp.pearlValue} İnci</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Illuminated Live Specimen Viewing Basin & Exchange Console */}
            <div className="game-hull-well flex flex-col justify-between gap-4 rounded-lg p-4">
              <div>
                {/* Recessed Glass Viewing Tank */}
                <div className="relative flex h-36 flex-col items-center justify-center overflow-hidden rounded-lg border-2 border-[#7ac9d8]/35 bg-gradient-to-b from-[#0d4363] via-[#072b44] to-[#041828] shadow-[inset_0_8px_24px_rgba(2,11,20,0.85)]">
                  <div className="pointer-events-none absolute left-3 top-2.5 flex items-center gap-2 text-[10px] font-bold tracking-wider uppercase">
                    <span
                      style={{
                        color: selectedDiscovered ? RARITY_COLOR[selectedSpecies.rarity] : '#6b94a6',
                      }}
                    >
                      {selectedSpecies.rarityLabel}
                    </span>
                    <span className="text-[#6aa5b8]">·</span>
                    <span className="text-[#9fd3e2]">{selectedSpecies.habitat}</span>
                  </div>

                  <FishIllustration
                    species={selectedSpecies}
                    discovered={selectedDiscovered}
                    sizeClass="h-20 w-44"
                    animated
                  />

                  <div className="pointer-events-none absolute bottom-2 right-3 font-mono-num text-[11px] font-semibold text-[#8ed4e4]">
                    Yakalanan: {selectedCaught}
                  </div>
                </div>

                {/* Engraved Specimen Plaque */}
                <div className="mt-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-xl font-bold text-[#fbf6e9]">
                      {selectedDiscovered ? selectedSpecies.name : 'Keşfedilmemiş Tür'}
                    </h3>
                    <span className="font-mono-num text-xs font-bold text-[#f7df99]">
                      Değer: +{selectedSpecies.pearlValue} İnci
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#bddde6]">
                    {selectedDiscovered
                      ? selectedSpecies.description
                      : `${selectedSpecies.habitat} sularında yüzerek bu türü keşfet ve +5 İnci ilk keşif bonusu kazan.`}
                  </p>
                </div>
              </div>

              {/* Tactile Exchange Controls */}
              <div className="space-y-2.5 border-t border-[#8bd8e0]/16 pt-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#98cad8]">Kasadaki Mevcut Stok</span>
                  <span className="font-mono-num text-sm font-extrabold text-[#f8f4e8]">
                    {selectedStock} Adet
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={selectedStock <= 0}
                    onClick={() => handleTrade(selectedSpecies, 1)}
                    className={`min-h-[40px] rounded-md px-3 py-2 text-xs font-extrabold whitespace-nowrap ${
                      selectedStock > 0 ? 'game-btn-gold cursor-pointer' : 'game-btn-disabled'
                    }`}
                  >
                    1 Takas (+{selectedSpecies.pearlValue})
                  </button>
                  <button
                    type="button"
                    disabled={selectedStock <= 1}
                    onClick={() => handleTrade(selectedSpecies, selectedStock)}
                    className={`min-h-[40px] rounded-md px-3 py-2 text-xs font-extrabold whitespace-nowrap ${
                      selectedStock > 1 ? 'game-btn-aqua cursor-pointer' : 'game-btn-disabled'
                    }`}
                  >
                    Hepsini Çevir (+{selectedStock * selectedSpecies.pearlValue})
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Tab 2: Tactile Expedition Alchemy & Buff Workbench */
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {FISH_CRAFT_RECIPES.map((recipe) => {
              const craftable = canCraftFishBuff(inventory, recipe);
              const activeCount = getActiveBuffCount(recipe.id);

              return (
                <div
                  key={recipe.id}
                  data-testid={`craft-card-${recipe.id}`}
                  className="game-hull-well flex flex-col justify-between gap-4 rounded-lg p-4"
                >
                  <div className="flex items-start gap-3">
                    <BuffEmblem id={recipe.id} color={recipe.accentColor} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="truncate font-display text-base font-bold text-[#fbf6e9]">
                          {recipe.name}
                        </h3>
                        <span
                          data-testid={`buff-count-${recipe.id}`}
                          className="font-mono-num shrink-0 text-xs font-bold whitespace-nowrap"
                          style={{ color: recipe.accentColor }}
                        >
                          {activeCount}/3
                        </span>
                      </div>

                      {/* 3-Pip Tactile Charge Meter */}
                      <div className="mt-1.5 flex items-center gap-1.5" aria-hidden="true">
                        {[0, 1, 2].map((pip) => (
                          <span
                            key={pip}
                            className="h-2 flex-1 rounded-[2px] border border-white/15"
                            style={{
                              backgroundColor: pip < activeCount ? recipe.accentColor : '#061a2a',
                            }}
                          />
                        ))}
                      </div>

                      <div
                        className="mt-2 text-xs font-bold"
                        style={{ color: recipe.accentColor }}
                      >
                        {recipe.effectLabel}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#b2d6e0]">
                        {recipe.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#8bd8e0]/16 pt-3">
                    <div className="text-[11px] font-semibold text-[#a5d4e2]">
                      <span className="text-[#78afc0]">Malzeme: </span>
                      <span>{getRequirementLabel(recipe)}</span>
                    </div>
                    <button
                      type="button"
                      disabled={!craftable || activeCount >= 3}
                      data-testid={`craft-buff-${recipe.id}`}
                      onClick={() => handleCraft(recipe)}
                      className={`min-h-[38px] rounded-md px-4 py-1.5 text-xs font-extrabold whitespace-nowrap ${
                        craftable && activeCount < 3
                          ? 'game-btn-aqua cursor-pointer'
                          : 'game-btn-disabled'
                      }`}
                    >
                      {activeCount >= 3 ? 'Tam Yüklü' : 'Güçlendirme Hazırla'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </GameFrame>
  );
}

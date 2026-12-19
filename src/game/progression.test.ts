import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyLifetimeStatDeltas,
  createDefaultTrophyState,
  TROPHY_DEFINITIONS,
} from './achievements';
import {
  canCraftFishBuff,
  craftFishBuff,
  createDefaultFishInventory,
  FISH_CRAFT_RECIPES,
  getDiscoveredFishCount,
  getFishSpecies,
  recordFishCatch,
  tradeFishForPearls,
} from './fish';
import {
  createBiomesShowcaseWorld,
  createEmptyInput,
  getFishingVesselTierForProgress,
  stepWorld,
} from './rules';

test('fish catch discovers species, trades for pearls, and crafts expedition buffs', () => {
  let inv = createDefaultFishInventory();
  assert.equal(getDiscoveredFishCount(inv), 0);

  const c1 = recordFishCatch(inv, 'arctic_cod');
  assert.equal(c1.newlyDiscovered, true);
  assert.equal(c1.state.species.arctic_cod.inInventory, 1);
  inv = c1.state;

  const c2 = recordFishCatch(inv, 'arctic_cod');
  assert.equal(c2.newlyDiscovered, false);
  assert.equal(c2.state.species.arctic_cod.inInventory, 2);
  inv = c2.state;

  // Trade 1 Arctic Cod for pearls
  const trade = tradeFishForPearls(inv, 'arctic_cod', 1);
  assert.equal(trade.tradedCount, 1);
  assert.equal(trade.pearlsEarned, getFishSpecies('arctic_cod').pearlValue);
  assert.equal(trade.state.species.arctic_cod.inInventory, 1);
  inv = trade.state;

  // Craft Glacial Shield with remaining 1 Arctic Cod
  const shieldRecipe = FISH_CRAFT_RECIPES.find((r) => r.id === 'glacial_shield')!;
  assert.equal(canCraftFishBuff(inv, shieldRecipe), true);
  const crafted = craftFishBuff(inv, 'glacial_shield');
  assert.equal(crafted.crafted, true);
  assert.equal(crafted.state.activeBuffs.shieldCharges, 1);
  assert.equal(crafted.state.species.arctic_cod.inInventory, 0);

  // Crafting again with 0 stock must fail cleanly
  const failCraft = craftFishBuff(crafted.state, 'glacial_shield');
  assert.equal(failCraft.crafted, false);
});

test('lifetime stats unlock tiered trophies without duplicates and sum pearl rewards', () => {
  const initial = createDefaultTrophyState();
  const first = applyLifetimeStatDeltas(
    initial,
    {
      orbitsMade: 16,
      vortexChain: 4,
      bossEncounters: 2,
      shipsEvaded: 5,
    },
    '15 Ara 2026'
  );

  assert.ok(first.newlyUnlocked.some((t) => t.id === 'orbit_voyager'));
  assert.ok(first.newlyUnlocked.some((t) => t.id === 'vortex_dancer'));
  assert.ok(first.newlyUnlocked.some((t) => t.id === 'deep_witness'));
  assert.ok(first.newlyUnlocked.some((t) => t.id === 'net_breaker'));

  const expectedBonus = first.newlyUnlocked.reduce((acc, t) => acc + t.pearlReward, 0);
  assert.equal(first.bonusPearls, expectedBonus);
  assert.equal(first.state.unlockedDates.orbit_voyager, '15 Ara 2026');

  // Re-applying stats should never duplicate already unlocked trophies
  const second = applyLifetimeStatDeltas(first.state, { orbitsMade: 2 }, '15 Ara 2026');
  assert.equal(second.newlyUnlocked.length, 0);
  assert.equal(second.bonusPearls, 0);
  assert.equal(second.state.unlockedIds.length, first.state.unlockedIds.length);
  assert.ok(TROPHY_DEFINITIONS.length >= 10);
});

test('fishing vessels escalate smoothly across all 4 tiers with progression', () => {
  assert.equal(getFishingVesselTierForProgress(0, -400), 'angler_boat');
  assert.equal(getFishingVesselTierForProgress(2, -800), 'angler_boat');
  assert.equal(getFishingVesselTierForProgress(4, -1100), 'net_skiff');
  assert.equal(getFishingVesselTierForProgress(8, -2100), 'harpoon_boat');
  assert.equal(getFishingVesselTierForProgress(12, -3200), 'factory_trawler');
});

test('biomes showcase creates volcanic/glacial islands, all 4 fishing vessels, and shield blocks hits', () => {
  const world = createBiomesShowcaseWorld(12345);
  assert.ok(world.gyres.some((g) => g.kind === 'volcanic'));
  assert.ok(world.gyres.some((g) => g.kind === 'glacial'));
  assert.equal(world.vessels.length, 4);
  const tiers = new Set(world.vessels.map((v) => v.tier));
  assert.deepEqual(tiers, new Set(['angler_boat', 'net_skiff', 'harpoon_boat', 'factory_trawler']));

  // Player starts with 1 Glacial Shield charge in biomes showcase; taking a hit absorbs it without losing vitality
  const startVitality = world.player.vitality;
  assert.equal(world.player.shieldCharges, 1);

  // Move player directly onto an active fishing hook/hull to verify shield block
  const v = world.vessels[0];
  world.player.mode = 'glide';
  world.player.gyreId = null;
  world.player.x = v.x;
  world.player.y = v.y;
  world.player.invulnTimer = 0;

  const events = stepWorld(world, createEmptyInput(), 0.016, false);
  assert.ok(events.some((e) => e.type === 'shield_block'));
  assert.equal(world.player.vitality, startVitality);
  assert.equal(world.player.shieldCharges, 0);
});

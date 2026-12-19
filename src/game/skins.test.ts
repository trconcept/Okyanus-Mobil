import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SHARK_SKINS,
  createDefaultProfile,
  evaluateSkinUnlockProgress,
  getSharkSkin,
  syncProfileUnlocks,
} from './skins';

test('default profile unlocks all natural palettes and locks all rare ocean costumes', () => {
  const profile = createDefaultProfile(0);
  const palettes = SHARK_SKINS.filter((s) => s.category === 'palette');
  const rares = SHARK_SKINS.filter((s) => s.category === 'rare');

  assert.equal(palettes.length, 4);
  assert.equal(rares.length, 6);

  for (const p of palettes) {
    const prog = evaluateSkinUnlockProgress(p, profile);
    assert.equal(prog.unlocked, true, `palette ${p.id} should be unlocked by default`);
  }

  for (const r of rares) {
    const prog = evaluateSkinUnlockProgress(r, profile);
    assert.equal(prog.unlocked, false, `rare costume ${r.id} should be locked initially`);
    assert.equal(prog.current, 0);
  }
});

test('syncProfileUnlocks unlocks neon mako, ancient relic, abyssal kraken, and golden leviathan at exact milestones without duplicates', () => {
  let profile = createDefaultProfile(0);

  // 1. Collect 12 pearls -> unlocks Neon Camgöz (neon_mako)
  const step1 = syncProfileUnlocks({ ...profile, totalPearls: 12 });
  profile = step1.profile;
  assert.deepEqual(
    step1.newlyUnlocked.map((s) => s.id),
    ['neon_mako']
  );
  assert.ok(profile.unlockedSkinIds.includes('neon_mako'));

  // Re-running sync with same stats should report zero newly unlocked skins
  const repeat = syncProfileUnlocks(profile);
  assert.equal(repeat.newlyUnlocked.length, 0);

  // 2. Chart 6 islands -> unlocks Antik Kalıntı (ancient_relic)
  const step2 = syncProfileUnlocks({ ...profile, totalIslands: 6 });
  profile = step2.profile;
  assert.deepEqual(
    step2.newlyUnlocked.map((s) => s.id),
    ['ancient_relic']
  );

  // 3. Evade 1 deep-water mini boss -> unlocks Abisal Avcı (abyssal_kraken)
  const step3 = syncProfileUnlocks({ ...profile, bossesEvaded: 1 });
  profile = step3.profile;
  assert.deepEqual(
    step3.newlyUnlocked.map((s) => s.id),
    ['abyssal_kraken']
  );

  // 4. Reach 1500 best score -> unlocks Altın Leviathan (golden_leviathan)
  const step4 = syncProfileUnlocks({ ...profile, bestScore: 1500 });
  profile = step4.profile;
  assert.deepEqual(
    step4.newlyUnlocked.map((s) => s.id),
    ['golden_leviathan']
  );
  // 4 default palettes + 4 milestone rare skins unlocked; 2 quest-gated rare skins stay locked until claimed
  assert.equal(profile.unlockedSkinIds.length, SHARK_SKINS.length - 2);
  assert.equal(profile.unlockedSkinIds.includes('volcanic_thermal'), false);
  assert.equal(profile.unlockedSkinIds.includes('biolum_empress'), false);
});

test('evaluateSkinUnlockProgress computes ratios and getSharkSkin safely falls back to pelagic_white', () => {
  const profile = createDefaultProfile(0);
  profile.totalPearls = 6;
  const neon = getSharkSkin('neon_mako');
  const prog = evaluateSkinUnlockProgress(neon, profile);

  assert.equal(prog.unlocked, false);
  assert.equal(prog.current, 6);
  assert.equal(prog.target, 12);
  assert.equal(prog.ratio, 0.5);
  assert.match(prog.progressText, /6 \/ 12 İnci/);

  const fallback = getSharkSkin('unknown_skin_id');
  assert.equal(fallback.id, 'pelagic_white');
});

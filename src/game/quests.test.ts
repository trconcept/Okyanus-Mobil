import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyQuestDeltas,
  claimQuestReward,
  createDefaultQuestLog,
  generateDailyMissions,
  getClaimableQuestCount,
  refreshQuestLogForDate,
} from './quests';
import { createDefaultProfile } from './skins';
import {
  createEmptyInput,
  createInitialWorld,
  spawnThermalVent,
  stepWorld,
} from './rules';

test('generateDailyMissions deterministically produces 3 distinct daily missions per date and rotates on new day', () => {
  const dayA1 = generateDailyMissions('2026-12-15');
  const dayA2 = generateDailyMissions('2026-12-15');
  const dayB = generateDailyMissions('2026-12-16');

  assert.equal(dayA1.length, 3);
  assert.deepEqual(
    dayA1.map((q) => q.id),
    dayA2.map((q) => q.id)
  );
  assert.equal(new Set(dayA1.map((q) => q.metric)).size, 3);

  const initial = createDefaultQuestLog('2026-12-15');
  const progressed = applyQuestDeltas(initial, { thermalVents: 1 }).state;
  const rotated = refreshQuestLogForDate(progressed, '2026-12-16');

  assert.equal(rotated.dailyDateKey, '2026-12-16');
  assert.deepEqual(
    rotated.dailyMissions.map((q) => q.id),
    dayB.map((q) => q.id)
  );
  // Expedition quest progress persists across daily reset
  const thermalExp = rotated.expeditionQuests.find((q) => q.id === 'exp_thermal_rider');
  assert.ok(thermalExp);
  assert.equal(thermalExp.progress, 1);
});

test('claiming expedition and daily quests awards pearl bonuses, unlocks rare shark skins, and increments daily master quest', () => {
  let quests = createDefaultQuestLog('2026-12-15');
  let profile = createDefaultProfile(0);

  // Advance thermal vent expedition quest to completion
  const step1 = applyQuestDeltas(quests, { thermalVents: 2 });
  quests = step1.state;
  assert.ok(step1.newlyCompleted.some((q) => q.id === 'exp_thermal_rider'));
  assert.ok(getClaimableQuestCount(quests) >= 1);

  const claimExp = claimQuestReward(quests, profile, 'exp_thermal_rider');
  assert.ok(claimExp.claimedQuest);
  assert.equal(claimExp.unlockedSkinId, 'volcanic_thermal');
  assert.equal(claimExp.pearlsAwarded, 20);
  assert.equal(claimExp.profile.totalPearls, 20);
  assert.ok(claimExp.profile.unlockedSkinIds.includes('volcanic_thermal'));

  // Claiming the same quest a second time is safely rejected
  const duplicateClaim = claimQuestReward(claimExp.state, claimExp.profile, 'exp_thermal_rider');
  assert.equal(duplicateClaim.claimedQuest, null);
  assert.equal(duplicateClaim.pearlsAwarded, 0);

  // Completing and claiming a daily mission increments dailyMissionsCompleted and daily_claimed expedition quest
  const firstDaily = claimExp.state.dailyMissions[0];
  const readyDailyState = {
    ...claimExp.state,
    dailyMissions: claimExp.state.dailyMissions.map((q, idx) =>
      idx === 0 ? { ...q, progress: q.target } : q
    ),
  };
  const claimDaily = claimQuestReward(readyDailyState, claimExp.profile, firstDaily.id);
  assert.ok(claimDaily.claimedQuest);
  assert.equal(claimDaily.profile.dailyMissionsCompleted, 1);
  assert.equal(claimDaily.profile.totalPearls, 20 + firstDaily.pearlBonus);
  const dailyMaster = claimDaily.state.expeditionQuests.find((q) => q.id === 'exp_daily_master');
  assert.ok(dailyMaster);
  assert.equal(dailyMaster.progress, 1);
});

test('entering a deep-sea hydrothermal vent thermal plume propels the shark upward at super-speed and grants boost', () => {
  const world = createInitialWorld(44409);
  const input = createEmptyInput();

  // Place a hydrothermal vent directly under the shark so its rising thermal plume overlaps the shark
  const vent = spawnThermalVent(world, world.player.x, world.player.y + 80, 260, 70);
  const startY = world.player.y;
  const startScore = world.score;

  const events = stepWorld(world, input, 0.016, false);
  assert.ok(events.some((e) => e.type === 'thermal_boost'));
  assert.equal(world.player.mode, 'glide');
  assert.ok(world.player.vy <= -850, `Expected strong upward super-speed vy, got ${world.player.vy}`);
  assert.ok(world.player.thermalBoostTimer > 0.8);
  assert.equal(world.thermalVentsEntered, 1);
  assert.ok(world.score > startScore);
  assert.ok(vent.cooldownTimer > 0);
  assert.ok(vent.eruptionBurst > 0.5);

  // Step forward 0.35s and verify shark rapidly rockets northward (-Y)
  for (let i = 0; i < 20; i++) {
    stepWorld(world, input, 0.016, false);
  }
  assert.ok(world.player.y < startY - 220, 'Shark should rocket strongly northward after thermal vent boost');
});

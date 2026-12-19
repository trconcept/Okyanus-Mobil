import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_LAUNCH_SPEED,
  FIRST_BOSS_NORTH_Y,
  FREEZE_OYSTER_DURATION,
  STEALTH_OYSTER_DURATION,
  SURGE_COST,
  buildExpeditionMapData,
  computeLaunchVelocity,
  createDeepShowcaseWorld,
  createEmptyInput,
  createGyre,
  createInitialWorld,
  getGyreById,
  getNearbyBoss,
  getVoyageProgress,
  isPointRevealed,
  launchFromOrbit,
  spawnDeepWaterMiniBoss,
  spawnSpecialOysterForGyre,
  stepWorld,
  triggerSurgeDash,
} from './rules';

test('initial world spawns player safely orbiting starting coral atoll and survives idle', () => {
  const world = createInitialWorld(42);
  const input = createEmptyInput();

  assert.equal(world.player.mode, 'orbit');
  assert.equal(world.player.vitality, 3);
  assert.equal(world.gameover, false);
  const startGyre = getGyreById(world, world.player.gyreId);
  assert.ok(startGyre, 'starting gyre should exist');
  assert.equal(startGyre.kind, 'atoll');

  // Simulate 5 full seconds with zero input
  for (let i = 0; i < 300; i++) {
    stepWorld(world, input, 1 / 60);
  }

  assert.equal(world.player.vitality, 3, 'player should survive idle without losing vitality');
  assert.equal(world.gameover, false);
  assert.equal(world.player.mode, 'orbit');
});

test('slingshot launch detaches dolphin tangentially with expected speed', () => {
  const world = createInitialWorld(101);
  const gyre = getGyreById(world, world.player.gyreId)!;
  world.player.orbitAngle = 0; // east side of gyre
  world.player.orbitDirection = 1; // clockwise -> tangent points south (+PI/2)

  const expected = computeLaunchVelocity(gyre, 0, world.player.orbitRadius, 1);
  const events: ReturnType<typeof stepWorld> = [];
  const launched = launchFromOrbit(world, events);

  assert.equal(launched, true);
  assert.equal(world.player.mode, 'glide');
  assert.equal(world.player.gyreId, null);
  assert.ok(world.player.reentryLockTimer > 0);
  assert.ok(Math.abs(world.player.vx - expected.vx) < 0.01);
  assert.ok(Math.abs(world.player.vy - expected.vy) < 0.01);
  assert.ok(Math.hypot(world.player.vx, world.player.vy) >= BASE_LAUNCH_SPEED * 0.9);
  assert.equal(events[0]?.type, 'launch');
});

test('gliding into unvisited gyre captures player, increments islands & combo, and detects sweet spot', () => {
  const world = createInitialWorld(202);
  const targetGyre = world.gyres[1];
  assert.equal(targetGyre.visited, false);

  // Place player gliding right into the sweet spot ring of targetGyre
  const sweetRadius = (targetGyre.sweetMinRadius + targetGyre.sweetMaxRadius) * 0.5;
  world.player.mode = 'glide';
  world.player.gyreId = null;
  world.player.lastGyreId = world.gyres[0].id;
  world.player.reentryLockTimer = 0;
  world.player.x = targetGyre.x - sweetRadius;
  world.player.y = targetGyre.y;
  world.player.vx = 0;
  world.player.vy = -300;

  const events = stepWorld(world, createEmptyInput(), 1 / 60);

  assert.equal(world.player.mode, 'orbit');
  assert.equal(world.player.gyreId, targetGyre.id);
  assert.equal(targetGyre.visited, true);
  assert.equal(world.islandsCharted, 1);
  assert.equal(world.combo, 2);
  assert.ok(world.score > 0);
  assert.ok(events.some((e) => e.type === 'perfect_catch'));
});

test('whirlpool pulls orbiting player inward and rewards escape bonus on launch', () => {
  const world = createInitialWorld(303);
  const whirlpool = createGyre(world, 'whirlpool', 0, -400, 1);
  world.gyres.push(whirlpool);
  world.player.mode = 'orbit';
  world.player.gyreId = whirlpool.id;
  world.player.orbitDirection = 1;
  world.player.orbitRadius = 135;

  const initialRadius = world.player.orbitRadius;
  const input = createEmptyInput();
  for (let i = 0; i < 60; i++) {
    stepWorld(world, input, 1 / 60);
  }
  assert.ok(world.player.orbitRadius < initialRadius - 10, 'whirlpool should spiral player inward');

  const events: ReturnType<typeof stepWorld> = [];
  const scoreBefore = world.score;
  launchFromOrbit(world, events);
  assert.ok(world.score > scoreBefore, 'escaping whirlpool should award bonus score');
  assert.ok(events.some((e) => e.type === 'whirlpool_escape'));
});

test('surge dash boosts glide velocity and consumes surge energy', () => {
  const world = createInitialWorld(404);
  world.player.mode = 'glide';
  world.player.gyreId = null;
  world.player.vx = 0;
  world.player.vy = -320;
  world.player.surgeEnergy = 80;

  const events: ReturnType<typeof stepWorld> = [];
  const ok = triggerSurgeDash(world, events);

  assert.equal(ok, true);
  assert.equal(world.player.surgeEnergy, 80 - SURGE_COST);
  assert.ok(Math.hypot(world.player.vx, world.player.vy) >= 580);
  assert.equal(events[0]?.type, 'surge');

  // Cannot dash again while active or without enough energy
  world.player.surgeActiveTimer = 0;
  world.player.surgeEnergy = 10;
  assert.equal(triggerSurgeDash(world, []), false);
});

test('swordfish charger telegraphs before lunging and swell cycles telegraph -> active', () => {
  const world = createInitialWorld(505);
  world.hazards = [
    {
      id: 9001,
      kind: 'swordfish',
      x: 0,
      y: -260,
      vx: 0,
      vy: 0,
      radius: 20,
      activeRadius: 23,
      angle: 0,
      phase: 'patrol',
      phaseTimer: 0,
      phaseDuration: 0,
      gyreId: null,
      orbitRadius: 0,
      orbitAngle: 0,
      orbitSpeed: 0,
      homeX: 0,
      homeY: -260,
      patrolWidth: 80,
      patrolPhase: 0,
      lungeDirX: 1,
      lungeDirY: 0,
      alive: true,
      koTimer: 0,
    },
    {
      id: 9002,
      kind: 'swell',
      x: 240,
      y: -120,
      vx: 0,
      vy: 0,
      radius: 16,
      activeRadius: 56,
      angle: 0,
      phase: 'patrol',
      phaseTimer: 0.05,
      phaseDuration: 2.6,
      gyreId: null,
      orbitRadius: 0,
      orbitAngle: 0,
      orbitSpeed: 0,
      homeX: 240,
      homeY: -120,
      patrolWidth: 0,
      patrolPhase: 0,
      lungeDirX: 0,
      lungeDirY: 0,
      alive: true,
      koTimer: 0,
    },
  ];

  // Put player close to swordfish (within 330px)
  world.player.x = 0;
  world.player.y = -120;
  const input = createEmptyInput();
  const events1 = stepWorld(world, input, 0.04);
  assert.equal(world.hazards[0].phase, 'telegraph', 'swordfish should enter telegraph on sighting player');
  assert.ok(events1.some((e) => e.type === 'telegraph' && e.kind === 'swordfish'));

  // Advance through swordfish telegraph (0.58s) -> active lunge
  for (let i = 0; i < 20; i++) {
    stepWorld(world, input, 0.035);
  }
  assert.equal(world.hazards[0].phase, 'active', 'swordfish should transition from telegraph to active lunge');
  assert.equal(world.hazards[1].phase, 'active', 'swell should transition from telegraph to active eruption');
});

test('shore swimmers swim calmly near distant coral atolls and flee onto the sandy beach when the shark arrives', () => {
  const world = createInitialWorld(707);
  const secondAtoll = world.gyres[1];
  assert.equal(secondAtoll.kind, 'atoll');

  const swimmersOnSecond = world.swimmers.filter((s) => s.gyreId === secondAtoll.id);
  assert.ok(swimmersOnSecond.length >= 3, 'coral atoll should spawn shore swimmers');

  const input = createEmptyInput();
  // While shark orbits starting atoll far away, swimmers at second atoll remain calmly swimming
  stepWorld(world, input, 0.04);
  assert.ok(
    swimmersOnSecond.every((s) => s.state === 'swimming'),
    'distant atoll swimmers should stay calmly swimming'
  );

  // Move player shark into the second atoll's orbit
  world.player.mode = 'orbit';
  world.player.gyreId = secondAtoll.id;
  world.player.x = secondAtoll.x + 120;
  world.player.y = secondAtoll.y;

  const fleeEvents = stepWorld(world, input, 0.04);
  assert.ok(
    fleeEvents.some((e) => e.type === 'swimmers_flee'),
    'arriving at island should emit swimmers_flee event'
  );
  assert.ok(
    swimmersOnSecond.every((s) => s.state === 'fleeing'),
    'swimmers should immediately panic and flee toward shore'
  );

  const initialRadii = swimmersOnSecond.map((s) => s.radius);
  // Advance 1.5 seconds so swimmers scramble all the way onto the dry sandy beach
  for (let i = 0; i < 90; i++) {
    stepWorld(world, input, 1 / 60);
  }
  assert.ok(
    swimmersOnSecond.every((s, idx) => s.radius < initialRadii[idx] && s.state === 'safe_on_shore'),
    'fleeing swimmers should move inward onto the sandy shore safely'
  );
});

test('losing all vitality triggers reachable gameover state', () => {
  const world = createInitialWorld(606);
  const input = createEmptyInput();
  const startGyre = world.gyres[0];

  // Force 3 core collisions with invulnerability cleared between each
  for (let hit = 0; hit < 3; hit++) {
    world.player.mode = 'glide';
    world.player.gyreId = null;
    world.player.invulnTimer = 0;
    world.player.x = startGyre.x + 5;
    world.player.y = startGyre.y;
    world.player.vx = 0;
    world.player.vy = 0;
    stepWorld(world, input, 1 / 60);
  }

  assert.equal(world.player.vitality, 0);
  assert.equal(world.gameover, true);
  assert.ok(world.defeatReason.length > 0);
});

test('expedition map hides unvisited northern islands under clouds and reveals newly charted islands', () => {
  const world = createInitialWorld(808);
  const startGyre = world.gyres[0];
  const farNorthGyre = world.gyres[world.gyres.length - 1];

  // Starting coral atoll is revealed; far northern unvisited island is hidden under clouds
  assert.equal(isPointRevealed(world, startGyre.x, startGyre.y), true);
  assert.equal(isPointRevealed(world, farNorthGyre.x, farNorthGyre.y), false);

  const initialMap = buildExpeditionMapData(world);
  assert.equal(initialMap.route.length, 1);
  assert.equal(initialMap.gyres.find((g) => g.id === startGyre.id)?.revealed, true);
  assert.equal(initialMap.gyres.find((g) => g.id === farNorthGyre.id)?.revealed, false);
  const initialProgress = getVoyageProgress(world);

  // Glide into the second gyre to chart it
  const secondGyre = world.gyres[1];
  const sweetRadius = (secondGyre.sweetMinRadius + secondGyre.sweetMaxRadius) * 0.5;
  world.player.mode = 'glide';
  world.player.gyreId = null;
  world.player.lastGyreId = startGyre.id;
  world.player.reentryLockTimer = 0;
  world.player.x = secondGyre.x - sweetRadius;
  world.player.y = secondGyre.y;
  world.player.vx = 0;
  world.player.vy = -300;

  stepWorld(world, createEmptyInput(), 1 / 60);

  const updatedMap = buildExpeditionMapData(world);
  assert.equal(updatedMap.route.length, 2, 'charting a new island should append to expedition route');
  assert.equal(updatedMap.gyres.find((g) => g.id === secondGyre.id)?.revealed, true);
  assert.equal(updatedMap.gyres.find((g) => g.id === farNorthGyre.id)?.revealed, false);
  assert.ok(getVoyageProgress(world) > initialProgress, 'voyage progress should advance');
});

test('stealth oyster activates invisibility, prevents mini-boss lock/damage, and keeps shore swimmers calm', () => {
  const world = createInitialWorld(909);
  const secondAtoll = world.gyres[1];
  const oyster = spawnSpecialOysterForGyre(world, secondAtoll, 'oyster_stealth', 0);

  // Place a mako mini-boss directly overlapping the player's position on the second atoll
  const mako = spawnDeepWaterMiniBoss(world, 'mako_boss', oyster.x, oyster.y);

  // Move player onto the stealth oyster
  world.player.mode = 'orbit';
  world.player.gyreId = secondAtoll.id;
  world.player.orbitAngle = 0;
  world.player.orbitRadius = oyster.orbitRadius;
  world.player.x = oyster.x;
  world.player.y = oyster.y;
  world.player.invulnTimer = 0;

  const events = stepWorld(world, createEmptyInput(), 1 / 60);

  assert.equal(oyster.collected, true, 'stealth oyster should be collected');
  assert.ok(events.some((e) => e.type === 'powerup_stealth'), 'collecting stealth oyster should emit powerup_stealth');
  assert.ok(
    world.player.stealthTimer > STEALTH_OYSTER_DURATION - 0.1,
    'stealthTimer should be initialized to full duration'
  );
  assert.equal(world.player.vitality, 3, 'cloaked shark should take zero damage from overlapping mini-boss');
  assert.equal(mako.phase, 'patrol', 'mini-boss should not lock onto or telegraph against cloaked shark');

  const swimmersOnSecond = world.swimmers.filter((s) => s.gyreId === secondAtoll.id);
  assert.ok(swimmersOnSecond.length > 0);
  assert.ok(
    swimmersOnSecond.every((s) => s.state === 'swimming'),
    'shore swimmers should remain calm while the shark is invisible'
  );
});

test('freeze oyster slows gyre currents, halts whirlpool inward pull, and chills mini-bosses', () => {
  const world = createInitialWorld(910);
  const whirlpool = createGyre(world, 'whirlpool', 0, -520, 1);
  world.gyres.push(whirlpool);
  const freezeOyster = spawnSpecialOysterForGyre(world, whirlpool, 'oyster_freeze', 0);

  world.player.mode = 'orbit';
  world.player.gyreId = whirlpool.id;
  world.player.orbitDirection = 1;
  world.player.orbitAngle = 0;
  world.player.orbitRadius = freezeOyster.orbitRadius;
  world.player.x = freezeOyster.x;
  world.player.y = freezeOyster.y;

  const pickupEvents = stepWorld(world, createEmptyInput(), 1 / 60);
  assert.ok(pickupEvents.some((e) => e.type === 'powerup_freeze'), 'should emit powerup_freeze event');
  assert.ok(world.currentFreezeTimer > FREEZE_OYSTER_DURATION - 0.1);

  const angleAfterPickup = world.player.orbitAngle;
  const radiusAfterPickup = world.player.orbitRadius;

  // Step 1 full second while currents are frozen
  for (let i = 0; i < 60; i++) {
    stepWorld(world, createEmptyInput(), 1 / 60);
  }

  const frozenDeltaAngle = Math.abs(world.player.orbitAngle - angleAfterPickup);
  assert.ok(
    frozenDeltaAngle < whirlpool.angularSpeed * 0.35,
    `frozen gyre angular motion (${frozenDeltaAngle.toFixed(3)}) should be sharply slowed`
  );
  assert.ok(
    Math.abs(world.player.orbitRadius - radiusAfterPickup) < 0.01,
    'frozen whirlpool should not pull the shark inward'
  );
});

test('deep waters spawn giant squid and mako mini-bosses with full attack cycle and escape bonus', () => {
  const showcase = createDeepShowcaseWorld(911);
  assert.ok(
    showcase.hazards.some((h) => h.kind === 'giant_squid' && h.isBoss),
    'deep showcase should contain a giant squid mini-boss'
  );
  assert.ok(
    showcase.hazards.some((h) => h.kind === 'mako_boss' && h.isBoss),
    'deep showcase should contain a mako shark mini-boss'
  );
  assert.ok(
    showcase.collectibles.some((c) => c.kind === 'oyster_stealth') &&
      showcase.collectibles.some((c) => c.kind === 'oyster_freeze'),
    'deep showcase should spawn both stealth and freeze oysters'
  );
  assert.ok(getNearbyBoss(showcase) !== null, 'getNearbyBoss should detect nearby deep-water predator');

  // Verify procedural deep-water generation past FIRST_BOSS_NORTH_Y spawns bosses
  const world = createInitialWorld(912);
  world.player.mode = 'glide';
  world.player.gyreId = null;
  world.player.y = FIRST_BOSS_NORTH_Y - 1400;
  world.player.vx = 0;
  world.player.vy = -120;
  stepWorld(world, createEmptyInput(), 1 / 60);

  const spawnedBosses = world.hazards.filter((h) => h.isBoss);
  assert.ok(spawnedBosses.length >= 2, 'deep procedural generation should spawn alternating mini-bosses');
  assert.ok(spawnedBosses.some((b) => b.kind === 'giant_squid'));
  assert.ok(spawnedBosses.some((b) => b.kind === 'mako_boss'));

  // Test single giant squid full cycle: patrol -> telegraph -> active -> recovery -> evade bonus
  const duel = createInitialWorld(913);
  duel.hazards = [];
  const squid = spawnDeepWaterMiniBoss(duel, 'giant_squid', 0, -280);
  duel.player.x = 0;
  duel.player.y = -40;
  duel.player.invulnTimer = 0;

  const tEvents = stepWorld(duel, createEmptyInput(), 0.04);
  assert.equal(squid.phase, 'telegraph', 'giant squid should telegraph when player enters strike range');
  assert.ok(tEvents.some((e) => e.type === 'telegraph' && e.kind === 'giant_squid'));

  // Advance through telegraph (0.72s) into active lunge
  for (let i = 0; i < 24; i++) {
    stepWorld(duel, createEmptyInput(), 0.035);
  }
  assert.equal(squid.phase, 'active', 'giant squid should transition from telegraph to active lunge');

  // Advance through active lunge (0.66s) into recovery
  for (let i = 0; i < 22; i++) {
    stepWorld(duel, createEmptyInput(), 0.035);
  }
  assert.equal(squid.phase, 'recovery', 'giant squid should enter recovery after lunge');

  // Outrun the squid far northward -> boss_evade score bonus
  const scoreBeforeEvade = duel.score;
  duel.player.mode = 'glide';
  duel.player.gyreId = null;
  duel.player.y = squid.y - 720;
  const evadeEvents = stepWorld(duel, createEmptyInput(), 1 / 60);
  assert.ok(evadeEvents.some((e) => e.type === 'boss_evade'), 'outrunning mini-boss northward should emit boss_evade');
  assert.equal(squid.bossEvaded, true);
  assert.ok(duel.score > scoreBeforeEvade, 'evading mini-boss should award bonus score');
});


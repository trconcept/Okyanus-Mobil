import assert from 'node:assert/strict';
import test from 'node:test';
import { getComboBiolumProfile } from './comboVfx';
import {
  computeMapTransform,
  formatMaritimeCoords,
  hashGridCell,
  worldToMapScreen,
  wrapCloudX,
} from './mapProjection';
import { OceanParticleSystem } from './renderer';
import { buildExpeditionMapData, createComboShowcaseWorld } from './rules';

test('getComboBiolumProfile activates at combo >= 2 and escalates through tier 3', () => {
  const t0 = getComboBiolumProfile(1);
  const t1 = getComboBiolumProfile(2);
  const t2 = getComboBiolumProfile(4);
  const t3 = getComboBiolumProfile(6);

  assert.equal(t0.tier, 0);
  assert.equal(t0.intensity, 0);

  assert.equal(t1.tier, 1);
  assert.equal(t2.tier, 2);
  assert.equal(t3.tier, 3);

  assert.ok(t1.intensity > 0 && t2.intensity > t1.intensity && t3.intensity > t2.intensity);
  assert.ok(t3.particlesPerEmit > t2.particlesPerEmit && t2.particlesPerEmit > t1.particlesPerEmit);
  assert.ok(t3.trailSpawnInterval < t1.trailSpawnInterval);
  assert.ok(t3.rippleSpawnInterval < t1.rippleSpawnInterval);
});

test('map projection preserves strict North-Up orientation (northward -Y maps higher on screen)', () => {
  const transform = computeMapTransform({
    width: 800,
    height: 460,
    playerX: 40,
    playerY: -1820,
    panX: 0,
    panY: 0,
    zoom: 1.0,
  });
  const startPt = worldToMapScreen(0, 0, transform);
  const midPt = worldToMapScreen(20, -900, transform);
  const northPt = worldToMapScreen(40, -1820, transform);
  const furtherNorthPt = worldToMapScreen(40, -2400, transform);

  // Moving North (-Y) must always decrease screen Y (higher toward top of chart)
  assert.ok(furtherNorthPt.y < northPt.y, 'further north should be higher on screen');
  assert.ok(northPt.y < midPt.y, 'north position should be higher than mid route');
  assert.ok(midPt.y < startPt.y, 'mid route should be higher than 0m start');

  // Moving East (+X) must increase screen X (rightward)
  const westPt = worldToMapScreen(-200, -1820, transform);
  const eastPt = worldToMapScreen(200, -1820, transform);
  assert.ok(eastPt.x > northPt.x && northPt.x > westPt.x);
});

test('wrapCloudX seamlessly wraps drifting clouds inside [minX, maxX) with zero backward jumps inside domain', () => {
  const minX = -1000;
  const maxX = 1000;
  const speed = 12;
  let prev = wrapCloudX(-400, 0, speed, minX, maxX);
  let wraps = 0;

  for (let sec = 1; sec <= 260; sec++) {
    const cur = wrapCloudX(-400, sec, speed, minX, maxX);
    assert.ok(cur >= minX && cur < maxX, `cloud X ${cur} must stay within [${minX}, ${maxX})`);
    if (cur < prev) {
      assert.ok(prev > maxX - 30 && cur < minX + 30, 'wrap must occur at outer off-screen boundary');
      wraps++;
    } else {
      assert.ok(Math.abs(cur - prev - speed) < 1e-6, 'drift step should advance smoothly');
    }
    prev = cur;
  }
  assert.ok(wraps >= 1, 'cloud should wrap cleanly across full domain');

  const h1 = hashGridCell(3, -7);
  const h2 = hashGridCell(3, -7);
  const h3 = hashGridCell(4, -7);
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
  assert.ok(h1 >= 0 && h1 < 1);
});

test('formatMaritimeCoords formats Turkish north/east/west coordinates accurately', () => {
  const east = formatMaritimeCoords(120, -1820);
  assert.equal(east.northMeters, 455);
  assert.equal(east.lateralLabel, '30m Doğu');

  const west = formatMaritimeCoords(-80, -400);
  assert.equal(west.northMeters, 100);
  assert.equal(west.lateralLabel, '20m Batı');

  const center = formatMaritimeCoords(0, 0);
  assert.equal(center.northMeters, 0);
  assert.equal(center.lateralLabel, '0m Merkez');
});

test('OceanParticleSystem spawns and smoothly animates bioluminescent trails and expanding water ripples', () => {
  const fx = new OceanParticleSystem();
  fx.spawnBiolumTrail(100, -500, -Math.PI * 0.5, 5, '#56f8ff', '#ffe58c', 18);
  fx.spawnWaterRipple(100, -500, '#78f5ff', 14, 96, 0.9);

  const biolumActive = fx.particles.filter((p) => p.active && p.kind === 'biolum');
  const rippleActive = fx.particles.filter((p) => p.active && p.kind === 'ripple');
  assert.equal(biolumActive.length, 5);
  assert.equal(rippleActive.length, 1);
  assert.equal(rippleActive[0].size, 14);
  assert.equal(rippleActive[0].vx, 96);

  fx.update(0.3);
  assert.ok(Number.isFinite(biolumActive[0].x) && Number.isFinite(biolumActive[0].y));
  assert.ok(rippleActive[0].life > 0 && rippleActive[0].size > 14 && rippleActive[0].active);

  // Advance past lifetime so pooled slots recycle cleanly
  for (let i = 0; i < 25; i++) fx.update(0.1);
  assert.equal(fx.particles.filter((p) => p.active).length, 0);
});

test('createComboShowcaseWorld builds a northward high-combo expedition with accurate map data', () => {
  const world = createComboShowcaseWorld(202607);
  assert.ok(world.combo >= 5, 'showcase world should have high combo for tier 3 bioluminescence');
  assert.ok(world.player.y < -1500, 'showcase shark should be deep northward');

  const mapData = buildExpeditionMapData(world);
  assert.equal(mapData.playerX, world.player.x);
  assert.equal(mapData.playerY, world.player.y);
  assert.ok(mapData.route.length >= 5, 'route should preserve full northward voyage history');
  assert.ok(mapData.route[0].y > mapData.route[mapData.route.length - 1].y, 'route ascends north (-Y)');
  assert.ok(mapData.markers.length >= 1, 'revealed vents/vessels/bosses appear on expedition map');
});

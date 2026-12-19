import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_AMBIENT_COUNTS,
  computeSporeVisibility,
  createAmbientField,
  sampleAmbientParticleScreenPos,
  type AmbientSample,
} from './ambientParticles';

test('createAmbientField generates deterministic counts of plankton, bubbles, and deep-sea spores', () => {
  const field = createAmbientField(12345);
  const plankton = field.filter((p) => p.kind === 'plankton');
  const bubbles = field.filter((p) => p.kind === 'bubble');
  const spores = field.filter((p) => p.kind === 'spore');

  assert.equal(plankton.length, DEFAULT_AMBIENT_COUNTS.plankton);
  assert.equal(bubbles.length, DEFAULT_AMBIENT_COUNTS.bubbles);
  assert.equal(spores.length, DEFAULT_AMBIENT_COUNTS.spores);
  assert.ok(
    bubbles.every((b) => b.driftY < 0 && b.radius >= 2),
    'every underwater bubble should have upward drift and visible radius'
  );
  assert.ok(
    field.every((p) => p.parallax > 0.3 && p.parallax < 1.3 && Number.isFinite(p.baseU)),
    'all ambient particles should have valid bounded parallax and anchors'
  );
});

test('computeSporeVisibility ramps smoothly from shallow reef to glowing deep-sea twilight and boosts near bosses', () => {
  const shallow = computeSporeVisibility(1, 0, false);
  const mid = computeSporeVisibility(2, 1200, false);
  const deep = computeSporeVisibility(3, 3000, false);
  const deepBoss = computeSporeVisibility(2, 1200, true);

  assert.ok(shallow > 0.15 && shallow < 0.35, 'shallow waters should keep spores subtle');
  assert.ok(mid > shallow, 'mid ocean should reveal brighter spores');
  assert.ok(deep >= 0.9, 'deep twilight waters should bloom with bioluminescent spores');
  assert.ok(deepBoss > mid, 'nearby mini-boss should heighten deep-sea spore glow');
});

test('sampleAmbientParticleScreenPos wraps seamlessly at extreme camera positions and bubbles rise upward', () => {
  const field = createAmbientField(98765);
  const sample: AmbientSample = { x: 0, y: 0, alpha: 0, radius: 0 };
  const width = 1440;
  const height = 900;

  for (let i = 0; i < field.length; i++) {
    sampleAmbientParticleScreenPos(field[i], 14.5, -3420, -18950, width, height, sample, false, 1);
    assert.ok(sample.x >= -42 && sample.x <= width + 42, 'x should wrap inside padded viewport');
    assert.ok(sample.y >= -42 && sample.y <= height + 42, 'y should wrap inside padded viewport');
    assert.ok(sample.alpha >= 0 && sample.alpha <= 1, 'alpha should stay clamped within [0, 1]');
  }

  // Pick a bubble away from the top wrap edge and verify monotonic upward (-y) rise
  const bubble = field.find((p) => p.kind === 'bubble' && p.baseV > 0.4 && p.baseV < 0.8)!;
  const s0: AmbientSample = { x: 0, y: 0, alpha: 0, radius: 0 };
  const s1: AmbientSample = { x: 0, y: 0, alpha: 0, radius: 0 };
  const sFrozen: AmbientSample = { x: 0, y: 0, alpha: 0, radius: 0 };

  sampleAmbientParticleScreenPos(bubble, 0, 0, 0, width, height, s0, false, 1);
  sampleAmbientParticleScreenPos(bubble, 1.0, 0, 0, width, height, s1, false, 1);
  sampleAmbientParticleScreenPos(bubble, 1.0, 0, 0, width, height, sFrozen, true, 1);

  assert.ok(s1.y < s0.y - 10, 'rising bubble should move upward over time');
  assert.ok(
    Math.abs(sFrozen.y - s0.y) < Math.abs(s1.y - s0.y) * 0.5,
    'frozen currents should markedly slow bubble ascent'
  );
});

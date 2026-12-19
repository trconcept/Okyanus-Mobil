export type AmbientParticleKind = 'plankton' | 'bubble' | 'spore';

export type SporeTint = 'cyan' | 'aqua' | 'violet' | 'amber';

export interface AmbientParticle {
  kind: AmbientParticleKind;
  /** Normalized base anchor inside wrapping tile [0, 1) */
  baseU: number;
  baseV: number;
  /** Parallax factor relative to camera (0.45 = deep background, 1.12 = near surface) */
  parallax: number;
  /** Visual radius in CSS pixels */
  radius: number;
  /** Base horizontal & vertical drift speeds in px/s */
  driftX: number;
  driftY: number;
  /** Sinusoidal sway frequency & amplitude */
  swayFreq: number;
  swayAmp: number;
  /** Pulse frequency & phase offset for organic twinkling / bioluminescence */
  pulseFreq: number;
  phase: number;
  /** Base alpha multiplier */
  baseAlpha: number;
  /** Color tone index / spore glow palette */
  sporeTint: SporeTint;
  /** True for a sparse subset rendered in the subtle foreground water column */
  foreground: boolean;
}

export interface AmbientSample {
  x: number;
  y: number;
  alpha: number;
  radius: number;
}

export interface AmbientFieldCounts {
  plankton: number;
  bubbles: number;
  spores: number;
}

export const DEFAULT_AMBIENT_COUNTS: AmbientFieldCounts = {
  plankton: 68,
  bubbles: 30,
  spores: 38,
};

function createSeededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function wrapModulo(value: number, span: number): number {
  if (span <= 0) return 0;
  const r = value % span;
  return r < 0 ? r + span : r;
}

/**
 * Computes bioluminescent deep-sea spore intensity (0..1) from current zone,
 * northward abyssal progress, and whether a deep-water mini-boss is hunting nearby.
 */
export function computeSporeVisibility(
  zoneIndex: number,
  maxNorthDistance: number,
  bossNearby: boolean
): number {
  const zoneBase = zoneIndex >= 3 ? 0.94 : zoneIndex === 2 ? 0.56 : 0.22;
  const depthRamp = Math.min(1, Math.max(0, maxNorthDistance / 2800));
  const combined = Math.max(zoneBase, 0.2 + depthRamp * 0.78);
  return Math.min(1, combined + (bossNearby ? 0.14 : 0));
}

export function createAmbientField(
  seed = 774123,
  counts: AmbientFieldCounts = DEFAULT_AMBIENT_COUNTS
): AmbientParticle[] {
  const rand = createSeededRandom(seed);
  const particles: AmbientParticle[] = [];
  const tints: SporeTint[] = ['cyan', 'aqua', 'cyan', 'violet', 'aqua', 'amber'];

  // 1. Floating organic plankton / sunlit marine snow
  for (let i = 0; i < counts.plankton; i++) {
    const deep = rand();
    particles.push({
      kind: 'plankton',
      baseU: rand(),
      baseV: rand(),
      parallax: 0.42 + deep * 0.52,
      radius: 1.15 + rand() * 1.9,
      driftX: (rand() - 0.35) * 14,
      driftY: -4 - rand() * 8,
      swayFreq: 0.55 + rand() * 0.85,
      swayAmp: 8 + rand() * 16,
      pulseFreq: 0.9 + rand() * 1.4,
      phase: rand() * Math.PI * 2,
      baseAlpha: 0.24 + deep * 0.34,
      sporeTint: 'aqua',
      foreground: i % 9 === 0,
    });
  }

  // 2. Rising translucent underwater bubbles
  for (let i = 0; i < counts.bubbles; i++) {
    const near = rand();
    particles.push({
      kind: 'bubble',
      baseU: rand(),
      baseV: rand(),
      parallax: 0.68 + near * 0.44,
      radius: 2.2 + near * 4.4,
      driftX: (rand() - 0.5) * 7,
      driftY: -(22 + near * 32), // rises smoothly upward
      swayFreq: 1.2 + rand() * 1.4,
      swayAmp: 6 + rand() * 11,
      pulseFreq: 1.4 + rand() * 1.2,
      phase: rand() * Math.PI * 2,
      baseAlpha: 0.26 + near * 0.32,
      sporeTint: 'cyan',
      foreground: near > 0.78,
    });
  }

  // 3. Bioluminescent deep-sea glowing spores
  for (let i = 0; i < counts.spores; i++) {
    const layer = rand();
    const tint = tints[i % tints.length];
    particles.push({
      kind: 'spore',
      baseU: rand(),
      baseV: rand(),
      parallax: 0.52 + layer * 0.56,
      radius: 2.0 + layer * 3.1,
      driftX: (rand() - 0.5) * 12,
      driftY: -(6 + rand() * 13),
      swayFreq: 0.48 + rand() * 0.75,
      swayAmp: 12 + rand() * 20,
      pulseFreq: 1.35 + rand() * 1.85,
      phase: rand() * Math.PI * 2,
      baseAlpha: 0.48 + layer * 0.44,
      sporeTint: tint,
      foreground: layer > 0.82,
    });
  }

  return particles;
}

/**
 * Evaluates a single ambient particle's wrapped screen position, pulsing alpha,
 * and radius into an existing target object (zero per-frame heap allocation).
 */
export function sampleAmbientParticleScreenPos(
  p: AmbientParticle,
  time: number,
  camX: number,
  camY: number,
  width: number,
  height: number,
  out: AmbientSample,
  currentsFrozen = false,
  sporeVisibility = 1
): void {
  const pad = 42;
  const spanW = Math.max(120, width + pad * 2);
  const spanH = Math.max(120, height + pad * 2);

  // When freeze oyster is active, water-column particles drift slowly as if suspended in chilled water
  const driftTime = currentsFrozen ? time * 0.22 : time;

  const rawX =
    p.baseU * spanW +
    p.driftX * driftTime -
    camX * p.parallax +
    Math.sin(time * p.swayFreq + p.phase) * p.swayAmp;
  const rawY =
    p.baseV * spanH +
    p.driftY * driftTime -
    camY * p.parallax +
    Math.cos(time * (p.swayFreq * 0.7) + p.phase) * (p.kind === 'bubble' ? 2.5 : p.swayAmp * 0.45);

  out.x = wrapModulo(rawX, spanW) - pad;
  out.y = wrapModulo(rawY, spanH) - pad;

  const wave = 0.5 + 0.5 * Math.sin(time * p.pulseFreq + p.phase);

  if (p.kind === 'spore') {
    const pulse = 0.32 + 0.68 * wave;
    out.alpha = p.baseAlpha * pulse * sporeVisibility;
    out.radius = p.radius * (0.85 + 0.3 * wave);
  } else if (p.kind === 'bubble') {
    out.alpha = p.baseAlpha * (0.72 + 0.28 * wave);
    out.radius = p.radius;
  } else {
    out.alpha = p.baseAlpha * (0.62 + 0.38 * wave);
    out.radius = p.radius;
  }
}

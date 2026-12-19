export interface ComboBiolumProfile {
  tier: 0 | 1 | 2 | 3;
  intensity: number; // 0..1
  primaryColor: string;
  secondaryColor: string;
  glowRgba: string;
  rippleColor: string;
  trailSpawnInterval: number; // seconds between bioluminescent trail puffs
  rippleSpawnInterval: number; // seconds between expanding water ripples
  particlesPerEmit: number;
}

/**
 * Computes escalating bioluminescent visual intensity and palette for high orbital combo streaks.
 * Tier 0 (combo <= 1): inactive (classic crisp seafoam).
 * Tier 1 (combo 2): luminous marine cyan shimmer.
 * Tier 2 (combo 3..4): electric aqua-turquoise dinoflagellate surge.
 * Tier 3 (combo >= 5): radiant abyssal cyan-gold starlight streak.
 */
export function getComboBiolumProfile(combo: number): ComboBiolumProfile {
  if (combo <= 1) {
    return {
      tier: 0,
      intensity: 0,
      primaryColor: '#d4f6fa',
      secondaryColor: '#9cecf5',
      glowRgba: 'rgba(130, 232, 245, 0)',
      rippleColor: 'rgba(200, 246, 252, 0.45)',
      trailSpawnInterval: 999,
      rippleSpawnInterval: 999,
      particlesPerEmit: 0,
    };
  }

  if (combo === 2) {
    return {
      tier: 1,
      intensity: 0.4,
      primaryColor: '#66f3ff',
      secondaryColor: '#c2fcff',
      glowRgba: 'rgba(72, 236, 255, 0.34)',
      rippleColor: 'rgba(126, 246, 255, 0.7)',
      trailSpawnInterval: 0.075,
      rippleSpawnInterval: 0.42,
      particlesPerEmit: 2,
    };
  }

  if (combo <= 4) {
    return {
      tier: 2,
      intensity: 0.72,
      primaryColor: '#48ffd9',
      secondaryColor: '#86f6ff',
      glowRgba: 'rgba(64, 252, 218, 0.48)',
      rippleColor: 'rgba(104, 255, 228, 0.82)',
      trailSpawnInterval: 0.052,
      rippleSpawnInterval: 0.28,
      particlesPerEmit: 3,
    };
  }

  return {
    tier: 3,
    intensity: 1,
    primaryColor: '#56f8ff',
    secondaryColor: '#ffe58c',
    glowRgba: 'rgba(86, 248, 255, 0.62)',
    rippleColor: 'rgba(154, 252, 255, 0.92)',
    trailSpawnInterval: 0.036,
    rippleSpawnInterval: 0.19,
    particlesPerEmit: 4,
  };
}

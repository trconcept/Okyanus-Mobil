export interface MapViewportTransform {
  centerWorldX: number;
  centerWorldY: number;
  scale: number;
  width: number;
  height: number;
}

/**
 * Projects world coordinates (where North is strictly negative Y) onto a North-Up nautical chart.
 * More-negative world Y ALWAYS maps to smaller screen Y (higher on the chart = North ↑).
 * Positive world X maps to right (East →), negative world X maps to left (West ←).
 */
export function worldToMapScreen(
  wx: number,
  wy: number,
  tf: MapViewportTransform
): { x: number; y: number } {
  return {
    x: tf.width * 0.5 + (wx - tf.centerWorldX) * tf.scale,
    y: tf.height * 0.5 + (wy - tf.centerWorldY) * tf.scale,
  };
}

/**
 * Computes a default chart camera framing that shows the player's real position accurately,
 * places explored southern waters below and uncharted northern ocean above,
 * and allows zooming & panning cleanly without clipping.
 */
export function computeMapTransform(params: {
  width: number;
  height: number;
  playerX: number;
  playerY: number;
  panX: number;
  panY: number;
  zoom: number;
}): MapViewportTransform {
  const baseScale = Math.min(params.width / 1080, params.height / 760);
  const clampedZoom = Math.max(0.55, Math.min(2.1, params.zoom));
  const scale = Math.max(0.24, Math.min(1.15, baseScale * clampedZoom));

  // Frame slightly north of player (negative Y offset) so uncharted northern ocean looms above
  // while the shark's true position sits comfortably around ~60% down the chart when centered.
  const lookAheadNorthWorld = 150 / clampedZoom;

  return {
    centerWorldX: params.playerX * 0.32 + params.panX,
    centerWorldY: params.playerY - lookAheadNorthWorld + params.panY,
    scale,
    width: params.width,
    height: params.height,
  };
}

/**
 * Deterministic hash for procedural infinite cloud tiling in world coordinates.
 * Returns a value in [0, 1).
 */
export function hashGridCell(cx: number, cy: number): number {
  let h = Math.imul(cx, 374761393) ^ Math.imul(cy, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Computes continuous, seamless horizontal cloud drift wrapped strictly over an expanded
 * off-screen domain [minX - pad, maxX + pad] so clouds NEVER snap or jump inside the viewport.
 */
export function wrapCloudX(
  baseWorldX: number,
  elapsedSec: number,
  driftSpeedWorld: number,
  domainMinX: number,
  domainMaxX: number
): number {
  const span = Math.max(1, domainMaxX - domainMinX);
  const shifted = baseWorldX + elapsedSec * driftSpeedWorld - domainMinX;
  const wrapped = ((shifted % span) + span) % span;
  return domainMinX + wrapped;
}

/**
 * Converts world coordinates into readable Turkish maritime navigation telemetry.
 * Northward distance is positive meters (-worldY / 4).
 */
export function formatMaritimeCoords(playerX: number, playerY: number): {
  northMeters: number;
  lateralLabel: string;
} {
  const northMeters = Math.max(0, Math.round(-playerY / 4));
  const latMeters = Math.round(playerX / 4);
  const lateralLabel =
    Math.abs(latMeters) <= 2
      ? '0m Merkez'
      : latMeters > 0
        ? `${latMeters}m Doğu`
        : `${Math.abs(latMeters)}m Batı`;
  return { northMeters, lateralLabel };
}

let cachedSoftwareRenderer: boolean | null = null;

/**
 * Detects CPU/software WebGL fallback (e.g. SwiftShader/llvmpipe) once so real GPUs
 * run at full native 60fps rAF while headless software rasterizers never starve the compositor.
 */
export function isSoftwareRenderer(): boolean {
  if (cachedSoftwareRenderer !== null) return cachedSoftwareRenderer;
  try {
    if (typeof document === 'undefined') {
      cachedSoftwareRenderer = false;
      return false;
    }
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
    if (!gl || !(gl instanceof WebGLRenderingContext)) {
      cachedSoftwareRenderer = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoft = /swiftshader|llvmpipe|software|mesa|angle.*swiftshader/i.test(renderer);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareRenderer = isSoft;
    return isSoft;
  } catch {
    cachedSoftwareRenderer = false;
    return false;
  }
}


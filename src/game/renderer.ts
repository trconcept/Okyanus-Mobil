import {
  computeSporeVisibility,
  createAmbientField,
  sampleAmbientParticleScreenPos,
  type AmbientParticle,
  type AmbientSample,
  type SporeTint,
} from './ambientParticles';
import { getComboBiolumProfile } from './comboVfx';
import { getFishSpecies } from './fish';
import { computeLaunchVelocity, getGyreById, getNearbyBoss } from './rules';
import { getSharkSkin, type SharkSkinId } from './skins';
import type {
  Collectible,
  FishingVessel,
  OceanGyre,
  OceanHazard,
  PlayerDolphin,
  ShoreSwimmer,
  ThermalVent,
  WorldState,
} from './types';

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  secondaryColor?: string;
  kind: 'foam' | 'ring' | 'sparkle' | 'splash' | 'bubble' | 'biolum' | 'ripple';
}

export interface FloatingCallout {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface RenderCamera {
  x: number;
  y: number;
  shakeX: number;
  shakeY: number;
  zoom: number;
}

const PARTICLE_POOL_SIZE = 420;
const CALLOUT_POOL_SIZE = 20;

export class OceanParticleSystem {
  public readonly particles: Particle[] = [];
  public readonly callouts: FloatingCallout[] = [];
  private particleCursor = 0;
  private calloutCursor = 0;

  constructor() {
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        alpha: 1,
        life: 0,
        maxLife: 1,
        color: '#ffffff',
        kind: 'foam',
      });
    }
    for (let i = 0; i < CALLOUT_POOL_SIZE; i++) {
      this.callouts.push({
        active: false,
        x: 0,
        y: 0,
        vy: -38,
        text: '',
        color: '#ffffff',
        life: 0,
        maxLife: 1,
        scale: 1,
      });
    }
  }

  public clear(): void {
    for (let i = 0; i < this.particles.length; i++) this.particles[i].active = false;
    for (let i = 0; i < this.callouts.length; i++) this.callouts[i].active = false;
  }

  public spawnBurst(
    x: number,
    y: number,
    count: number,
    color: string,
    speedMin: number,
    speedMax: number,
    kind: Particle['kind'] = 'foam',
    sizeMin = 2.5,
    sizeMax = 6
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      const angle = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.sin(angle) * spd;
      p.size = sizeMin + Math.random() * (sizeMax - sizeMin);
      p.alpha = 0.95;
      p.life = 0;
      p.maxLife = 0.35 + Math.random() * 0.4;
      p.color = color;
      p.kind = kind;
    }
  }

  public spawnRing(x: number, y: number, color: string, startSize = 14, maxLife = 0.55): void {
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = 0;
    p.vy = 0;
    p.size = startSize;
    p.alpha = 0.85;
    p.life = 0;
    p.maxLife = maxLife;
    p.color = color;
    p.kind = 'ring';
  }

  public spawnBubbles(x: number, y: number, count: number, spread = 12): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      p.active = true;
      p.x = x + (Math.random() * 2 - 1) * spread;
      p.y = y + (Math.random() * 2 - 1) * spread;
      p.vx = (Math.random() * 2 - 1) * 18;
      p.vy = -(28 + Math.random() * 36);
      p.size = 2.0 + Math.random() * 3.4;
      p.alpha = 0.72;
      p.life = 0;
      p.maxLife = 0.65 + Math.random() * 0.55;
      p.color = '#d8f9ff';
      p.kind = 'bubble';
    }
  }

  public spawnBiolumTrail(
    x: number,
    y: number,
    heading: number,
    count: number,
    primaryColor: string,
    secondaryColor: string,
    spread = 16
  ): void {
    const backX = -Math.cos(heading);
    const backY = -Math.sin(heading);
    const perpX = -backY;
    const perpY = backX;

    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      const lat = (Math.random() * 2 - 1) * spread;
      const driftBack = 24 + Math.random() * 58;
      p.active = true;
      p.x = x + perpX * lat + backX * (Math.random() * 10);
      p.y = y + perpY * lat + backY * (Math.random() * 10);
      p.vx = backX * driftBack + perpX * (lat * 1.4 + (Math.random() * 2 - 1) * 18);
      p.vy = backY * driftBack + perpY * (lat * 1.4 + (Math.random() * 2 - 1) * 18);
      p.size = 2.6 + Math.random() * 4.4;
      p.alpha = 0.94;
      p.life = 0;
      p.maxLife = 0.58 + Math.random() * 0.56;
      p.color = i % 3 === 0 ? secondaryColor : primaryColor;
      p.secondaryColor = secondaryColor;
      p.kind = 'biolum';
    }
  }

  public spawnWaterRipple(
    x: number,
    y: number,
    color: string,
    startSize = 14,
    expandSpeed = 94,
    maxLife = 0.82
  ): void {
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = expandSpeed; // stores radial expansion speed (px/s) cleanly with zero extra allocation
    p.vy = 0;
    p.size = startSize;
    p.alpha = 0.88;
    p.life = 0;
    p.maxLife = maxLife;
    p.color = color;
    p.kind = 'ripple';
  }

  public spawnCallout(x: number, y: number, text: string, color = '#f7e5b7', scale = 1): void {
    const c = this.callouts[this.calloutCursor];
    this.calloutCursor = (this.calloutCursor + 1) % CALLOUT_POOL_SIZE;
    c.active = true;
    c.x = x;
    c.y = y - 16;
    c.vy = -42;
    c.text = text;
    c.color = color;
    c.life = 0;
    c.maxLife = 0.95;
    c.scale = scale;
  }

  public update(dt: number): void {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      const t = p.life / p.maxLife;
      if (p.kind === 'ring') {
        p.size += dt * 110;
        p.alpha = (1 - t) * 0.72;
      } else if (p.kind === 'ripple') {
        // Water surface ripples decelerate smoothly as they radiate outward
        const speed = (p.vx || 92) * (1 - t * 0.45);
        p.size += dt * speed;
        p.alpha = (1 - t) * (1 - t * 0.35) * 0.84;
      } else if (p.kind === 'biolum') {
        // Gentle marine swirl & bioluminescent twinkle
        const swirl = Math.sin(p.life * 8.5 + i * 1.37) * 16;
        p.x += (p.vx + swirl) * dt;
        p.y += (p.vy + Math.cos(p.life * 7.2 + i) * 12) * dt;
        const damp = Math.exp(-2.1 * dt);
        p.vx *= damp;
        p.vy *= damp;
        const twinkle = 0.78 + Math.sin(p.life * 14 + i) * 0.22;
        p.alpha = (1 - t * t) * 0.92 * twinkle;
      } else if (p.kind === 'bubble') {
        p.x += (p.vx + Math.sin(p.life * 9 + i) * 10) * dt;
        p.y += p.vy * dt;
        p.vx *= Math.exp(-1.8 * dt);
        p.alpha = (1 - t * t) * 0.76;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const damp = Math.exp(-3.2 * dt);
        p.vx *= damp;
        p.vy *= damp;
        p.alpha = (1 - t) * 0.9;
      }
    }

    for (let i = 0; i < this.callouts.length; i++) {
      const c = this.callouts[i];
      if (!c.active) continue;
      c.life += dt;
      if (c.life >= c.maxLife) {
        c.active = false;
        continue;
      }
      c.y += c.vy * dt;
      c.vy *= Math.exp(-2.1 * dt);
    }
  }
}

interface ZonePalette {
  deepTop: string;
  deepMid: string;
  deepBottom: string;
  caustic: string;
  swell: string;
}

const ZONE_PALETTES: Record<number, ZonePalette> = {
  1: {
    deepTop: '#073552',
    deepMid: '#0b4b6e',
    deepBottom: '#072a42',
    caustic: 'rgba(128, 224, 228, 0.085)',
    swell: 'rgba(218, 245, 248, 0.14)',
  },
  2: {
    deepTop: '#05243e',
    deepMid: '#0a3a5e',
    deepBottom: '#041d33',
    caustic: 'rgba(110, 198, 232, 0.07)',
    swell: 'rgba(205, 234, 250, 0.16)',
  },
  3: {
    deepTop: '#081b33',
    deepMid: '#122e4d',
    deepBottom: '#071426',
    caustic: 'rgba(244, 189, 118, 0.075)',
    swell: 'rgba(248, 219, 178, 0.15)',
  },
};

const AMBIENT_FIELD: AmbientParticle[] = createAmbientField(774123);
const AMBIENT_SAMPLE: AmbientSample = { x: 0, y: 0, alpha: 0, radius: 0 };

const SPORE_GLOW_SPECS: Record<SporeTint, { core: string; mid: string; edge: string }> = {
  cyan: {
    core: 'rgba(218, 254, 255, 0.95)',
    mid: 'rgba(84, 244, 255, 0.42)',
    edge: 'rgba(42, 210, 240, 0)',
  },
  aqua: {
    core: 'rgba(220, 255, 244, 0.95)',
    mid: 'rgba(72, 236, 198, 0.4)',
    edge: 'rgba(40, 196, 168, 0)',
  },
  violet: {
    core: 'rgba(240, 232, 255, 0.92)',
    mid: 'rgba(164, 134, 255, 0.38)',
    edge: 'rgba(122, 88, 235, 0)',
  },
  amber: {
    core: 'rgba(255, 248, 224, 0.94)',
    mid: 'rgba(255, 206, 118, 0.4)',
    edge: 'rgba(235, 162, 68, 0)',
  },
};

function drawAmbientOceanParticles(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  world: WorldState,
  cam: RenderCamera,
  foregroundPass: boolean
): void {
  const currentsFrozen = world.currentFreezeTimer > 0;
  const bossNearby = getNearbyBoss(world) !== null;
  const sporeVis = computeSporeVisibility(world.zone.index, world.maxNorthDistance, bossNearby);

  const planktonColor = currentsFrozen
    ? '#ccf8ff'
    : world.zone.index === 1
      ? '#c8f5ea'
      : world.zone.index === 2
        ? '#aee6f5'
        : '#90c7df';

  ctx.save();
  for (let i = 0; i < AMBIENT_FIELD.length; i++) {
    const p = AMBIENT_FIELD[i];
    if (p.foreground !== foregroundPass) continue;

    sampleAmbientParticleScreenPos(
      p,
      world.time,
      cam.x,
      cam.y,
      width,
      height,
      AMBIENT_SAMPLE,
      currentsFrozen,
      sporeVis
    );

    const alpha = foregroundPass ? AMBIENT_SAMPLE.alpha * 0.62 : AMBIENT_SAMPLE.alpha;
    if (alpha < 0.03) continue;

    const x = AMBIENT_SAMPLE.x;
    const y = AMBIENT_SAMPLE.y;
    const r = AMBIENT_SAMPLE.radius;

    if (p.kind === 'plankton') {
      // Soft organic drifting plankton mote (tiny sunlit marine snow speck)
      ctx.globalAlpha = alpha;
      ctx.fillStyle = planktonColor;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.25, r * 0.78, p.phase + world.time * 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'bubble') {
      // Translucent rising underwater bubble with glassy ring + crescent highlight
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(180, 242, 252, 0.14)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(216, 250, 255, 0.78)';
      ctx.lineWidth = r > 4.2 ? 1.25 : 0.95;
      ctx.stroke();

      // Specular top-left water glint
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.beginPath();
      ctx.arc(x - r * 0.34, y - r * 0.34, Math.max(0.75, r * 0.26), 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Bioluminescent deep-sea glowing spore (direct radial halo + crisp luminous core)
      const spec = SPORE_GLOW_SPECS[p.sporeTint];
      ctx.globalAlpha = Math.min(1, alpha);
      const glowRadius = r * 3.6;
      const g = ctx.createRadialGradient(x, y, 0.6, x, y, glowRadius);
      g.addColorStop(0, spec.core);
      g.addColorStop(0.32, spec.mid);
      g.addColorStop(1, spec.edge);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, glowRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = spec.core;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1.1, r * 0.52), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawOceanBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  world: WorldState,
  cam: RenderCamera
): void {
  const pal = ZONE_PALETTES[world.zone.index] ?? ZONE_PALETTES[1];

  // Always explicitly clear and paint the opaque ocean backdrop directly on the main canvas
  // so no previous frame can ever smear or persist after browser/GPU canvas eviction.
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, width, height);

  const bg = ctx.createLinearGradient(0, 0, width * 0.35, height);
  bg.addColorStop(0, pal.deepTop);
  bg.addColorStop(0.55, pal.deepMid);
  bg.addColorStop(1, pal.deepBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const sunGlow = ctx.createRadialGradient(
    width * 0.18,
    height * 0.12,
    20,
    width * 0.18,
    height * 0.12,
    Math.max(width, height) * 0.72
  );
  sunGlow.addColorStop(
    0,
    world.zone.index === 3 ? 'rgba(245, 177, 102, 0.12)' : 'rgba(116, 224, 224, 0.12)'
  );
  sunGlow.addColorStop(1, 'rgba(6, 34, 54, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // World-space bathymetric contours & undulating sunlit caustics
  ctx.save();
  ctx.translate(width * 0.5 + cam.shakeX, height * 0.5 + cam.shakeY);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  const viewHalfW = width / (2 * cam.zoom) + 180;
  const viewHalfH = height / (2 * cam.zoom) + 180;
  const cell = 240;
  const startCol = Math.floor((cam.x - viewHalfW) / cell);
  const endCol = Math.ceil((cam.x + viewHalfW) / cell);
  const startRow = Math.floor((cam.y - viewHalfH) / cell);
  const endRow = Math.ceil((cam.y + viewHalfH) / cell);

  // Soft organic sunlit water caustics & gentle pelagic wave ribbons (batched into 2 crisp passes)
  ctx.strokeStyle = pal.caustic;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let r = startRow; r <= endRow; r++) {
    for (let c = startCol; c <= endCol; c++) {
      const hash = Math.sin(c * 12.9898 + r * 78.233) * 43758.5453;
      const frac = hash - Math.floor(hash);
      const wx = c * cell + frac * 120 + Math.sin(world.time * 0.55 + r * 0.9) * 16;
      const wy = r * cell + ((frac * 7) % 1) * 120 + Math.cos(world.time * 0.45 + c * 0.8) * 12;
      const span = 68 + frac * 48;
      const arch = 14 + Math.sin(world.time * 0.9 + c + r) * 5;
      ctx.moveTo(wx - span * 0.5, wy);
      ctx.bezierCurveTo(
        wx - span * 0.18,
        wy - arch,
        wx + span * 0.18,
        wy + arch * 0.6,
        wx + span * 0.5,
        wy - 3
      );
    }
  }
  ctx.stroke();

  // Wind-driven Earth ocean surface swell crests (batched into 1 draw call)
  ctx.strokeStyle = pal.swell;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  const swellSpacing = 175;
  const sColStart = Math.floor((cam.x - viewHalfW) / swellSpacing);
  const sColEnd = Math.ceil((cam.x + viewHalfW) / swellSpacing);
  const sRowStart = Math.floor((cam.y - viewHalfH) / swellSpacing);
  const sRowEnd = Math.ceil((cam.y + viewHalfH) / swellSpacing);

  ctx.beginPath();
  for (let r = sRowStart; r <= sRowEnd; r++) {
    for (let c = sColStart; c <= sColEnd; c++) {
      const h = Math.sin(c * 31.7 + r * 17.3) * 9123.4;
      const f = h - Math.floor(h);
      const drift = (world.time * 15 + f * 120) % swellSpacing;
      const x = c * swellSpacing + drift * 0.68;
      const y = r * swellSpacing + f * 92 + Math.sin(world.time * 0.85 + c) * 7;
      const len = 28 + f * 26;
      ctx.moveTo(x - len * 0.5, y);
      ctx.quadraticCurveTo(x, y - 5.5, x + len * 0.5, y + 1.5);
    }
  }
  ctx.stroke();

  // Subtle nautical latitude chart lines every 600px (batched into 1 draw call)
  ctx.strokeStyle = 'rgba(182, 228, 238, 0.05)';
  ctx.lineWidth = 1;
  ctx.setLineDash([8, 18]);
  const latStart = Math.floor((cam.y - viewHalfH) / 600) * 600;
  const latEnd = Math.ceil((cam.y + viewHalfH) / 600) * 600;
  ctx.beginPath();
  for (let y = latStart; y <= latEnd; y += 600) {
    ctx.moveTo(cam.x - viewHalfW, y);
    ctx.lineTo(cam.x + viewHalfW, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawGyre(
  ctx: CanvasRenderingContext2D,
  gyre: OceanGyre,
  time: number,
  isPlayerOrbitingHere: boolean,
  currentsFrozen = false,
  combo = 1,
  playerOrbitAngle = 0,
  playerOrbitRadius = 0
): void {
  ctx.save();
  ctx.translate(gyre.x, gyre.y);

  // 1. Subtle bathymetric shallow halo around the gyre
  const halo = ctx.createRadialGradient(0, 0, gyre.coreRadius * 0.6, 0, 0, gyre.captureRadius + 24);
  if (gyre.kind === 'whirlpool') {
    halo.addColorStop(0, 'rgba(3, 18, 34, 0.85)');
    halo.addColorStop(0.5, 'rgba(15, 92, 130, 0.36)');
    halo.addColorStop(1, 'rgba(15, 92, 130, 0)');
  } else if (gyre.kind === 'buoy') {
    halo.addColorStop(0, 'rgba(56, 189, 198, 0.36)');
    halo.addColorStop(0.65, 'rgba(32, 148, 168, 0.16)');
    halo.addColorStop(1, 'rgba(32, 148, 168, 0)');
  } else if (gyre.kind === 'lighthouse') {
    halo.addColorStop(0, 'rgba(26, 128, 148, 0.45)');
    halo.addColorStop(0.55, 'rgba(18, 96, 122, 0.22)');
    halo.addColorStop(1, 'rgba(18, 96, 122, 0)');
  } else if (gyre.kind === 'volcanic') {
    halo.addColorStop(0, 'rgba(255, 118, 48, 0.46)');
    halo.addColorStop(0.5, 'rgba(176, 56, 26, 0.24)');
    halo.addColorStop(0.84, 'rgba(64, 34, 38, 0.12)');
    halo.addColorStop(1, 'rgba(40, 20, 24, 0)');
  } else if (gyre.kind === 'glacial') {
    halo.addColorStop(0, 'rgba(184, 244, 255, 0.56)');
    halo.addColorStop(0.52, 'rgba(94, 202, 232, 0.28)');
    halo.addColorStop(0.85, 'rgba(42, 134, 174, 0.12)');
    halo.addColorStop(1, 'rgba(20, 88, 126, 0)');
  } else {
    // Sunlit tropical coral atoll shallows!
    halo.addColorStop(0, 'rgba(84, 214, 206, 0.56)');
    halo.addColorStop(0.48, 'rgba(42, 168, 178, 0.34)');
    halo.addColorStop(0.82, 'rgba(20, 118, 140, 0.12)');
    halo.addColorStop(1, 'rgba(14, 88, 114, 0)');
  }
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, gyre.captureRadius + 24, 0, Math.PI * 2);
  ctx.fill();

  // 2. Capture boundary & animated circular current streamlines
  const animTime = currentsFrozen ? time * 0.14 : time;
  const ringAlpha = isPlayerOrbitingHere ? 0.58 : gyre.visited ? 0.28 : 0.46;
  ctx.strokeStyle = currentsFrozen
    ? `rgba(186, 244, 255, ${Math.min(0.85, ringAlpha + 0.26)})`
    : gyre.kind === 'volcanic'
      ? `rgba(255, 164, 96, ${Math.min(0.85, ringAlpha + 0.14)})`
      : gyre.kind === 'glacial'
        ? `rgba(190, 246, 255, ${Math.min(0.85, ringAlpha + 0.14)})`
        : gyre.kind === 'whirlpool'
          ? `rgba(148, 224, 245, ${ringAlpha})`
          : gyre.visited
            ? `rgba(164, 232, 224, ${ringAlpha})`
            : `rgba(244, 228, 178, ${ringAlpha})`;
  ctx.lineWidth = currentsFrozen ? 2.4 : isPlayerOrbitingHere ? 2.2 : 1.5;
  ctx.setLineDash([12, 14]);
  ctx.lineDashOffset = -animTime * gyre.direction * 38;
  ctx.beginPath();
  ctx.arc(0, 0, gyre.captureRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Sweet-spot ring on unvisited gyres (clean golden-aqua guide)
  if (!gyre.visited) {
    const sweetMid = (gyre.sweetMinRadius + gyre.sweetMaxRadius) * 0.5;
    ctx.strokeStyle = currentsFrozen ? 'rgba(186, 244, 255, 0.24)' : 'rgba(247, 226, 166, 0.22)';
    ctx.lineWidth = gyre.sweetMaxRadius - gyre.sweetMinRadius;
    ctx.beginPath();
    ctx.arc(0, 0, sweetMid, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Animated circular current chevrons showing spin direction clearly
  const chevronRadius = (gyre.minOrbitRadius + gyre.maxOrbitRadius) * 0.52;
  const chevronCount = 4;
  for (let i = 0; i < chevronCount; i++) {
    const a = (i / chevronCount) * Math.PI * 2 + animTime * gyre.direction * (gyre.angularSpeed * 0.45);
    const cx = Math.cos(a) * chevronRadius;
    const cy = Math.sin(a) * chevronRadius;
    const tangent = a + gyre.direction * (Math.PI / 2);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tangent);
    ctx.strokeStyle = currentsFrozen
      ? 'rgba(205, 248, 255, 0.72)'
      : isPlayerOrbitingHere
        ? 'rgba(235, 251, 252, 0.55)'
        : 'rgba(196, 242, 246, 0.34)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -4.5);
    ctx.lineTo(2, 0);
    ctx.lineTo(-6, 4.5);
    ctx.stroke();
    ctx.restore();
  }

  // Visit bloom pulse when newly charted
  if (gyre.visitFlash > 0) {
    ctx.strokeStyle = `rgba(247, 232, 178, ${gyre.visitFlash * 0.75})`;
    ctx.lineWidth = 3 + (1 - gyre.visitFlash) * 4;
    ctx.beginPath();
    ctx.arc(0, 0, gyre.captureRadius * (0.85 + (1 - gyre.visitFlash) * 0.32), 0, Math.PI * 2);
    ctx.stroke();
  }

  // High-combo bioluminescent orbital resonance arc trailing the shark's path around this gyre!
  if (isPlayerOrbitingHere && combo >= 2 && playerOrbitRadius > 0) {
    const biolum = getComboBiolumProfile(combo);
    const arcSpan = 0.95 + biolum.intensity * 1.15;
    const startA = playerOrbitAngle;
    const endA = playerOrbitAngle - gyre.direction * arcSpan;
    const anticlockwise = gyre.direction === 1;

    ctx.save();
    ctx.lineCap = 'round';
    // Wide luminous marine glow under-arc
    ctx.strokeStyle = biolum.glowRgba;
    ctx.lineWidth = 10 + biolum.intensity * 10;
    ctx.beginPath();
    ctx.arc(0, 0, playerOrbitRadius, startA, endA, anticlockwise);
    ctx.stroke();

    // Crisp bioluminescent inner wave filament
    ctx.strokeStyle = biolum.primaryColor;
    ctx.globalAlpha = 0.55 + biolum.intensity * 0.35;
    ctx.lineWidth = 2.4 + biolum.intensity * 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, playerOrbitRadius, startA, endA, anticlockwise);
    ctx.stroke();

    // Subtle concentric water ripple crest hugging the active orbital radius
    const ripplePulse = (time * 1.6) % 1;
    ctx.strokeStyle = biolum.rippleColor;
    ctx.globalAlpha = (1 - ripplePulse) * (0.28 + biolum.intensity * 0.32);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, playerOrbitRadius + ripplePulse * 24, startA, endA, anticlockwise);
    ctx.stroke();
    ctx.restore();
  }

  // 3. Draw the Earth ocean formation centerpiece
  if (gyre.kind === 'atoll') {
    drawCoralAtoll(ctx, gyre, time);
  } else if (gyre.kind === 'lighthouse') {
    drawLighthouseIslet(ctx, gyre, time);
  } else if (gyre.kind === 'whirlpool') {
    drawWhirlpool(ctx, gyre, time, isPlayerOrbitingHere);
  } else if (gyre.kind === 'volcanic') {
    drawVolcanicIsland(ctx, gyre, time);
  } else if (gyre.kind === 'glacial') {
    drawGlacialIsland(ctx, gyre, time);
  } else {
    drawBuoy(ctx, gyre, time);
  }

  ctx.restore();
}

function traceOrganicIsland(
  ctx: CanvasRenderingContext2D,
  radius: number,
  seed: number,
  bump = 0.14
): void {
  const steps = 28;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const n =
      Math.sin(a * 3 + seed) * bump +
      Math.cos(a * 5 - seed * 1.4) * (bump * 0.55);
    const r = radius * (1 + n);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawCoralAtoll(ctx: CanvasRenderingContext2D, gyre: OceanGyre, time: number): void {
  const surfPulse = Math.sin(time * 2.3 + gyre.seed) * 3.5;

  // Breaking white surf foam ring
  ctx.strokeStyle = 'rgba(240, 252, 253, 0.52)';
  ctx.lineWidth = 3.2;
  traceOrganicIsland(ctx, gyre.coreRadius + 10 + surfPulse, gyre.seed, 0.12);
  ctx.stroke();

  // Underwater sunlit reef shadow
  ctx.save();
  ctx.translate(6, 7);
  ctx.fillStyle = 'rgba(4, 24, 38, 0.36)';
  traceOrganicIsland(ctx, gyre.coreRadius + 2, gyre.seed, 0.12);
  ctx.fill();
  ctx.restore();

  // Warm sun-bleached coral sandbar
  const sandGrad = ctx.createRadialGradient(-10, -10, 4, 0, 0, gyre.coreRadius);
  sandGrad.addColorStop(0, '#f3e5c5');
  sandGrad.addColorStop(0.7, '#e2cca0');
  sandGrad.addColorStop(1, '#c5aa7b');
  ctx.fillStyle = sandGrad;
  traceOrganicIsland(ctx, gyre.coreRadius, gyre.seed, 0.12);
  ctx.fill();

  // Inner shallow turquoise lagoon
  ctx.fillStyle = '#38b8bc';
  traceOrganicIsland(ctx, gyre.coreRadius * 0.44, gyre.seed + 1.3, 0.16);
  ctx.fill();
  ctx.fillStyle = '#6ad8d2';
  traceOrganicIsland(ctx, gyre.coreRadius * 0.25, gyre.seed + 2.1, 0.14);
  ctx.fill();

  // Coastal tropical palm trees with radiating feathery fronds & sun shadows
  const palmCount = 5;
  for (let i = 0; i < palmCount; i++) {
    const a = gyre.seed + i * 1.18;
    const pr = gyre.coreRadius * 0.66;
    const px = Math.cos(a) * pr;
    const py = Math.sin(a) * pr;
    const sway = Math.sin(time * 1.4 + gyre.seed + i) * 0.08;

    // Soft tree shadow on sand
    ctx.fillStyle = 'rgba(26, 54, 40, 0.28)';
    ctx.beginPath();
    ctx.arc(px + 3.5, py + 4, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // 5 radiating palm fronds
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(a + sway);
    for (let f = 0; f < 5; f++) {
      ctx.rotate((Math.PI * 2) / 5);
      ctx.fillStyle = f % 2 === 0 ? '#2f7e4e' : '#439c5f';
      ctx.beginPath();
      ctx.ellipse(5.5, 0, 6.2, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Sunlit palm crown center
    ctx.fillStyle = '#7bd184';
    ctx.beginPath();
    ctx.arc(-1, -1, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawLighthouseIslet(ctx: CanvasRenderingContext2D, gyre: OceanGyre, time: number): void {
  const surfPulse = Math.sin(time * 2.8 + gyre.seed) * 2.8;

  // Rotating warm golden lighthouse beam sweeping across the ocean!
  ctx.save();
  ctx.rotate(gyre.lighthouseAngle);
  const beamGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, gyre.captureRadius + 20);
  beamGrad.addColorStop(0, 'rgba(255, 240, 186, 0.42)');
  beamGrad.addColorStop(0.6, 'rgba(255, 224, 145, 0.12)');
  beamGrad.addColorStop(1, 'rgba(255, 224, 145, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, gyre.captureRadius + 20, -0.22, 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Breaking white foam against rocky coast
  ctx.strokeStyle = 'rgba(232, 248, 252, 0.62)';
  ctx.lineWidth = 3.5;
  traceOrganicIsland(ctx, gyre.coreRadius + 8 + surfPulse, gyre.seed, 0.19);
  ctx.stroke();

  // Basalt rock shadow
  ctx.save();
  ctx.translate(6, 7);
  ctx.fillStyle = 'rgba(3, 18, 30, 0.45)';
  traceOrganicIsland(ctx, gyre.coreRadius + 1, gyre.seed, 0.19);
  ctx.fill();
  ctx.restore();

  // Dark volcanic basalt rock ledges
  const rockGrad = ctx.createLinearGradient(-gyre.coreRadius, -gyre.coreRadius, gyre.coreRadius, gyre.coreRadius);
  rockGrad.addColorStop(0, '#5c6e78');
  rockGrad.addColorStop(0.55, '#3b4b56');
  rockGrad.addColorStop(1, '#26333c');
  ctx.fillStyle = rockGrad;
  traceOrganicIsland(ctx, gyre.coreRadius, gyre.seed, 0.19);
  ctx.fill();

  // Inner lighter stone terrace
  ctx.fillStyle = '#6c7c85';
  traceOrganicIsland(ctx, gyre.coreRadius * 0.62, gyre.seed + 0.8, 0.15);
  ctx.fill();

  // Coastal Lighthouse tower (top-down red-and-white dome)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.arc(4, 5, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f4f6f7';
  ctx.beginPath();
  ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#c94338';
  ctx.beginPath();
  ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff5cc';
  ctx.beginPath();
  ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawWhirlpool(
  ctx: CanvasRenderingContext2D,
  gyre: OceanGyre,
  time: number,
  isPlayerOrbitingHere: boolean
): void {
  // Multi-arm swirling ocean vortex spirals
  const arms = 5;
  ctx.save();
  ctx.rotate(time * gyre.direction * 2.1);
  for (let i = 0; i < arms; i++) {
    const baseAngle = (i / arms) * Math.PI * 2;
    ctx.beginPath();
    for (let s = 0; s <= 26; s++) {
      const t = s / 26;
      const r = gyre.coreRadius * 0.45 + t * (gyre.maxOrbitRadius - gyre.coreRadius * 0.35);
      const a = baseAngle + gyre.direction * t * 2.4;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(218, 246, 252, 0.42)' : 'rgba(116, 204, 228, 0.3)';
    ctx.lineWidth = i % 2 === 0 ? 2.4 : 1.6;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();

  // Deep abyssal funnel center
  const coreGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, gyre.coreRadius + 14);
  coreGrad.addColorStop(0, '#020b16');
  coreGrad.addColorStop(0.55, '#05223b');
  coreGrad.addColorStop(0.82, 'rgba(14, 78, 114, 0.65)');
  coreGrad.addColorStop(1, 'rgba(14, 78, 114, 0)');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(0, 0, gyre.coreRadius + 14, 0, Math.PI * 2);
  ctx.fill();

  // Danger rim around vortex core when player is orbiting
  ctx.strokeStyle = isPlayerOrbitingHere
    ? `rgba(244, 152, 92, ${0.55 + Math.sin(time * 8) * 0.25})`
    : 'rgba(196, 238, 250, 0.35)';
  ctx.lineWidth = isPlayerOrbitingHere ? 2.5 : 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, gyre.coreRadius + 4, 0, Math.PI * 2);
  ctx.stroke();
}

function drawBuoy(ctx: CanvasRenderingContext2D, gyre: OceanGyre, time: number): void {
  // Expanding gentle ocean ripples around buoy
  for (let i = 0; i < 2; i++) {
    const phase = (time * 0.55 + i * 0.5) % 1;
    ctx.strokeStyle = `rgba(214, 248, 250, ${(1 - phase) * 0.38})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, gyre.coreRadius + phase * 42, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle submerged mooring shadow
  ctx.fillStyle = 'rgba(3, 20, 34, 0.36)';
  ctx.beginPath();
  ctx.arc(5, 6, gyre.coreRadius * 0.9, 0, Math.PI * 2);
  ctx.fill();

  // Yellow & white oceanographic research buoy
  const bob = Math.sin(time * 3.2 + gyre.seed) * 1.5;
  ctx.translate(0, bob);

  ctx.fillStyle = '#e8a825';
  ctx.beginPath();
  ctx.arc(0, 0, gyre.coreRadius * 0.85, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, gyre.coreRadius * 0.55, 0, Math.PI * 2);
  ctx.stroke();

  // Solar beacon top
  const blink = Math.sin(time * 4.5 + gyre.seed) > 0.35;
  ctx.fillStyle = blink ? '#fff8d4' : '#324854';
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawVolcanicIsland(ctx: CanvasRenderingContext2D, gyre: OceanGyre, time: number): void {
  const phase = gyre.volcanoPhase ?? 'dormant';
  const pulse = 0.72 + Math.sin(time * (phase === 'rumble' ? 14 : 3.2) + gyre.seed) * 0.28;
  const dangerRadius = gyre.coreRadius + 46;

  // Periodic inner-ring volcanic shockwave telegraph / active magma burst!
  if (phase === 'rumble') {
    const prog = 1 - (gyre.volcanoTimer ?? 0) / Math.max(0.1, gyre.volcanoDuration ?? 1.4);
    ctx.strokeStyle = `rgba(255, 162, 74, ${0.42 + prog * 0.48})`;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, dangerRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = `rgba(255, 98, 42, ${0.08 + prog * 0.14})`;
    ctx.beginPath();
    ctx.arc(0, 0, gyre.coreRadius + (dangerRadius - gyre.coreRadius) * prog, 0, Math.PI * 2);
    ctx.fill();
  } else if (phase === 'erupt') {
    const eruptGrad = ctx.createRadialGradient(0, 0, gyre.coreRadius * 0.5, 0, 0, dangerRadius + 10);
    eruptGrad.addColorStop(0, 'rgba(255, 224, 128, 0.75)');
    eruptGrad.addColorStop(0.6, 'rgba(255, 108, 42, 0.48)');
    eruptGrad.addColorStop(1, 'rgba(255, 84, 34, 0)');
    ctx.fillStyle = eruptGrad;
    ctx.beginPath();
    ctx.arc(0, 0, dangerRadius + 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 218, 126, 0.92)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, dangerRadius, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Steaming hot surf foam ring
  ctx.strokeStyle = 'rgba(255, 206, 174, 0.46)';
  ctx.lineWidth = 3;
  traceOrganicIsland(ctx, gyre.coreRadius + 9 + Math.sin(time * 3 + gyre.seed) * 2.5, gyre.seed, 0.21);
  ctx.stroke();

  // Basalt reef shadow
  ctx.save();
  ctx.translate(6, 7);
  ctx.fillStyle = 'rgba(6, 12, 20, 0.5)';
  traceOrganicIsland(ctx, gyre.coreRadius + 2, gyre.seed, 0.21);
  ctx.fill();
  ctx.restore();

  // Craggy dark obsidian & volcanic basalt island body
  const rockGrad = ctx.createRadialGradient(-10, -10, 4, 0, 0, gyre.coreRadius);
  rockGrad.addColorStop(0, '#5a3a35');
  rockGrad.addColorStop(0.58, '#362629');
  rockGrad.addColorStop(1, '#1d181e');
  ctx.fillStyle = rockGrad;
  traceOrganicIsland(ctx, gyre.coreRadius, gyre.seed, 0.21);
  ctx.fill();

  // Inner volcanic ridge
  ctx.fillStyle = '#472c2b';
  traceOrganicIsland(ctx, gyre.coreRadius * 0.68, gyre.seed + 0.9, 0.16);
  ctx.fill();

  // Glowing molten magma channels radiating down the volcano slopes
  ctx.strokeStyle =
    phase === 'erupt'
      ? '#ffe08a'
      : `rgba(255, 126, 48, ${0.62 + pulse * 0.32})`;
  ctx.lineWidth = phase === 'erupt' ? 2.6 : 1.9;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const a = gyre.seed + (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
    ctx.quadraticCurveTo(
      Math.cos(a + 0.22) * (gyre.coreRadius * 0.52),
      Math.sin(a + 0.22) * (gyre.coreRadius * 0.52),
      Math.cos(a - 0.08) * (gyre.coreRadius * 0.86),
      Math.sin(a - 0.08) * (gyre.coreRadius * 0.86)
    );
    ctx.stroke();
  }

  // Incandescent molten lava caldera crater
  const craterR = gyre.coreRadius * (phase === 'erupt' ? 0.42 : 0.33);
  const lavaGrad = ctx.createRadialGradient(-2, -2, 2, 0, 0, craterR);
  lavaGrad.addColorStop(0, '#fff7c4');
  lavaGrad.addColorStop(0.42, '#ff9836');
  lavaGrad.addColorStop(0.82, '#c7341a');
  lavaGrad.addColorStop(1, '#2c1517');
  ctx.fillStyle = lavaGrad;
  ctx.beginPath();
  ctx.arc(0, 0, craterR, 0, Math.PI * 2);
  ctx.fill();
}

function drawGlacialIsland(ctx: CanvasRenderingContext2D, gyre: OceanGyre, time: number): void {
  const drift = Math.sin(time * 1.8 + gyre.seed) * 2.2;

  // Crisp turquoise-frost water shelf around glacier
  ctx.strokeStyle = 'rgba(218, 250, 255, 0.62)';
  ctx.lineWidth = 2.8;
  traceOrganicIsland(ctx, gyre.coreRadius + 9 + drift, gyre.seed, 0.16);
  ctx.stroke();

  // Floating drifting pack-ice mini floes orbiting the glacier shelf
  for (let i = 0; i < 4; i++) {
    const a = gyre.seed + i * 1.57 + time * 0.14 * gyre.direction;
    const dist = gyre.coreRadius + 22 + (i % 2) * 10;
    const fx = Math.cos(a) * dist;
    const fy = Math.sin(a) * dist;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(a + i);
    ctx.fillStyle = 'rgba(216, 246, 255, 0.82)';
    ctx.strokeStyle = 'rgba(84, 178, 212, 0.72)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-7, -3);
    ctx.lineTo(4, -5);
    ctx.lineTo(8, 2);
    ctx.lineTo(-2, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Submerged cyan ice shelf shadow
  ctx.save();
  ctx.translate(5, 6);
  ctx.fillStyle = 'rgba(4, 34, 56, 0.38)';
  traceOrganicIsland(ctx, gyre.coreRadius + 2, gyre.seed, 0.16);
  ctx.fill();
  ctx.restore();

  // Faceted arctic glacier body
  const steps = 11;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2 + gyre.seed * 0.3;
    const jag = 0.86 + ((Math.sin(i * 4.3 + gyre.seed) + 1) * 0.5) * 0.28;
    const r = gyre.coreRadius * jag;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();

  const iceGrad = ctx.createLinearGradient(-gyre.coreRadius, -gyre.coreRadius, gyre.coreRadius, gyre.coreRadius);
  iceGrad.addColorStop(0, '#f2fcff');
  iceGrad.addColorStop(0.45, '#b8ecfa');
  iceGrad.addColorStop(1, '#58b4d6');
  ctx.fillStyle = iceGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Inner crystalline snowcap terrace & glacier crevasse lines
  ctx.fillStyle = '#e8faff';
  ctx.beginPath();
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI * 2 + gyre.seed;
    const r = gyre.coreRadius * (0.48 + (i % 2) * 0.1);
    const x = Math.cos(a) * r - 3;
    const y = Math.sin(a) * r - 3;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(62, 162, 198, 0.52)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-gyre.coreRadius * 0.35, -4);
  ctx.lineTo(gyre.coreRadius * 0.1, 2);
  ctx.lineTo(gyre.coreRadius * 0.38, -8);
  ctx.moveTo(-8, gyre.coreRadius * 0.32);
  ctx.lineTo(10, 6);
  ctx.stroke();
}

function drawThermalVent(ctx: CanvasRenderingContext2D, vent: ThermalVent, time: number): void {
  ctx.save();
  ctx.translate(vent.x, vent.y);

  const halfW = vent.plumeWidth * 0.5;
  const h = vent.plumeHeight;
  const pulse = 0.78 + Math.sin(vent.pulsePhase) * 0.22;
  const burst = vent.eruptionBurst;

  // 1. Rising volcanic thermal plume column (warm molten amber at vent mouth -> shimmering aqua steam upward)
  const colGrad = ctx.createLinearGradient(0, 10, 0, -h);
  colGrad.addColorStop(0, `rgba(255, 118, 48, ${0.34 + burst * 0.28})`);
  colGrad.addColorStop(0.28, `rgba(255, 178, 86, ${0.22 + burst * 0.2})`);
  colGrad.addColorStop(0.68, `rgba(98, 224, 232, ${0.15 + burst * 0.14})`);
  colGrad.addColorStop(1, 'rgba(98, 224, 232, 0)');

  const swayTop = Math.sin(time * 2.2 + vent.seed) * 10;
  ctx.fillStyle = colGrad;
  ctx.beginPath();
  ctx.moveTo(-halfW * 0.62, 6);
  ctx.quadraticCurveTo(-halfW * 1.05, -h * 0.48, -halfW * 0.85 + swayTop, -h);
  ctx.lineTo(halfW * 0.85 + swayTop, -h);
  ctx.quadraticCurveTo(halfW * 1.05, -h * 0.48, halfW * 0.62, 6);
  ctx.closePath();
  ctx.fill();

  // Inner bright superheated core jet
  const coreJet = ctx.createLinearGradient(0, 4, 0, -h * 0.88);
  coreJet.addColorStop(0, `rgba(255, 224, 132, ${0.44 + burst * 0.3})`);
  coreJet.addColorStop(0.45, `rgba(255, 152, 74, ${0.18 + burst * 0.18})`);
  coreJet.addColorStop(1, 'rgba(130, 240, 248, 0)');
  ctx.fillStyle = coreJet;
  ctx.beginPath();
  ctx.moveTo(-halfW * 0.28, 2);
  ctx.quadraticCurveTo(-halfW * 0.44, -h * 0.45, -halfW * 0.25 + swayTop * 0.7, -h * 0.88);
  ctx.lineTo(halfW * 0.25 + swayTop * 0.7, -h * 0.88);
  ctx.quadraticCurveTo(halfW * 0.44, -h * 0.45, halfW * 0.28, 2);
  ctx.closePath();
  ctx.fill();

  // 2. Animated upward thermal jet chevrons (instant visual affordance: upward super-speed boost!)
  const chevronCount = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < chevronCount; i++) {
    const progress = (time * (1.25 + burst * 0.9) + i / chevronCount) % 1;
    const cy = -24 - progress * (h - 46);
    const cx = swayTop * progress * 0.8;
    const alpha = Math.sin(progress * Math.PI) * (0.64 + burst * 0.28);
    const w = 11 + progress * 6;
    ctx.strokeStyle =
      progress < 0.45
        ? `rgba(255, 214, 128, ${alpha})`
        : `rgba(162, 246, 252, ${alpha})`;
    ctx.lineWidth = 2.1 + burst * 0.9;
    ctx.beginPath();
    ctx.moveTo(cx - w, cy + 7);
    ctx.lineTo(cx, cy - 4);
    ctx.lineTo(cx + w, cy + 7);
    ctx.stroke();
  }

  // 3. Rising superheated volcanic embers & thermal steam bubbles inside plume
  for (let b = 0; b < 7; b++) {
    const p = (time * (0.95 + (b % 3) * 0.28) + b * 0.17 + vent.seed) % 1;
    const by = -10 - p * (h - 18);
    const bx =
      Math.sin(p * 6 + b * 2.1 + vent.seed) * (halfW * (0.3 + p * 0.42)) + swayTop * p * 0.7;
    const fade = Math.sin(p * Math.PI);
    const isEmber = b % 2 === 0 && p < 0.58;
    if (isEmber) {
      ctx.fillStyle = `rgba(255, 198, 102, ${fade * (0.85 + burst * 0.15)})`;
      ctx.beginPath();
      ctx.arc(bx, by, 1.8 + (1 - p) * 1.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const br = 2.2 + p * 2.6;
      ctx.strokeStyle = `rgba(205, 250, 255, ${fade * 0.62})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // 4. Deep-sea basalt hydrothermal chimney mound (volcanic black smoker base)
  ctx.save();
  ctx.translate(4, 6);
  ctx.fillStyle = 'rgba(2, 10, 18, 0.5)';
  traceOrganicIsland(ctx, 27, vent.seed, 0.2);
  ctx.fill();
  ctx.restore();

  const moundGrad = ctx.createRadialGradient(-5, -5, 4, 0, 0, 27);
  moundGrad.addColorStop(0, '#443536');
  moundGrad.addColorStop(0.55, '#27262d');
  moundGrad.addColorStop(1, '#141922');
  ctx.fillStyle = moundGrad;
  ctx.strokeStyle = 'rgba(255, 152, 74, 0.42)';
  ctx.lineWidth = 1.4;
  traceOrganicIsland(ctx, 25, vent.seed, 0.2);
  ctx.fill();
  ctx.stroke();

  // Molten magma veins radiating from the vent throat
  ctx.strokeStyle = `rgba(255, 134, 54, ${0.58 * pulse + burst * 0.35})`;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  for (let k = 0; k < 5; k++) {
    const a = vent.seed + (k / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
    ctx.lineTo(Math.cos(a + 0.14) * 19, Math.sin(a + 0.14) * 19);
    ctx.stroke();
  }

  // Incandescent caldera mouth
  const mouthGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, 12.5);
  mouthGrad.addColorStop(0, '#fff4bf');
  mouthGrad.addColorStop(0.45, '#ff8d38');
  mouthGrad.addColorStop(0.85, '#9e2a18');
  mouthGrad.addColorStop(1, '#261414');
  ctx.fillStyle = mouthGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 11.5 + burst * 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCollectible(ctx: CanvasRenderingContext2D, c: Collectible, time: number): void {
  if (c.collected) return;
  ctx.save();
  ctx.translate(c.x, c.y);

  if (c.kind === 'pearl') {
    const pulse = 1 + Math.sin(time * 4 + c.bobPhase) * 0.08;
    ctx.scale(pulse, pulse);

    // Subtle aquatic glow
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 15);
    g.addColorStop(0, 'rgba(255, 250, 238, 0.45)');
    g.addColorStop(1, 'rgba(255, 250, 238, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();

    // Iridescent ocean pearl
    const pg = ctx.createRadialGradient(-3, -3, 1, 0, 0, 8.5);
    pg.addColorStop(0, '#ffffff');
    pg.addColorStop(0.55, '#f4ede1');
    pg.addColorStop(1, '#a9c7d1');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(10, 46, 68, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else if (c.kind === 'fish') {
    // Species-authentic collectable ocean fish!
    const sp = getFishSpecies(c.fishSpeciesId);
    const wiggle = Math.sin(time * 9.5 + c.bobPhase) * 0.22;
    ctx.rotate(-Math.PI * 0.35 + wiggle);
    ctx.scale(sp.sizeScale, sp.sizeScale);

    // Subtle bioluminescent / rare species aura halo
    if (sp.glowColor) {
      const fg = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
      fg.addColorStop(0, sp.glowColor);
      fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shadow
    ctx.fillStyle = 'rgba(3, 20, 34, 0.28)';
    ctx.beginPath();
    ctx.ellipse(2, 4, 10.5, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pectoral & tail fins
    ctx.fillStyle = sp.finColor;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(sp.id === 'abyssal_oarfish' ? -18 : -14.5, -5);
    ctx.lineTo(sp.id === 'abyssal_oarfish' ? -15 : -12, 0);
    ctx.lineTo(sp.id === 'abyssal_oarfish' ? -18 : -14.5, 5);
    ctx.closePath();
    ctx.fill();

    // Main fish body
    ctx.fillStyle = sp.bodyColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, sp.id === 'abyssal_oarfish' ? 13 : 10.5, sp.id === 'abyssal_oarfish' ? 3.2 : 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Species-specific markings
    if (sp.id === 'clownfish') {
      ctx.fillStyle = sp.accentColor;
      ctx.fillRect(1.5, -4, 2.2, 8);
      ctx.fillRect(-4.5, -3.5, 2.0, 7);
    } else if (sp.id === 'lanternfish') {
      ctx.fillStyle = sp.accentColor;
      for (let d = -5; d <= 4; d += 3) {
        ctx.beginPath();
        ctx.arc(d, 1.4, 1.05, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sp.id === 'abyssal_oarfish') {
      // Iconic crimson oarfish crown plumes
      ctx.strokeStyle = sp.accentColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(9, -1);
      ctx.lineTo(14, -6);
      ctx.moveTo(8, 1);
      ctx.lineTo(13, 6);
      ctx.stroke();
    } else {
      // Shimmering dorsal stripe / glint
      ctx.fillStyle = sp.accentColor;
      ctx.beginPath();
      ctx.ellipse(2, -1.1, 5.5, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp fish eye
    ctx.fillStyle = '#071b2b';
    ctx.beginPath();
    ctx.arc(6.5, -1, 1.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (c.kind === 'oyster_stealth' || c.kind === 'oyster_freeze') {
    // Special Fluted Giant Ocean Oyster Power-Up (Invisibility vs Current Freeze)
    const isStealth = c.kind === 'oyster_stealth';
    const pulse = 1 + Math.sin(time * 4.2 + c.bobPhase) * 0.08;
    const rock = Math.sin(time * 2.2 + c.bobPhase) * 0.14;

    // Luminous underwater aura ring
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 27);
    if (isStealth) {
      aura.addColorStop(0, 'rgba(218, 198, 255, 0.58)');
      aura.addColorStop(0.65, 'rgba(148, 132, 224, 0.22)');
      aura.addColorStop(1, 'rgba(148, 132, 224, 0)');
    } else {
      aura.addColorStop(0, 'rgba(176, 245, 255, 0.62)');
      aura.addColorStop(0.65, 'rgba(84, 212, 242, 0.24)');
      aura.addColorStop(1, 'rgba(84, 212, 242, 0)');
    }
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.fill();

    // Rotating subtle power ring around oyster
    ctx.strokeStyle = isStealth ? 'rgba(220, 206, 255, 0.55)' : 'rgba(176, 246, 255, 0.62)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, 18.5, time * 1.4, time * 1.4 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.rotate(rock);
    ctx.scale(pulse, pulse);

    // Drop shadow
    ctx.fillStyle = 'rgba(4, 18, 30, 0.36)';
    ctx.beginPath();
    ctx.ellipse(2, 4, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lower scalloped oyster shell valve
    ctx.fillStyle = isStealth ? '#5a5078' : '#2f6d87';
    ctx.strokeStyle = '#071f33';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.quadraticCurveTo(-15, 7, -14, -4);
    ctx.quadraticCurveTo(-7, -11, 0, -9);
    ctx.quadraticCurveTo(7, -11, 14, -4);
    ctx.quadraticCurveTo(15, 7, 0, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fluted shell ribs (mother-of-pearl ridges)
    ctx.strokeStyle = isStealth ? 'rgba(228, 216, 252, 0.52)' : 'rgba(198, 246, 255, 0.55)';
    ctx.lineWidth = 1.1;
    for (let r = -2; r <= 2; r++) {
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.lineTo(r * 5.2, -5.5);
      ctx.stroke();
    }

    // Inner iridescent oyster cavity
    ctx.fillStyle = isStealth ? '#2d2545' : '#133c52';
    ctx.beginPath();
    ctx.ellipse(0, -1, 9.5, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gleaming central power pearl (Phantom Moonstone vs Arctic Ice Crystal)
    const pearlGrad = ctx.createRadialGradient(-2, -3, 1, 0, -1, 6.2);
    if (isStealth) {
      pearlGrad.addColorStop(0, '#ffffff');
      pearlGrad.addColorStop(0.55, '#dfd0ff');
      pearlGrad.addColorStop(1, '#9b7be6');
    } else {
      pearlGrad.addColorStop(0, '#ffffff');
      pearlGrad.addColorStop(0.55, '#c4f8ff');
      pearlGrad.addColorStop(1, '#48cbe8');
    }
    ctx.fillStyle = pearlGrad;
    ctx.beginPath();
    ctx.arc(0, -1, 5.8, 0, Math.PI * 2);
    ctx.fill();

    // Tiny frost crystal star on freeze pearl or crescent shimmer on stealth pearl
    if (!isStealth) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-4, -1);
      ctx.lineTo(4, -1);
      ctx.moveTo(0, -5);
      ctx.lineTo(0, 3);
      ctx.stroke();
    }
  } else {
    // Golden Nautilus shell (healing / high-value treasure)
    const rot = time * 1.4 + c.bobPhase;
    const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 22);
    glow.addColorStop(0, 'rgba(248, 208, 102, 0.55)');
    glow.addColorStop(1, 'rgba(248, 208, 102, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(rot);
    ctx.fillStyle = '#f2be49';
    ctx.strokeStyle = '#6e4510';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Nautilus inner spiral
    ctx.strokeStyle = '#fff5d1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let s = 0; s <= 18; s++) {
      const t = s / 18;
      const a = t * Math.PI * 3.2;
      const r = t * 8.5;
      const sx = Math.cos(a) * r;
      const sy = Math.sin(a) * r;
      if (s === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
  }

  ctx.restore();
}

function drawHazard(
  ctx: CanvasRenderingContext2D,
  h: OceanHazard,
  time: number,
  currentsFrozen = false
): void {
  if (!h.alive) return;
  ctx.save();
  ctx.translate(h.x, h.y);

  if (h.kind === 'jellyfish') {
    const isTelegraph = h.phase === 'telegraph';
    const isActive = h.phase === 'active';

    // Telegraph / Active stinging ring
    if (isTelegraph) {
      const prog = 1 - h.phaseTimer / Math.max(0.01, h.phaseDuration);
      ctx.strokeStyle = `rgba(252, 166, 94, ${0.4 + prog * 0.55})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, h.activeRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (isActive) {
      const g = ctx.createRadialGradient(0, 0, 8, 0, 0, h.activeRadius);
      g.addColorStop(0, 'rgba(255, 152, 92, 0.45)');
      g.addColorStop(1, 'rgba(255, 114, 72, 0.08)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, h.activeRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 198, 138, 0.85)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, h.activeRadius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.rotate(h.angle);
    const pulse = isTelegraph ? 0.82 : isActive ? 1.18 : 1 + Math.sin(time * 4.5 + h.id) * 0.08;
    ctx.scale(pulse, 2 - pulse);

    // Trailing delicate tentacles
    ctx.strokeStyle = isActive ? 'rgba(255, 206, 156, 0.85)' : 'rgba(242, 148, 108, 0.65)';
    ctx.lineWidth = 1.6;
    for (let t = -2; t <= 2; t++) {
      ctx.beginPath();
      ctx.moveTo(-6, t * 4.5);
      const sway = Math.sin(time * 7 + t + h.id) * 5;
      ctx.quadraticCurveTo(-18, t * 5 + sway, -28, t * 4 - sway * 0.7);
      ctx.stroke();
    }

    // Translucent Compass Jellyfish bell
    const bellGrad = ctx.createRadialGradient(4, -2, 2, 0, 0, 17);
    bellGrad.addColorStop(0, isActive ? '#ffe6be' : '#ffd2a8');
    bellGrad.addColorStop(0.65, isActive ? '#f2784b' : '#e07a52');
    bellGrad.addColorStop(1, 'rgba(182, 68, 48, 0.72)');
    ctx.fillStyle = bellGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 16, -Math.PI * 0.68, Math.PI * 0.68);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 232, 204, 0.7)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
  } else if (h.kind === 'swordfish') {
    // Telegraph lunge corridor sightline!
    if (h.phase === 'telegraph') {
      const prog = 1 - h.phaseTimer / Math.max(0.01, h.phaseDuration);
      ctx.save();
      ctx.rotate(Math.atan2(h.lungeDirY, h.lungeDirX));
      const beam = ctx.createLinearGradient(0, 0, 260, 0);
      beam.addColorStop(0, `rgba(238, 108, 86, ${0.42 + prog * 0.3})`);
      beam.addColorStop(1, 'rgba(238, 108, 86, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(14, -12);
      ctx.lineTo(260, -18);
      ctx.lineTo(260, 18);
      ctx.lineTo(14, 12);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = `rgba(255, 224, 212, ${0.55 + prog * 0.4})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(240, 0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.rotate(h.angle);
    const tailWag = Math.sin(time * (h.phase === 'active' ? 24 : 10) + h.id) * 5.5;

    // Fast streamlined surface wake
    ctx.strokeStyle = h.phase === 'active' ? 'rgba(244, 252, 255, 0.72)' : 'rgba(210, 240, 248, 0.34)';
    ctx.lineWidth = h.phase === 'active' ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-24, -14);
    ctx.moveTo(20, 0);
    ctx.lineTo(-24, 14);
    ctx.stroke();

    // Long gleaming swordfish bill!
    ctx.strokeStyle = h.phase === 'telegraph' ? '#ffd0ba' : '#c8e4f2';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(42, 0);
    ctx.stroke();

    // Pelagic cobalt-indigo swordfish body (distinct from player's slate-grey shark)
    ctx.fillStyle = h.phase === 'telegraph' ? '#613954' : '#1b3d78';
    // Narrow swept fins
    ctx.beginPath();
    ctx.moveTo(4, -5);
    ctx.lineTo(-9, -18);
    ctx.lineTo(-8, -4);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(4, 5);
    ctx.lineTo(-9, 18);
    ctx.lineTo(-8, 4);
    ctx.closePath();
    ctx.fill();

    // Sleek lance torso
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.quadraticCurveTo(8, -8.5, -18, -3.2);
    ctx.lineTo(-30, tailWag);
    ctx.lineTo(-18, 3.2);
    ctx.quadraticCurveTo(8, 8.5, 22, 0);
    ctx.closePath();
    ctx.fill();

    // High crescent tail fin
    ctx.beginPath();
    ctx.moveTo(-26, tailWag);
    ctx.lineTo(-39, tailWag - 12);
    ctx.lineTo(-32, tailWag);
    ctx.lineTo(-39, tailWag + 12);
    ctx.closePath();
    ctx.fill();

    // Tall metallic cobalt sail ridge
    ctx.fillStyle = h.phase === 'telegraph' ? '#f07159' : '#4a8fe0';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (h.kind === 'swell') {
    // Rogue Swell / Waterspout area-denial eruption
    if (h.phase === 'patrol') {
      // Quiet shimmering eddy hint
      ctx.strokeStyle = 'rgba(182, 232, 244, 0.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 22 + Math.sin(time * 2.5 + h.id) * 3, 0, Math.PI * 2);
      ctx.stroke();
    } else if (h.phase === 'telegraph') {
      const prog = 1 - h.phaseTimer / Math.max(0.01, h.phaseDuration);
      ctx.fillStyle = `rgba(210, 244, 250, ${0.08 + prog * 0.14})`;
      ctx.beginPath();
      ctx.arc(0, 0, h.activeRadius, 0, Math.PI * 2);
      ctx.fill();

      // Expanding warning boundary
      ctx.strokeStyle = `rgba(244, 178, 108, ${0.5 + prog * 0.45})`;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, h.activeRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Boiling inner foam growing to match outer boundary
      ctx.strokeStyle = 'rgba(240, 252, 255, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(8, h.activeRadius * prog), 0, Math.PI * 2);
      ctx.stroke();
    } else if (h.phase === 'active') {
      // Dramatic white-aqua turbulent eruption
      const g = ctx.createRadialGradient(0, 0, 8, 0, 0, h.activeRadius);
      g.addColorStop(0, 'rgba(248, 254, 255, 0.85)');
      g.addColorStop(0.55, 'rgba(132, 222, 238, 0.55)');
      g.addColorStop(1, 'rgba(42, 152, 182, 0.12)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, h.activeRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, h.activeRadius - 2, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (h.kind === 'giant_squid') {
    // Deep-Water Mini-Boss 1: Giant Abyssal Squid (Dev Mürekkep Balığı)
    const phase = h.tentaclePhase ?? time * 5.5;
    const isTelegraph = h.phase === 'telegraph';
    const isActive = h.phase === 'active';

    // Telegraph strike zone cone + tentacle reach warning
    if (isTelegraph) {
      const prog = 1 - h.phaseTimer / Math.max(0.01, h.phaseDuration);
      ctx.save();
      ctx.rotate(Math.atan2(h.lungeDirY, h.lungeDirX));
      const cone = ctx.createLinearGradient(0, 0, 290, 0);
      cone.addColorStop(0, `rgba(220, 62, 74, ${0.42 + prog * 0.28})`);
      cone.addColorStop(1, 'rgba(220, 62, 74, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(16, -24);
      ctx.lineTo(290, -40);
      ctx.lineTo(290, 40);
      ctx.lineTo(16, 24);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 206, 178, ${0.55 + prog * 0.4})`;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.moveTo(26, 0);
      ctx.lineTo(275, 0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Dark abyssal sepia ink cloud when lunging!
    if (isActive) {
      const ink = ctx.createRadialGradient(-18, 0, 8, -18, 0, 62);
      ink.addColorStop(0, 'rgba(12, 8, 22, 0.72)');
      ink.addColorStop(0.6, 'rgba(34, 14, 34, 0.35)');
      ink.addColorStop(1, 'rgba(34, 14, 34, 0)');
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(-18, 0, 62, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.rotate(h.angle);

    // Subtle deep-water menace shadow
    ctx.fillStyle = 'rgba(4, 12, 24, 0.42)';
    ctx.beginPath();
    ctx.ellipse(-6, 6, 46, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // 6 undulating muscular tentacles + 2 long feeding clubs trailing behind/sweeping forward
    ctx.lineCap = 'round';
    for (let t = -3; t <= 3; t++) {
      if (t === 0) continue;
      const spread = t * 5.8;
      const wave1 = Math.sin(phase + t * 0.9) * (isActive ? 13 : 9);
      const wave2 = Math.cos(phase * 1.2 + t) * 11;
      const isClub = Math.abs(t) === 1;
      const length = isClub ? 66 : 48;

      ctx.strokeStyle = isTelegraph ? '#e85d56' : isClub ? '#b53145' : '#8f2238';
      ctx.lineWidth = isClub ? 4.2 : 3.2;
      ctx.beginPath();
      ctx.moveTo(14, spread * 0.55);
      ctx.bezierCurveTo(
        14 + length * 0.38,
        spread + wave1,
        14 + length * 0.74,
        spread * 1.15 - wave2,
        14 + length,
        spread * 0.9 + wave1 * 0.5
      );
      ctx.stroke();

      // Lighter pale sucker tips on feeding clubs
      if (isClub) {
        ctx.fillStyle = '#f2b8a2';
        ctx.beginPath();
        ctx.ellipse(14 + length, spread * 0.9 + wave1 * 0.5, 5.5, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Broad spearhead mantle fins at rear of squid
    ctx.fillStyle = isTelegraph ? '#c93848' : '#731b30';
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.lineTo(-48, -24);
    ctx.lineTo(-56, 0);
    ctx.lineTo(-48, 24);
    ctx.closePath();
    ctx.fill();

    // Giant torpedo mantle body
    const mantleGrad = ctx.createLinearGradient(-52, -16, 20, 16);
    mantleGrad.addColorStop(0, isTelegraph ? '#d43d4c' : '#63162b');
    mantleGrad.addColorStop(0.55, isTelegraph ? '#e85b58' : '#9c253d');
    mantleGrad.addColorStop(1, isTelegraph ? '#ff8f7a' : '#bf3d50');
    ctx.fillStyle = mantleGrad;
    ctx.strokeStyle = '#1b0812';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-54, 0);
    ctx.quadraticCurveTo(-30, -19, 10, -15);
    ctx.quadraticCurveTo(22, -11, 20, 0);
    ctx.quadraticCurveTo(22, 11, 10, 15);
    ctx.quadraticCurveTo(-30, 19, -54, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Natural mottled bioluminescent dorsal spots
    ctx.fillStyle = 'rgba(255, 208, 172, 0.36)';
    ctx.beginPath();
    ctx.arc(-18, -5, 3.2, 0, Math.PI * 2);
    ctx.arc(-6, 4, 2.6, 0, Math.PI * 2);
    ctx.arc(-28, 3, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Piercing glowing amber abyssal squid eyes
    ctx.fillStyle = '#ffcf5c';
    ctx.beginPath();
    ctx.arc(13, -7.5, 4.2, 0, Math.PI * 2);
    ctx.arc(13, 7.5, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#11060b';
    ctx.beginPath();
    ctx.arc(14.5, -7.5, 2.1, 0, Math.PI * 2);
    ctx.arc(14.5, 7.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (h.kind === 'mako_boss') {
    // Deep-Water Mini-Boss 2: Giant Apex Mako / Hunter Shark (Camgöz Köpekbalığı)
    const isTelegraph = h.phase === 'telegraph';
    const isActive = h.phase === 'active';

    // Wide apex bite lunge corridor telegraph
    if (isTelegraph) {
      const prog = 1 - h.phaseTimer / Math.max(0.01, h.phaseDuration);
      ctx.save();
      ctx.rotate(Math.atan2(h.lungeDirY, h.lungeDirX));
      const beam = ctx.createLinearGradient(0, 0, 340, 0);
      beam.addColorStop(0, `rgba(235, 76, 66, ${0.44 + prog * 0.3})`);
      beam.addColorStop(1, 'rgba(235, 76, 66, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(22, -20);
      ctx.lineTo(340, -32);
      ctx.lineTo(340, 32);
      ctx.lineTo(22, 20);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = `rgba(255, 218, 186, ${0.6 + prog * 0.38})`;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.moveTo(30, 0);
      ctx.lineTo(320, 0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.rotate(h.angle);
    const tailWag = Math.sin(time * (isActive ? 22 : 9) + h.id) * 9.5;

    // Natural curved bow wake trailing cleanly outside the pectoral fins
    ctx.strokeStyle = isActive ? 'rgba(240, 252, 255, 0.56)' : 'rgba(182, 226, 240, 0.22)';
    ctx.lineWidth = isActive ? 2.6 : 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(42, -3);
    ctx.quadraticCurveTo(10, -24, -44, -40);
    ctx.moveTo(42, 3);
    ctx.quadraticCurveTo(10, 24, -44, 40);
    ctx.stroke();

    // Heavy underwater drop shadow
    ctx.fillStyle = 'rgba(2, 10, 20, 0.46)';
    ctx.beginPath();
    ctx.ellipse(-4, 7, 44, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Swept scythe pectoral fins (huge apex predator span)
    ctx.fillStyle = isTelegraph ? '#45283d' : '#1b2b42';
    ctx.beginPath();
    ctx.moveTo(14, -10);
    ctx.lineTo(-8, -38);
    ctx.lineTo(-17, -33);
    ctx.lineTo(-9, -9);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(14, 10);
    ctx.lineTo(-8, 38);
    ctx.lineTo(-17, 33);
    ctx.lineTo(-9, 9);
    ctx.closePath();
    ctx.fill();

    // Rear pelvic fins
    ctx.fillStyle = '#152336';
    ctx.beginPath();
    ctx.moveTo(-16, -6);
    ctx.lineTo(-26, -16);
    ctx.lineTo(-29, -5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-16, 6);
    ctx.lineTo(-26, 16);
    ctx.lineTo(-29, 5);
    ctx.closePath();
    ctx.fill();

    // Massive dark slate-indigo Camgöz torso
    const makoGrad = ctx.createLinearGradient(-44, -15, 44, 15);
    makoGrad.addColorStop(0, isTelegraph ? '#3b1e30' : '#122033');
    makoGrad.addColorStop(0.55, isTelegraph ? '#612d3d' : '#233b59');
    makoGrad.addColorStop(1, isTelegraph ? '#8a4450' : '#3d5c80');
    ctx.fillStyle = makoGrad;
    ctx.strokeStyle = '#07111e';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(46, 0);
    ctx.quadraticCurveTo(33, -12.5, 16, -15);
    ctx.quadraticCurveTo(-5, -16.5, -28, -7);
    ctx.lineTo(-46, tailWag * 0.65);
    ctx.lineTo(-28, 7);
    ctx.quadraticCurveTo(-5, 16.5, 16, 15);
    ctx.quadraticCurveTo(33, 12.5, 46, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Giant lunate crescent tail fin
    ctx.fillStyle = '#142236';
    ctx.beginPath();
    ctx.moveTo(-40, tailWag * 0.55);
    ctx.quadraticCurveTo(-52, tailWag - 22, -62, tailWag - 20);
    ctx.quadraticCurveTo(-53, tailWag, -60, tailWag + 18);
    ctx.quadraticCurveTo(-50, tailWag + 20, -40, tailWag * 0.55);
    ctx.closePath();
    ctx.fill();

    // Battle scars across dorsal back + crimson gill slits
    ctx.strokeStyle = 'rgba(232, 134, 118, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(4, -7);
    ctx.lineTo(-5, -1);
    ctx.moveTo(0, -8);
    ctx.lineTo(-9, -2);
    ctx.stroke();

    // Fierce glowing amber-red hunter eyes
    ctx.fillStyle = isTelegraph || isActive ? '#ff5947' : '#f5b841';
    ctx.beginPath();
    ctx.arc(31, -6.8, 2.6, 0, Math.PI * 2);
    ctx.arc(31, 6.8, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Tall scarred dorsal fin ridge
    ctx.fillStyle = '#0e1929';
    ctx.strokeStyle = 'rgba(220, 240, 250, 0.48)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.quadraticCurveTo(-3, -6, -18, 0);
    ctx.quadraticCurveTo(-3, 6, 11, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Subtle frost ring around chilled enemies while Current Freeze oyster is active
  if (currentsFrozen) {
    ctx.rotate(-h.angle);
    ctx.strokeStyle = 'rgba(180, 244, 255, 0.62)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, h.radius + 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

function drawFishingVessel(
  ctx: CanvasRenderingContext2D,
  v: FishingVessel,
  time: number,
  currentsFrozen = false
): void {
  if (!v.alive) return;
  const isTelegraph = v.phase === 'telegraph';
  const isActive = v.phase === 'active';
  const prog = 1 - v.phaseTimer / Math.max(0.05, v.phaseDuration);

  // 1. World-space attack projections (fishing line/hook, cast net, tethered harpoon, stern trawl net)
  ctx.save();
  if (v.tier === 'angler_boat' && (isTelegraph || isActive)) {
    // Fishing rod line from boat to water hook target
    ctx.strokeStyle = isActive ? 'rgba(248, 242, 224, 0.85)' : 'rgba(248, 228, 178, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(v.x, v.y);
    ctx.lineTo(v.aimX, v.aimY);
    ctx.stroke();

    if (isTelegraph) {
      ctx.strokeStyle = `rgba(255, 198, 112, ${0.42 + prog * 0.48})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(v.aimX, v.aimY, v.projRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      const bob = Math.sin(time * 12 + v.id) * 2;
      ctx.fillStyle = 'rgba(255, 152, 92, 0.22)';
      ctx.beginPath();
      ctx.arc(v.aimX, v.aimY, v.projRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 224, 172, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(v.aimX, v.aimY, v.projRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Red-white fishing bobber + metal J-hook
      ctx.fillStyle = '#e84d3d';
      ctx.beginPath();
      ctx.arc(v.aimX, v.aimY - 4 + bob, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(v.aimX, v.aimY - 2.5 + bob, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d8e8f0';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(v.aimX, v.aimY + 1 + bob);
      ctx.lineTo(v.aimX, v.aimY + 9 + bob);
      ctx.arc(v.aimX - 3, v.aimY + 9 + bob, 3, 0, Math.PI);
      ctx.stroke();
    }
  } else if (v.tier === 'net_skiff' && (isTelegraph || isActive)) {
    // Rope lines from skiff to net
    ctx.strokeStyle = 'rgba(232, 206, 154, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(v.x, v.y);
    ctx.lineTo(v.aimX, v.aimY);
    ctx.stroke();

    if (isTelegraph) {
      ctx.fillStyle = `rgba(244, 178, 94, ${0.08 + prog * 0.12})`;
      ctx.beginPath();
      ctx.arc(v.aimX, v.aimY, v.projRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(247, 198, 108, ${0.5 + prog * 0.45})`;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(v.aimX, v.aimY, v.projRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      // Wide criss-cross rope fishing net with cork floats!
      const nr = v.projRadius;
      ctx.save();
      ctx.beginPath();
      ctx.arc(v.aimX, v.aimY, nr, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(218, 176, 106, 0.2)';
      ctx.fill();
      ctx.clip();

      ctx.strokeStyle = 'rgba(242, 214, 162, 0.72)';
      ctx.lineWidth = 1.3;
      const step = 12;
      for (let d = -nr; d <= nr; d += step) {
        ctx.beginPath();
        ctx.moveTo(v.aimX + d, v.aimY - nr);
        ctx.lineTo(v.aimX + d + nr * 0.4, v.aimY + nr);
        ctx.moveTo(v.aimX - nr, v.aimY + d);
        ctx.lineTo(v.aimX + nr, v.aimY + d + nr * 0.35);
        ctx.stroke();
      }
      ctx.restore();

      ctx.strokeStyle = '#f2c97d';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(v.aimX, v.aimY, nr, 0, Math.PI * 2);
      ctx.stroke();

      // Orange cork buoy floats around net perimeter
      ctx.fillStyle = '#e86f3a';
      for (let f = 0; f < 8; f++) {
        const a = (f / 8) * Math.PI * 2 + time * 0.4;
        ctx.beginPath();
        ctx.arc(v.aimX + Math.cos(a) * nr, v.aimY + Math.sin(a) * nr, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (v.tier === 'harpoon_boat' || v.tier === 'factory_trawler') {
    // Factory Trawler continuous stern trawl net dragged behind the ship!
    if (v.tier === 'factory_trawler') {
      const sternX = v.x - Math.cos(v.heading) * 62;
      const sternY = v.y - Math.sin(v.heading) * 62;
      const netR = 54;
      const leftAttachX = v.x - Math.cos(v.heading) * 32 - Math.sin(v.heading) * 18;
      const leftAttachY = v.y - Math.sin(v.heading) * 32 + Math.cos(v.heading) * 18;
      const rightAttachX = v.x - Math.cos(v.heading) * 32 + Math.sin(v.heading) * 18;
      const rightAttachY = v.y - Math.sin(v.heading) * 32 - Math.cos(v.heading) * 18;

      ctx.strokeStyle = 'rgba(230, 198, 146, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(leftAttachX, leftAttachY);
      ctx.lineTo(sternX - Math.sin(v.heading) * netR * 0.8, sternY + Math.cos(v.heading) * netR * 0.8);
      ctx.moveTo(rightAttachX, rightAttachY);
      ctx.lineTo(sternX + Math.sin(v.heading) * netR * 0.8, sternY - Math.cos(v.heading) * netR * 0.8);
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.arc(sternX, sternY, netR, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(218, 152, 84, 0.2)';
      ctx.fill();
      ctx.clip();
      ctx.strokeStyle = 'rgba(244, 206, 148, 0.64)';
      ctx.lineWidth = 1.25;
      for (let d = -netR; d <= netR; d += 12) {
        ctx.beginPath();
        ctx.moveTo(sternX + d, sternY - netR);
        ctx.lineTo(sternX + d, sternY + netR);
        ctx.moveTo(sternX - netR, sternY + d);
        ctx.lineTo(sternX + netR, sternY + d);
        ctx.stroke();
      }
      ctx.restore();

      ctx.strokeStyle = 'rgba(248, 178, 92, 0.85)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(sternX, sternY, netR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Harpoon sightline telegraph & tethered active steel harpoon bolt!
    if (isTelegraph) {
      const range = v.tier === 'factory_trawler' ? 350 : 320;
      const endX = v.x + Math.cos(v.aimAngle) * range;
      const endY = v.y + Math.sin(v.aimAngle) * range;
      ctx.strokeStyle = `rgba(255, 114, 92, ${0.48 + prog * 0.45})`;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.moveTo(v.x, v.y);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (isActive) {
      // Taut harpoon tether rope
      ctx.strokeStyle = 'rgba(242, 232, 208, 0.85)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(v.x, v.y);
      ctx.lineTo(v.projX, v.projY);
      ctx.stroke();

      // Barbed steel harpoon spearhead
      ctx.save();
      ctx.translate(v.projX, v.projY);
      ctx.rotate(v.aimAngle);
      ctx.fillStyle = '#ff8b6e';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(-7, -7);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-7, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();

  // 2. Vessel Hull (rotated to heading)
  ctx.save();
  ctx.translate(v.x, v.y);
  ctx.rotate(v.heading);

  const hullLen =
    v.tier === 'factory_trawler'
      ? 54
      : v.tier === 'harpoon_boat'
        ? 36
        : v.tier === 'net_skiff'
          ? 30
          : 26;
  const hullHalfW =
    v.tier === 'factory_trawler'
      ? 21
      : v.tier === 'harpoon_boat'
        ? 13
        : v.tier === 'net_skiff'
          ? 11.5
          : 10;

  // Bow white water V-wake
  ctx.strokeStyle = 'rgba(222, 248, 255, 0.44)';
  ctx.lineWidth = v.tier === 'factory_trawler' ? 2.8 : 1.7;
  ctx.beginPath();
  ctx.moveTo(hullLen * 0.85, 0);
  ctx.lineTo(-hullLen * 1.15, -hullHalfW * 1.6);
  ctx.moveTo(hullLen * 0.85, 0);
  ctx.lineTo(-hullLen * 1.15, hullHalfW * 1.6);
  ctx.stroke();

  // Hull drop shadow
  ctx.fillStyle = 'rgba(3, 14, 26, 0.45)';
  ctx.beginPath();
  ctx.ellipse(3, 5, hullLen * 0.95, hullHalfW * 0.98, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pointed vessel hull silhouette
  ctx.beginPath();
  ctx.moveTo(hullLen, 0);
  ctx.quadraticCurveTo(hullLen * 0.48, -hullHalfW, -hullLen * 0.78, -hullHalfW * 0.88);
  ctx.lineTo(-hullLen * 0.92, -hullHalfW * 0.62);
  ctx.lineTo(-hullLen * 0.92, hullHalfW * 0.62);
  ctx.lineTo(-hullLen * 0.78, hullHalfW * 0.88);
  ctx.quadraticCurveTo(hullLen * 0.48, hullHalfW, hullLen, 0);
  ctx.closePath();

  if (v.tier === 'angler_boat') {
    ctx.fillStyle = '#c4864b';
    ctx.fill();
    ctx.strokeStyle = '#4a2b14';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Wooden benches
    ctx.fillStyle = '#8f5a2c';
    ctx.fillRect(-10, -hullHalfW * 0.72, 4, hullHalfW * 1.44);
    ctx.fillRect(4, -hullHalfW * 0.66, 4, hullHalfW * 1.32);
    // Angler sun hat
    ctx.fillStyle = '#f2dca4';
    ctx.beginPath();
    ctx.arc(-1, 0, 4.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (v.tier === 'net_skiff') {
    ctx.fillStyle = '#eef5f8';
    ctx.fill();
    ctx.strokeStyle = '#1e5b7a';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Blue deck stripe + folded net pile
    ctx.fillStyle = '#2c7ea3';
    ctx.fillRect(-16, -6, 22, 12);
    ctx.fillStyle = '#d9a452';
    ctx.beginPath();
    ctx.arc(-10, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (v.tier === 'harpoon_boat') {
    ctx.fillStyle = '#334659';
    ctx.fill();
    ctx.strokeStyle = '#111d29';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Crimson hunter cabin + bow harpoon turret
    ctx.fillStyle = '#b84237';
    ctx.fillRect(-18, -7, 16, 14);
    ctx.fillStyle = '#d8e5ee';
    ctx.fillRect(-12, -5.5, 7, 11);
    ctx.fillStyle = isTelegraph ? '#ff7c5c' : '#9fb4c4';
    ctx.beginPath();
    ctx.arc(17, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Massive industrial Factory Trawler!
    ctx.fillStyle = '#253545';
    ctx.fill();
    ctx.strokeStyle = '#0c1622';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    // Rust-red gunwale deck edge + industrial deck cargo hold
    ctx.fillStyle = '#993d32';
    ctx.fillRect(-38, -14, 58, 28);
    ctx.fillStyle = '#405366';
    ctx.fillRect(-32, -10, 46, 20);
    // White bridge wheelhouse + orange radar beacon
    ctx.fillStyle = '#e8f1f5';
    ctx.fillRect(2, -11, 18, 22);
    ctx.fillStyle = '#102436';
    ctx.fillRect(14, -8.5, 4, 17);
    ctx.fillStyle = isTelegraph ? '#ff5947' : '#ffb94d';
    ctx.beginPath();
    ctx.arc(10, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Frost ring when frozen by Current Freeze oyster
  if (currentsFrozen) {
    ctx.strokeStyle = 'rgba(180, 244, 255, 0.66)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, v.hullRadius + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

function drawLaunchTrajectoryPreview(
  ctx: CanvasRenderingContext2D,
  world: WorldState,
  isTitleDemo: boolean
): void {
  const p = world.player;
  if (p.mode !== 'orbit' || isTitleDemo) return;
  const gyre = getGyreById(world, p.gyreId);
  if (!gyre) return;

  const { vx, vy } = computeLaunchVelocity(gyre, p.orbitAngle, p.orbitRadius, p.orbitDirection);
  const mag = Math.hypot(vx, vy) || 1;
  const dx = vx / mag;
  const dy = vy / mag;

  ctx.save();
  const dots = 7;
  for (let i = 1; i <= dots; i++) {
    const dist = 28 + i * 24;
    const px = p.x + dx * dist;
    const py = p.y + dy * dist;
    const alpha = (1 - i / (dots + 1)) * 0.72;
    ctx.fillStyle = `rgba(247, 238, 206, ${alpha})`;
    ctx.beginPath();
    ctx.arc(px, py, 3.2 - i * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp arrowhead tip
  const tipDist = 28 + (dots + 0.6) * 24;
  const tx = p.x + dx * tipDist;
  const ty = p.y + dy * tipDist;
  ctx.translate(tx, ty);
  ctx.rotate(Math.atan2(dy, dx));
  ctx.strokeStyle = 'rgba(247, 238, 206, 0.6)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -5);
  ctx.lineTo(2, 0);
  ctx.lineTo(-6, 5);
  ctx.stroke();
  ctx.restore();
}

function drawShoreSwimmer(ctx: CanvasRenderingContext2D, s: ShoreSwimmer, time: number): void {
  ctx.save();
  ctx.translate(s.x, s.y);

  const inWater = s.state !== 'safe_on_shore';
  const isFleeing = s.state === 'fleeing';

  if (inWater) {
    // Gentle turquoise ripples (or frantic foaming splash rings when fleeing the shark!)
    const ripplePhase = (time * (isFleeing ? 3.2 : 1.1) + s.id * 0.37) % 1;
    ctx.strokeStyle = isFleeing
      ? `rgba(255, 255, 255, ${(1 - ripplePhase) * 0.85})`
      : `rgba(225, 252, 255, ${(1 - ripplePhase) * 0.55})`;
    ctx.lineWidth = isFleeing ? 1.8 : 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 6 + ripplePhase * (isFleeing ? 14 : 9), 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.rotate(s.heading);

  // Frantic splashing kick foam behind fleeing swimmer
  if (isFleeing) {
    const kick = Math.sin(s.strokePhase);
    ctx.fillStyle = 'rgba(244, 253, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(-9, kick * 2.5, 2.8, 0, Math.PI * 2);
    ctx.arc(-13, -kick * 2.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Optional colorful inflatable swim ring while calmly relaxing in the lagoon
  if (s.hasFloatRing && s.state === 'swimming') {
    ctx.strokeStyle = s.floatColor;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(-1, 0, 6.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(-1, 0, 6.2, -0.5, 0.5);
    ctx.stroke();
  }

  // Soft shadow underneath swimmer (on sand or shallows)
  ctx.fillStyle = 'rgba(5, 24, 38, 0.28)';
  ctx.beginPath();
  ctx.ellipse(1.5, 2, 5.5, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Animated swimming arms (calm freestyle vs rapid frantic scramble)
  const armSwing = inWater ? Math.sin(s.strokePhase) * (isFleeing ? 5.2 : 3.2) : 0;
  ctx.strokeStyle = '#f0bc94';
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  // Left arm
  ctx.moveTo(1, -3.5);
  ctx.lineTo(4 + armSwing, -6.2);
  // Right arm
  ctx.moveTo(1, 3.5);
  ctx.lineTo(4 - armSwing, 6.2);
  ctx.stroke();

  // Torso / swimsuit
  ctx.fillStyle = s.suitColor;
  ctx.beginPath();
  ctx.ellipse(-1.5, 0, 4.5, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head & hair top-down
  ctx.fillStyle = '#f2c29b';
  ctx.beginPath();
  ctx.arc(3.5, 0, 3.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = s.hairColor;
  ctx.beginPath();
  ctx.arc(2.7, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Crisp subtle dark outline for readability
  ctx.strokeStyle = 'rgba(8, 28, 42, 0.55)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.arc(3.5, 0, 3.1, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();

  // Crisp panic "!" indicator above startled fleeing swimmer!
  if (s.alertTimer > 0 && isFleeing) {
    const bob = Math.sin(time * 24) * 1.5;
    ctx.fillStyle = '#fff5d6';
    ctx.strokeStyle = '#9e261b';
    ctx.lineWidth = 2.2;
    ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText('!', 0, -11 + bob);
    ctx.fillText('!', 0, -11 + bob);
  }

  ctx.restore();
}

export interface SharkAvatarRenderOptions {
  skinId: SharkSkinId;
  time: number;
  tailSweep: number;
  hitWhite?: boolean;
  isStealth?: boolean;
  surgeActive?: boolean;
  showSurfaceWake?: boolean;
}

export function drawSharkAvatar(
  ctx: CanvasRenderingContext2D,
  opts: SharkAvatarRenderOptions
): void {
  const skin = getSharkSkin(opts.skinId);
  const pal = skin.palette;
  const hitWhite = Boolean(opts.hitWhite);
  const isStealth = Boolean(opts.isStealth);
  const surgeActive = Boolean(opts.surgeActive);
  const tailSweep = opts.tailSweep;
  const time = opts.time;

  // Iconic shark dorsal-fin V-wake cutting across the ocean surface
  if (opts.showSurfaceWake !== false) {
    ctx.strokeStyle = surgeActive ? pal.surgeTint : pal.wakeTint;
    ctx.lineWidth = surgeActive ? 2.4 : 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-24, -18);
    ctx.moveTo(14, 0);
    ctx.lineTo(-24, 18);
    ctx.stroke();
  }

  // Subtle rare-costume ambient bioluminescence aura (or Surge hydrodynamic aura)
  if (!hitWhite && (surgeActive || pal.accentGlow)) {
    const glowR = surgeActive ? 38 : 31;
    const aura = ctx.createRadialGradient(3, 0, 4, 0, 0, glowR);
    if (surgeActive) {
      aura.addColorStop(0, pal.surgeTint);
      aura.addColorStop(1, 'rgba(116, 226, 240, 0)');
    } else {
      const pulse = 0.72 + Math.sin(time * 4.2) * 0.28;
      aura.addColorStop(0, pal.accentGlow ?? 'rgba(94, 247, 255, 0.35)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.save();
      ctx.globalAlpha *= 0.42 * pulse;
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (surgeActive) {
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Broad swept-back triangular shark pectoral fins
  ctx.fillStyle = hitWhite ? '#ffffff' : pal.pectoralFin;
  ctx.beginPath();
  ctx.moveTo(9, -6.5);
  ctx.lineTo(-5, -24);
  ctx.lineTo(-10, -21);
  ctx.lineTo(-6, -6);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(9, 6.5);
  ctx.lineTo(-5, 24);
  ctx.lineTo(-10, 21);
  ctx.lineTo(-6, 6);
  ctx.closePath();
  ctx.fill();

  // Pectoral fin costume accents
  if (!hitWhite) {
    if (skin.pattern === 'coral_tips') {
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.moveTo(-2, -19.5);
      ctx.lineTo(-5, -24);
      ctx.lineTo(-9.5, -21);
      ctx.lineTo(-6.5, -17);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-2, 19.5);
      ctx.lineTo(-5, 24);
      ctx.lineTo(-9.5, 21);
      ctx.lineTo(-6.5, 17);
      ctx.closePath();
      ctx.fill();
    } else if (skin.pattern === 'neon_circuit') {
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(7, -8.5);
      ctx.lineTo(-5, -22.5);
      ctx.moveTo(7, 8.5);
      ctx.lineTo(-5, 22.5);
      ctx.stroke();
    } else if (skin.pattern === 'ancient_runes' || skin.pattern === 'golden_crown') {
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(6.5, -8.5);
      ctx.lineTo(-5, -22.5);
      ctx.lineTo(-8.5, -20);
      ctx.moveTo(6.5, 8.5);
      ctx.lineTo(-5, 22.5);
      ctx.lineTo(-8.5, 20);
      ctx.stroke();
    } else if (skin.pattern === 'abyssal_bio') {
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(-3.5, -17.5, 1.7, 0, Math.PI * 2);
      ctx.arc(-3.5, 17.5, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Smaller rear pelvic fins
  ctx.fillStyle = hitWhite ? '#ffffff' : pal.pelvicFin;
  ctx.beginPath();
  ctx.moveTo(-11, -4);
  ctx.lineTo(-17, -11);
  ctx.lineTo(-19, -3.5);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-11, 4);
  ctx.lineTo(-17, 11);
  ctx.lineTo(-19, 3.5);
  ctx.closePath();
  ctx.fill();

  // Powerful tapered shark torpedo torso + pointed snout
  const bodyGrad = ctx.createLinearGradient(-28, -9, 28, 9);
  if (hitWhite) {
    bodyGrad.addColorStop(0, '#ffffff');
    bodyGrad.addColorStop(1, '#ffffff');
  } else {
    bodyGrad.addColorStop(0, pal.bodyDark);
    bodyGrad.addColorStop(0.5, pal.bodyMid);
    bodyGrad.addColorStop(1, pal.bodyLight);
  }
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(29, 0);
  ctx.quadraticCurveTo(21, -7.5, 11, -9.5);
  ctx.quadraticCurveTo(-2, -10.5, -18, -4.5);
  ctx.lineTo(-29, tailSweep * 0.6);
  ctx.lineTo(-18, 4.5);
  ctx.quadraticCurveTo(-2, 10.5, 11, 9.5);
  ctx.quadraticCurveTo(21, 7.5, 29, 0);
  ctx.closePath();
  ctx.fill();

  // Large vertical sweeping crescent shark tail fin
  ctx.fillStyle = hitWhite ? '#ffffff' : pal.tailFin;
  ctx.beginPath();
  ctx.moveTo(-25, tailSweep * 0.5);
  ctx.quadraticCurveTo(-33, tailSweep - 14, -40, tailSweep - 13);
  ctx.quadraticCurveTo(-34, tailSweep, -39, tailSweep + 11);
  ctx.quadraticCurveTo(-32, tailSweep + 12, -25, tailSweep * 0.5);
  ctx.closePath();
  ctx.fill();

  // Tail fin neon/gold highlight edge for rare skins
  if (!hitWhite && (skin.pattern === 'neon_circuit' || skin.pattern === 'golden_crown')) {
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-27, tailSweep * 0.5);
    ctx.quadraticCurveTo(-33, tailSweep - 13, -39, tailSweep - 12);
    ctx.moveTo(-27, tailSweep * 0.5);
    ctx.quadraticCurveTo(-32, tailSweep + 11, -38, tailSweep + 10);
    ctx.stroke();
  }

  // Skin-specific dorsal markings, gill slits, eyes, and dorsal fin
  if (!hitWhite) {
    // Subtle countershading along flanks
    ctx.fillStyle = pal.bellyHighlight;
    ctx.beginPath();
    ctx.ellipse(9, -3.5, 10, 2.2, -0.08, 0, Math.PI * 2);
    ctx.fill();

    // Pattern overlays
    if (skin.pattern === 'tiger_stripes') {
      ctx.strokeStyle = 'rgba(20, 34, 18, 0.72)';
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      const stripeXs = [13, 6, -1, -8, -14];
      for (let i = 0; i < stripeXs.length; i++) {
        const sx = stripeXs[i];
        const halfH = i === 0 ? 5.6 : i === 4 ? 3.5 : 7.2 - i * 0.6;
        ctx.beginPath();
        ctx.moveTo(sx + 1.5, -halfH);
        ctx.quadraticCurveTo(sx - 2.2, 0, sx + 1.5, halfH);
        ctx.stroke();
      }
    } else if (skin.pattern === 'arctic_frost') {
      ctx.strokeStyle = 'rgba(242, 252, 255, 0.65)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(14, -4.5);
      ctx.moveTo(22, 0);
      ctx.lineTo(14, 4.5);
      ctx.moveTo(11, 0);
      ctx.lineTo(-14, 0);
      ctx.stroke();
    } else if (skin.pattern === 'neon_circuit') {
      const pulse = 0.78 + Math.sin(time * 6.5) * 0.22;
      ctx.save();
      ctx.globalAlpha *= pulse;
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      // Glowing bioluminescent lateral lines along both flanks
      ctx.beginPath();
      ctx.moveTo(23, -2.5);
      ctx.quadraticCurveTo(6, -6.5, -18, -2.2);
      ctx.moveTo(23, 2.5);
      ctx.quadraticCurveTo(6, 6.5, -18, 2.2);
      ctx.stroke();
      // Bioluminescent spine nodes
      ctx.fillStyle = '#c8feff';
      ctx.beginPath();
      ctx.arc(15, 0, 1.4, 0, Math.PI * 2);
      ctx.arc(-13, 0, 1.3, 0, Math.PI * 2);
      ctx.arc(-20, tailSweep * 0.25, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (skin.pattern === 'ancient_runes') {
      // Hand-carved Atlantean golden chevron & spiral rune glyphs down the stone carapace
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.35;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // Forehead diamond relic glyph
      ctx.beginPath();
      ctx.moveTo(22.5, 0);
      ctx.lineTo(17.5, -3.2);
      ctx.lineTo(12.5, 0);
      ctx.lineTo(17.5, 3.2);
      ctx.closePath();
      ctx.stroke();
      // Spine chevron runes behind dorsal fin
      ctx.beginPath();
      ctx.moveTo(-10, -3.8);
      ctx.lineTo(-14.5, 0);
      ctx.lineTo(-10, 3.8);
      ctx.moveTo(-16, -2.8);
      ctx.lineTo(-19.8, 0);
      ctx.lineTo(-16, 2.8);
      ctx.stroke();
      // Subtle weathered temple stone hairline veins
      ctx.strokeStyle = 'rgba(13, 24, 26, 0.55)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(5, -7.8);
      ctx.lineTo(2, -4.5);
      ctx.lineTo(-2, -6.4);
      ctx.moveTo(3, 7.6);
      ctx.lineTo(-1, 4.4);
      ctx.stroke();
    } else if (skin.pattern === 'abyssal_bio') {
      const pulse = 0.72 + Math.sin(time * 5.2) * 0.28;
      ctx.save();
      ctx.globalAlpha *= pulse;
      ctx.fillStyle = pal.accent;
      const dotCoords = [
        [15, -4.2],
        [15, 4.2],
        [6, -6.2],
        [6, 6.2],
        [-3, -5.8],
        [-3, 5.8],
        [-12, -3.8],
        [-12, 3.8],
      ];
      for (let i = 0; i < dotCoords.length; i++) {
        ctx.beginPath();
        ctx.arc(dotCoords[i][0], dotCoords[i][1], 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (skin.pattern === 'volcanic_magma') {
      // Glowing molten basalt fissure veins pulsing across obsidian hide
      const pulse = 0.76 + Math.sin(time * 5.8) * 0.24;
      ctx.save();
      ctx.globalAlpha *= pulse;
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.65;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(14, -4.5);
      ctx.lineTo(6, -1.5);
      ctx.lineTo(-4, -5.8);
      ctx.lineTo(-15, -2);
      ctx.moveTo(14, 4.5);
      ctx.lineTo(5, 1.8);
      ctx.lineTo(-5, 5.5);
      ctx.lineTo(-16, 2);
      ctx.stroke();

      ctx.fillStyle = '#ffe082';
      ctx.beginPath();
      ctx.arc(14, 0, 1.55, 0, Math.PI * 2);
      ctx.arc(-11, 0, 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (skin.pattern === 'biolum_constellation') {
      // Shimmering deep-sea constellation lines & luminous pearl nodes
      const pulse = 0.78 + Math.sin(time * 4.8) * 0.22;
      ctx.save();
      ctx.globalAlpha *= pulse;
      ctx.strokeStyle = 'rgba(154, 242, 255, 0.78)';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(12, -5);
      ctx.lineTo(2, -6.5);
      ctx.lineTo(-9, -4.2);
      ctx.lineTo(-18, 0);
      ctx.lineTo(-9, 4.2);
      ctx.lineTo(2, 6.5);
      ctx.lineTo(12, 5);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = '#e8ffff';
      const nodes = [
        [20, 0],
        [12, -5],
        [12, 5],
        [2, -6.5],
        [2, 6.5],
        [-9, -4.2],
        [-9, 4.2],
        [-18, 0],
      ];
      for (let i = 0; i < nodes.length; i++) {
        ctx.beginPath();
        ctx.arc(nodes[i][0], nodes[i][1], i % 2 === 0 ? 1.5 : 1.15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (skin.pattern === 'golden_crown') {
      // Hammered sea-gold royal crest plates along nose and spine
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.moveTo(25.5, 0);
      ctx.lineTo(16.5, -3.8);
      ctx.lineTo(12, 0);
      ctx.lineTo(16.5, 3.8);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 246, 206, 0.85)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(14, -6.4);
      ctx.quadraticCurveTo(0, -8, -16, -3.2);
      ctx.moveTo(14, 6.4);
      ctx.quadraticCurveTo(0, 8, -16, 3.2);
      ctx.stroke();
    }

    // 3 curved gill slits on each side
    ctx.strokeStyle = pal.gillColor;
    ctx.lineWidth = skin.pattern === 'neon_circuit' ? 1.35 : 1.1;
    for (let g = 0; g < 3; g++) {
      const gx = 10 - g * 2.4;
      ctx.beginPath();
      ctx.moveTo(gx, -7.8);
      ctx.lineTo(gx - 1.2, -5.6);
      ctx.moveTo(gx, 7.8);
      ctx.lineTo(gx - 1.2, 5.6);
      ctx.stroke();
    }

    // Shark eyes near snout
    ctx.fillStyle = pal.eyeColor;
    ctx.beginPath();
    ctx.arc(20, -4.2, skin.category === 'rare' ? 1.6 : 1.35, 0, Math.PI * 2);
    ctx.arc(20, 4.2, skin.category === 'rare' ? 1.6 : 1.35, 0, Math.PI * 2);
    ctx.fill();

    // Prominent tall swept shark dorsal fin breaking the surface
    ctx.fillStyle = pal.dorsalFin;
    ctx.strokeStyle = pal.dorsalTrim;
    ctx.lineWidth = skin.category === 'rare' ? 1.35 : 1;
    ctx.beginPath();
    ctx.moveTo(7, 0);
    ctx.quadraticCurveTo(-2, -3.8, -11, 0);
    ctx.quadraticCurveTo(-2, 3.8, 7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Crisp silhouette outline (opalescent violet-silver outline while invisible!)
  ctx.strokeStyle = isStealth ? 'rgba(226, 212, 255, 0.95)' : pal.outline;
  ctx.lineWidth = isStealth ? 2.1 : 1.3;
  ctx.beginPath();
  ctx.moveTo(29, 0);
  ctx.quadraticCurveTo(21, -7.5, 11, -9.5);
  ctx.quadraticCurveTo(-2, -10.5, -18, -4.5);
  ctx.lineTo(-29, tailSweep * 0.6);
  ctx.lineTo(-18, 4.5);
  ctx.quadraticCurveTo(-2, 10.5, 11, 9.5);
  ctx.quadraticCurveTo(21, 7.5, 29, 0);
  ctx.closePath();
  ctx.stroke();
}

function drawPlayerShark(
  ctx: CanvasRenderingContext2D,
  p: PlayerDolphin,
  time: number,
  skinId: SharkSkinId,
  combo = 1
): void {
  const skin = getSharkSkin(skinId);
  const biolum = getComboBiolumProfile(combo);

  // 1. Crisp seafoam wake ribbon behind the shark + escalating bioluminescent combo plume!
  if (p.wakePoints.length > 2) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const pts = p.wakePoints;
    const len = pts.length;
    const bands = 3;

    // 1a. Outer bioluminescent dinoflagellate glow halo when combo >= 2
    if (biolum.tier >= 1) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let b = 0; b < bands; b++) {
        const start = Math.floor((b / bands) * (len - 1));
        const end = Math.min(len - 1, Math.floor(((b + 1) / bands) * (len - 1)) + 1);
        if (end <= start) continue;
        const t = (b + 1) / bands;
        ctx.globalAlpha = (0.18 + t * 0.45) * biolum.intensity;
        ctx.strokeStyle = b === bands - 1 && biolum.tier === 3 ? biolum.secondaryColor : biolum.primaryColor;
        ctx.lineWidth = (15 + biolum.intensity * 13) * (0.4 + t * 0.65);
        ctx.beginPath();
        ctx.moveTo(pts[start].x, pts[start].y);
        for (let i = start + 1; i <= end; i++) {
          ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // 1b. Main sculpted wake ribbon
    for (let b = 0; b < bands; b++) {
      const start = Math.floor((b / bands) * (len - 1));
      const end = Math.min(len - 1, Math.floor(((b + 1) / bands) * (len - 1)) + 1);
      if (end <= start) continue;
      const t = (b + 1) / bands;
      ctx.globalAlpha = 0.25 + t * 0.75;
      ctx.strokeStyle =
        p.thermalBoostTimer > 0
          ? b === bands - 1
            ? 'rgba(255, 214, 114, 0.85)'
            : 'rgba(255, 134, 62, 0.66)'
          : biolum.tier >= 2
            ? b === bands - 1
              ? biolum.secondaryColor
              : biolum.primaryColor
            : p.surgeActiveTimer > 0
              ? skin.palette.surgeTint
              : skin.palette.wakeTint;
      ctx.lineWidth =
        (p.thermalBoostTimer > 0 ? 15 : p.surgeActiveTimer > 0 ? 12 : biolum.tier >= 2 ? 10.5 : 7.5) *
        (0.35 + t * 0.65);
      ctx.beginPath();
      ctx.moveTo(pts[start].x, pts[start].y);
      for (let i = start + 1; i <= end; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
    }

    // 1c. Shimmering white-cyan bioluminescent center filament at combo >= 2
    if (biolum.tier >= 1) {
      ctx.globalAlpha = 0.45 + biolum.intensity * 0.4;
      ctx.strokeStyle = biolum.tier === 3 ? '#fff7d4' : '#e6ffff';
      ctx.lineWidth = 2 + biolum.intensity * 1.4;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < len; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Luminous radial aura beneath the shark body during high orbital combo streaks
  if (biolum.tier >= 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const auraR = 38 + biolum.intensity * 20 + Math.sin(time * 7.5) * 4;
    const aura = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, auraR);
    aura.addColorStop(0, biolum.glowRgba);
    aura.addColorStop(0.55, biolum.tier === 3 ? 'rgba(255, 224, 128, 0.16)' : 'rgba(68, 245, 255, 0.14)');
    aura.addColorStop(1, 'rgba(68, 245, 255, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(p.x, p.y, auraR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Blink gently during invulnerability frames or turn translucent ghostly cloak during Stealth Oyster!
  const isStealth = p.stealthTimer > 0;
  ctx.save();
  if (isStealth) {
    const shimmer = 0.34 + Math.sin(time * 9) * 0.06;
    ctx.globalAlpha = shimmer;
  } else if (p.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0 && p.hitFlashTimer <= 0) {
    ctx.globalAlpha = 0.52;
  }

  const leapScale = 1 + p.leapHeight * 0.25;
  const shadowOffset = 8 + p.leapHeight * 18;
  const tailSweep = Math.sin(p.swimCycle) * 7.5;

  // 2. Underwater seabed drop shadow (separates when breaching out of water!)
  ctx.save();
  ctx.translate(p.x + shadowOffset * 0.65, p.y + shadowOffset);
  ctx.rotate(p.heading);
  ctx.scale(p.squashX * 0.96, p.squashY * 0.96);
  ctx.fillStyle = `rgba(3, 18, 30, ${0.38 - p.leapHeight * 0.14})`;
  ctx.beginPath();
  ctx.ellipse(-2, 0, 27, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3. Customized Pelagic Ocean Shark body
  ctx.translate(p.x, p.y - p.leapHeight * 6);
  ctx.rotate(p.heading);
  ctx.scale(p.squashX * leapScale, p.squashY * leapScale);

  drawSharkAvatar(ctx, {
    skinId,
    time,
    tailSweep,
    hitWhite: p.hitFlashTimer > 0,
    isStealth,
    surgeActive: p.surgeActiveTimer > 0,
    showSurfaceWake: true,
  });

  // Crafted Glacial Shield protective crystalline ring around the shark!
  if (p.shieldCharges > 0) {
    ctx.save();
    ctx.rotate(-p.heading + time * 1.1);
    ctx.strokeStyle = 'rgba(174, 244, 255, 0.82)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(232, 252, 255, 0.32)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawEdgeCompassPointers(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  world: WorldState,
  cam: RenderCamera,
  isTitleDemo: boolean
): void {
  if (isTitleDemo) return;

  const p = world.player;
  // Find up to 2 nearest unvisited gyres ahead that are currently off-screen
  const offscreenTargets: Array<{ gyre: OceanGyre; dist: number; sx: number; sy: number }> = [];
  const margin = 46;

  for (let i = 0; i < world.gyres.length; i++) {
    const g = world.gyres[i];
    if (g.visited || g.y > p.y + 240) continue;
    const sx = (g.x - cam.x) * cam.zoom + width * 0.5;
    const sy = (g.y - cam.y) * cam.zoom + height * 0.5;
    if (sx < 18 || sx > width - 18 || sy < 18 || sy > height - 18) {
      offscreenTargets.push({ gyre: g, dist: Math.hypot(g.x - p.x, g.y - p.y), sx, sy });
    }
  }

  offscreenTargets.sort((a, b) => a.dist - b.dist);
  const shown = offscreenTargets.slice(0, 2);

  const topMargin = 108;
  const bottomMargin = 54;
  const sideMargin = 34;

  for (let i = 0; i < shown.length; i++) {
    const target = shown[i];
    const angle = Math.atan2(target.sy - height * 0.5, target.sx - width * 0.5);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    // Intersect ray with HUD-safe inset viewport rectangle
    const minX = sideMargin;
    const maxX = width - sideMargin;
    const minY = topMargin;
    const maxY = height - bottomMargin;
    const cx = width * 0.5;
    const cy = height * 0.5;

    const tx =
      cos > 0.001
        ? (maxX - cx) / cos
        : cos < -0.001
          ? (minX - cx) / cos
          : Infinity;
    const ty =
      sin > 0.001
        ? (maxY - cy) / sin
        : sin < -0.001
          ? (minY - cy) / sin
          : Infinity;
    const t = Math.min(tx, ty);
    const px = Math.max(minX, Math.min(maxX, cx + cos * t));
    const py = Math.max(minY, Math.min(maxY, cy + sin * t));

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);

    const accent =
      target.gyre.kind === 'whirlpool'
        ? '#7ce0f5'
        : target.gyre.kind === 'volcanic'
          ? '#ff9d52'
          : target.gyre.kind === 'glacial'
            ? '#bdf4ff'
            : target.gyre.kind === 'lighthouse'
              ? '#f5c26b'
              : '#f4e4b5';
    ctx.fillStyle = 'rgba(6, 30, 48, 0.82)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // Also show pulsing coral-red danger compass chevron toward any nearby off-screen deep-water mini-boss!
  for (let i = 0; i < world.hazards.length; i++) {
    const h = world.hazards[i];
    if (!h.alive || (h.kind !== 'giant_squid' && h.kind !== 'mako_boss')) continue;
    const dist = Math.hypot(h.x - p.x, h.y - p.y);
    if (dist > 780) continue;
    const sx = (h.x - cam.x) * cam.zoom + width * 0.5;
    const sy = (h.y - cam.y) * cam.zoom + height * 0.5;
    if (sx >= 24 && sx <= width - 24 && sy >= 24 && sy <= height - 24) continue;

    const angle = Math.atan2(sy - height * 0.5, sx - width * 0.5);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const minX = sideMargin;
    const maxX = width - sideMargin - 28;
    const minY = topMargin;
    const maxY = height - bottomMargin;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const tx = cos > 0.001 ? (maxX - cx) / cos : cos < -0.001 ? (minX - cx) / cos : Infinity;
    const ty = sin > 0.001 ? (maxY - cy) / sin : sin < -0.001 ? (minY - cy) / sin : Infinity;
    const t = Math.min(tx, ty);
    const px = Math.max(minX, Math.min(maxX, cx + cos * t));
    const py = Math.max(minY, Math.min(maxY, cy + sin * t));

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);
    ctx.fillStyle = 'rgba(130, 22, 34, 0.9)';
    ctx.strokeStyle = '#ff927c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(-9, -9);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-9, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawWeatherOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  world: WorldState
): void {
  const weather = world.activeWeather;
  if (weather === 'clear') return;
  const t = world.time;

  ctx.save();
  if (weather === 'storm') {
    // Subtle dark squall atmospheric tint along perimeter
    const stormVig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.3,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.75
    );
    stormVig.addColorStop(0, 'rgba(6, 20, 34, 0)');
    stormVig.addColorStop(1, 'rgba(5, 18, 32, 0.24)');
    ctx.fillStyle = stormVig;
    ctx.fillRect(0, 0, width, height);

    // Diagonal wind-driven storm rain streaks (batched single stroke)
    ctx.strokeStyle = 'rgba(196, 232, 248, 0.34)';
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const count = 48;
    for (let i = 0; i < count; i++) {
      const seed = i * 73.13;
      const rx = ((seed * 31.7 + t * 240) % (width + 120)) - 60;
      const ry = ((seed * 19.3 + t * 620) % (height + 80)) - 40;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 14, ry + 30);
    }
    ctx.stroke();
  } else if (weather === 'blizzard') {
    // Crisp polar frost rim vignette
    const frostVig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.32,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.75
    );
    frostVig.addColorStop(0, 'rgba(186, 242, 255, 0)');
    frostVig.addColorStop(1, 'rgba(170, 236, 255, 0.19)');
    ctx.fillStyle = frostVig;
    ctx.fillRect(0, 0, width, height);

    // Swirling arctic snow flakes
    ctx.fillStyle = 'rgba(240, 252, 255, 0.72)';
    const flakes = 44;
    for (let i = 0; i < flakes; i++) {
      const seed = i * 47.9;
      const sx = ((seed * 29.3 + t * (95 + (i % 4) * 28) + Math.sin(t * 2.4 + i) * 18) % (width + 40)) - 20;
      const sy = ((seed * 41.1 + t * (72 + (i % 3) * 24)) % (height + 40)) - 20;
      const r = 1.5 + (i % 3) * 0.9;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weather === 'ashfall') {
    // Warm volcanic glow rim
    const ashVig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.35,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.75
    );
    ashVig.addColorStop(0, 'rgba(255, 110, 42, 0)');
    ashVig.addColorStop(1, 'rgba(176, 56, 24, 0.16)');
    ctx.fillStyle = ashVig;
    ctx.fillRect(0, 0, width, height);

    // Drifting volcanic embers & pale ash flakes
    const motes = 34;
    for (let i = 0; i < motes; i++) {
      const seed = i * 61.7;
      const ex = ((seed * 23.1 + t * (48 + (i % 3) * 16) + Math.sin(t * 1.9 + i) * 22) % (width + 40)) - 20;
      const ey = height - (((seed * 37.3 + t * (55 + (i % 4) * 18)) % (height + 40)) - 20);
      const isEmber = i % 3 !== 0;
      ctx.fillStyle = isEmber ? 'rgba(255, 178, 86, 0.74)' : 'rgba(218, 206, 198, 0.45)';
      ctx.beginPath();
      ctx.arc(ex, ey, isEmber ? 1.9 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function renderOceanWorld(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  world: WorldState,
  cam: RenderCamera,
  fx: OceanParticleSystem,
  isTitleDemo: boolean,
  skinId: SharkSkinId = 'pelagic_white'
): void {
  drawOceanBackdrop(ctx, width, height, world, cam);
  drawAmbientOceanParticles(ctx, width, height, world, cam, false);

  ctx.save();
  ctx.translate(width * 0.5 + cam.shakeX, height * 0.5 + cam.shakeY);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  const viewHalfW = width / (2 * cam.zoom) + 260;
  const viewHalfH = height / (2 * cam.zoom) + 260;

  // 1. Gyres & Earth Ocean Formations
  const currentsFrozen = world.currentFreezeTimer > 0;
  for (let i = 0; i < world.gyres.length; i++) {
    const g = world.gyres[i];
    if (
      Math.abs(g.x - cam.x) > viewHalfW + g.captureRadius ||
      Math.abs(g.y - cam.y) > viewHalfH + g.captureRadius
    ) {
      continue;
    }
    const isHere = world.player.gyreId === g.id;
    drawGyre(
      ctx,
      g,
      world.time,
      isHere,
      currentsFrozen,
      isHere && !isTitleDemo ? world.combo : 1,
      world.player.orbitAngle,
      world.player.orbitRadius
    );
  }

  // 1b. Deep-Sea Hydrothermal Vents & Volcanic Thermal Plumes
  for (let i = 0; i < world.vents.length; i++) {
    const v = world.vents[i];
    if (
      Math.abs(v.x - cam.x) > viewHalfW + v.plumeWidth ||
      v.y - v.plumeHeight > cam.y + viewHalfH + 40 ||
      v.y < cam.y - viewHalfH - 60
    ) {
      continue;
    }
    drawThermalVent(ctx, v, world.time);
  }

  // 1c. Shore Swimmers along Coral Atoll beaches & turquoise coves
  for (let i = 0; i < world.swimmers.length; i++) {
    const s = world.swimmers[i];
    if (Math.abs(s.x - cam.x) > viewHalfW + 40 || Math.abs(s.y - cam.y) > viewHalfH + 40) continue;
    drawShoreSwimmer(ctx, s, world.time);
  }

  // 2. Collectibles (Pearls, Silver Fish, Golden Nautilus, Special Power-Up Oysters)
  for (let i = 0; i < world.collectibles.length; i++) {
    const c = world.collectibles[i];
    if (c.collected) continue;
    if (Math.abs(c.x - cam.x) > viewHalfW || Math.abs(c.y - cam.y) > viewHalfH) continue;
    drawCollectible(ctx, c, world.time);
  }

  // 3. Hazards & Deep-Water Mini-Bosses (Jellyfish, Swordfish, Rogue Swells, Giant Squid, Mako Boss)
  for (let i = 0; i < world.hazards.length; i++) {
    const h = world.hazards[i];
    if (Math.abs(h.x - cam.x) > viewHalfW + 160 || Math.abs(h.y - cam.y) > viewHalfH + 160) {
      continue;
    }
    drawHazard(ctx, h, world.time, currentsFrozen);
  }

  // 3b. Escalating Fishing Vessels (Angler Boat, Net Skiff, Harpoon Hunter, Factory Trawler)
  for (let i = 0; i < world.vessels.length; i++) {
    const v = world.vessels[i];
    if (Math.abs(v.x - cam.x) > viewHalfW + 320 || Math.abs(v.y - cam.y) > viewHalfH + 320) {
      continue;
    }
    drawFishingVessel(ctx, v, world.time, currentsFrozen);
  }

  // 4. Launch aim arc & Player Shark
  drawLaunchTrajectoryPreview(ctx, world, isTitleDemo);
  drawPlayerShark(ctx, world.player, world.time, skinId, isTitleDemo ? 1 : world.combo);

  // 5. Pooled particles (foam, splash arcs, water ripples, rising bubbles, bioluminescent trails)
  for (let i = 0; i < fx.particles.length; i++) {
    const pt = fx.particles[i];
    if (!pt.active) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.alpha);
    if (pt.kind === 'ring') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.kind === 'ripple') {
      const lifeRatio = pt.life / Math.max(0.01, pt.maxLife);
      // Outer expanding water crest
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = Math.max(0.8, 2.6 * (1 - lifeRatio * 0.65));
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.stroke();
      // Subtle inner concentric echo ripple
      if (pt.size > 14) {
        ctx.globalAlpha = Math.max(0, pt.alpha * 0.45);
        ctx.lineWidth = Math.max(0.6, 1.3 * (1 - lifeRatio * 0.5));
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * 0.68, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (pt.kind === 'biolum') {
      ctx.globalCompositeOperation = 'lighter';
      const glowR = pt.size * 2.9;
      const g = ctx.createRadialGradient(pt.x, pt.y, 0.4, pt.x, pt.y, glowR);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.32, pt.color);
      g.addColorStop(1, 'rgba(72, 240, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, glowR, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'bubble') {
      ctx.fillStyle = 'rgba(186, 244, 255, 0.18)';
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(pt.x - pt.size * 0.32, pt.y - pt.size * 0.32, Math.max(0.7, pt.size * 0.25), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 6. Floating score & combo callouts
  for (let i = 0; i < fx.callouts.length; i++) {
    const c = fx.callouts[i];
    if (!c.active) continue;
    const t = c.life / c.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t * t);
    ctx.font = `700 ${Math.round(15 * c.scale)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(4, 22, 36, 0.85)';
    ctx.strokeText(c.text, c.x, c.y);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, c.x, c.y);
    ctx.restore();
  }

  ctx.restore();

  // Subtle foreground parallax pass for nearest rising bubbles & bioluminescent spores
  drawAmbientOceanParticles(ctx, width, height, world, cam, true);

  // 6b. Dynamic Island Weather Overlay (Storm rain, Glacial blizzard snow, Volcanic ashfall embers)
  if (!isTitleDemo && world.activeWeather !== 'clear') {
    drawWeatherOverlay(ctx, width, height, world);
  }

  // 7a. Subtle frosty-cyan rim sheen when Current Freeze oyster power-up is active
  if (!isTitleDemo && currentsFrozen && !world.gameover) {
    const frostVig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.36,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    frostVig.addColorStop(0, 'rgba(130, 236, 255, 0)');
    frostVig.addColorStop(1, 'rgba(130, 236, 255, 0.16)');
    ctx.fillStyle = frostVig;
    ctx.fillRect(0, 0, width, height);
  }

  // 7b. Low-vitality subtle peripheral crimson-water vignette (gaze cue, never obscures center)
  if (!isTitleDemo && world.player.vitality === 1 && !world.gameover) {
    const pulse = 0.14 + Math.sin(world.time * 5.2) * 0.05;
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.34,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    vig.addColorStop(0, 'rgba(180, 42, 42, 0)');
    vig.addColorStop(1, `rgba(180, 42, 42, ${pulse})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }

  // 8. Diegetic nautical compass pointers toward off-screen uncharted islands & nearby mini-bosses
  drawEdgeCompassPointers(ctx, width, height, world, cam, isTitleDemo);
}

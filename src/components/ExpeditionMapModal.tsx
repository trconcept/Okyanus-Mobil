import { useEffect, useRef, useState } from 'react';
import {
  computeMapTransform,
  formatMaritimeCoords,
  hashGridCell,
  isSoftwareRenderer,
  worldToMapScreen,
  wrapCloudX,
} from '../game/mapProjection';
import type { ExpeditionMapData, MapGyreNode, MapMarkerNode } from '../game/types';
import { GameFrame, type CaptainNavMeta } from './GameFrame';

interface ExpeditionMapModalProps {
  data: ExpeditionMapData;
  nav?: CaptainNavMeta;
  onClose: () => void;
}

function createSoftCloudSprite(): HTMLCanvasElement {
  const size = 168;
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const sctx = sprite.getContext('2d');
  if (!sctx) return sprite;

  const drawLobe = (cx: number, cy: number, r: number, inner: string, mid: string, outer: string) => {
    const g = sctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
    g.addColorStop(0, inner);
    g.addColorStop(0.56, mid);
    g.addColorStop(1, outer);
    sctx.fillStyle = g;
    sctx.beginPath();
    sctx.arc(cx, cy, r, 0, Math.PI * 2);
    sctx.fill();
  };

  // Soft sea-mist underside shadow
  drawLobe(90, 98, 60, 'rgba(116, 154, 180, 0.56)', 'rgba(130, 168, 194, 0.28)', 'rgba(130, 168, 194, 0)');
  // Multi-lobed organic cumulus bank
  drawLobe(58, 84, 46, 'rgba(224, 240, 249, 0.88)', 'rgba(208, 228, 241, 0.44)', 'rgba(208, 228, 241, 0)');
  drawLobe(110, 86, 44, 'rgba(224, 240, 249, 0.85)', 'rgba(208, 228, 241, 0.42)', 'rgba(208, 228, 241, 0)');
  drawLobe(84, 72, 52, 'rgba(244, 250, 254, 0.94)', 'rgba(226, 240, 248, 0.5)', 'rgba(226, 240, 248, 0)');
  // Sunlit warm ivory cloud crest
  drawLobe(70, 58, 36, 'rgba(255, 253, 246, 0.85)', 'rgba(248, 251, 254, 0.36)', 'rgba(248, 251, 254, 0)');

  return sprite;
}

function drawMapGyreIcon(
  ctx: CanvasRenderingContext2D,
  g: MapGyreNode,
  sx: number,
  sy: number,
  pulse: number
): void {
  ctx.save();
  ctx.translate(sx, sy);

  if (g.kind === 'atoll') {
    ctx.fillStyle = g.visited ? 'rgba(84, 214, 206, 0.38)' : 'rgba(84, 214, 206, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e7d3a3';
    ctx.strokeStyle = '#062236';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#47b8bc';
    ctx.beginPath();
    ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#388e56';
    ctx.beginPath();
    ctx.arc(-4.2, -3.2, 2.3, 0, Math.PI * 2);
    ctx.arc(4, 2.8, 2.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (g.kind === 'lighthouse') {
    ctx.fillStyle = 'rgba(245, 198, 108, 0.3)';
    ctx.beginPath();
    ctx.arc(0, 0, 14 + pulse * 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#475966';
    ctx.strokeStyle = '#062236';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 7.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#d94d3d';
    ctx.beginPath();
    ctx.arc(0, 0, 4.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff5cc';
    ctx.beginPath();
    ctx.arc(0, 0, 1.9, 0, Math.PI * 2);
    ctx.fill();
  } else if (g.kind === 'whirlpool') {
    ctx.strokeStyle = '#7ce0f5';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, Math.PI * 0.5, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#031322';
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (g.kind === 'volcanic') {
    ctx.fillStyle = 'rgba(255, 118, 48, 0.32)';
    ctx.beginPath();
    ctx.arc(0, 0, 14.5 + pulse * 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3c2527';
    ctx.strokeStyle = '#ff8e3c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 8.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffbc4d';
    ctx.beginPath();
    ctx.arc(0, 0, 3.7, 0, Math.PI * 2);
    ctx.fill();
  } else if (g.kind === 'glacial') {
    ctx.fillStyle = 'rgba(176, 244, 255, 0.32)';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#d8f8ff';
    ctx.strokeStyle = '#4cb3d4';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 8.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-1.8, -1.8, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(95, 212, 222, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f0b636';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (g.visited) {
    ctx.strokeStyle = 'rgba(247, 223, 153, 0.84)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 12.8, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawMapMarker(
  ctx: CanvasRenderingContext2D,
  m: MapMarkerNode,
  sx: number,
  sy: number,
  pulse: number
): void {
  ctx.save();
  ctx.translate(sx, sy);
  if (m.kind === 'vent') {
    ctx.fillStyle = `rgba(255, 166, 72, ${0.28 + pulse * 0.2})`;
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffbc5e';
    ctx.beginPath();
    ctx.moveTo(0, -5.5);
    ctx.lineTo(4.2, 4);
    ctx.lineTo(-4.2, 4);
    ctx.closePath();
    ctx.fill();
  } else if (m.kind === 'boss') {
    ctx.strokeStyle = `rgba(255, 112, 102, ${0.55 + pulse * 0.4})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 9.5 + pulse * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ff6b63';
    ctx.beginPath();
    ctx.moveTo(0, -5.5);
    ctx.lineTo(5.5, 0);
    ctx.lineTo(0, 5.5);
    ctx.lineTo(-5.5, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    // Fishing vessel hull icon
    ctx.fillStyle = '#f2c178';
    ctx.strokeStyle = '#061a2b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-4, -3.8);
    ctx.lineTo(-5.5, 0);
    ctx.lineTo(-4, 3.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawSharkMapMarker(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  heading: number,
  pulse: number,
  time: number
): void {
  ctx.save();
  ctx.translate(px, py);

  // Expanding dual brass sonar rings
  const ring1 = (time * 0.85) % 1;
  const ring2 = (time * 0.85 + 0.5) % 1;
  for (const r of [ring1, ring2]) {
    ctx.strokeStyle = `rgba(247, 223, 153, ${(1 - r) * 0.85})`;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(0, 0, 10 + r * 20, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Luminous aqua halo
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
  glow.addColorStop(0, 'rgba(128, 248, 255, 0.52)');
  glow.addColorStop(1, 'rgba(128, 248, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();

  // Sculpted swimming shark silhouette oriented along true playerHeading
  ctx.rotate(heading);
  const tailWag = Math.sin(time * 8.5) * 2.1;

  ctx.fillStyle = '#f7df99';
  ctx.strokeStyle = '#041a2b';
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  // Nose -> upper dorsal flank -> tail -> lower flank -> nose
  ctx.moveTo(14.5, 0);
  ctx.quadraticCurveTo(7.5, -5.2, -1, -4.4);
  // Left pectoral fin
  ctx.lineTo(-3.5, -9.8);
  ctx.lineTo(-6.2, -3.5);
  // Tail peduncle & swept caudal fin
  ctx.lineTo(-10.5, -1.6 + tailWag * 0.35);
  ctx.lineTo(-15.5, -6.2 + tailWag);
  ctx.lineTo(-13.2, tailWag * 0.45);
  ctx.lineTo(-15.5, 6.2 + tailWag);
  ctx.lineTo(-10.5, 1.6 + tailWag * 0.35);
  // Right pectoral fin
  ctx.lineTo(-6.2, 3.5);
  ctx.lineTo(-3.5, 9.8);
  ctx.lineTo(-1, 4.4);
  ctx.quadraticCurveTo(7.5, 5.2, 14.5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crisp nose glint
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(8.5, -1.1, 1.3 + pulse * 0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function ExpeditionMapModal({ data, nav, onClose }: ExpeditionMapModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const panRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const zoomRef = useRef({ current: 1.0, target: 1.0 });
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });
  const [zoomPercent, setZoomPercent] = useState(100);
  const [isPannedAway, setIsPannedAway] = useState(false);

  const coords = formatMaritimeCoords(data.playerX, data.playerY);
  const northBadgeLabel = `${coords.northMeters}m K`;
  const coordsSummary = `Kuzey ${coords.northMeters}m · ${coords.lateralLabel}`;

  const handleZoomDelta = (delta: number) => {
    const next = Math.max(0.58, Math.min(1.65, Number((zoomRef.current.target + delta).toFixed(2))));
    zoomRef.current.target = next;
    setZoomPercent(Math.round(next * 100));
  };

  const handleRecenter = () => {
    panRef.current.targetX = 0;
    panRef.current.targetY = 0;
    zoomRef.current.target = 1.0;
    setZoomPercent(100);
    setIsPannedAway(false);
  };

  useEffect(() => {
    // Reset camera smoothly onto live player whenever map opens
    panRef.current = { x: 0, y: 0, targetX: 0, targetY: 0 };
    zoomRef.current = { current: 1.0, target: 1.0 };
    setZoomPercent(100);
    setIsPannedAway(false);
  }, [data.playerX, data.playerY]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const fogCanvas = document.createElement('canvas');
    const fogCtx = fogCanvas.getContext('2d');
    if (!fogCtx) return;

    const cloudSprite = createSoftCloudSprite();

    const isSoftware = isSoftwareRenderer();
    let width = 820;
    let height = 460;
    let dpr = isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(280, Math.round(rect.width || 820));
      height = Math.max(260, Math.round(rect.height || 460));
      dpr = isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      fogCanvas.width = width;
      fogCanvas.height = height;
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let rafId: number | null = null;
    let timerId: number | null = null;
    const startTs = performance.now();
    let prevTs = startTs;

    const draw = (now: number) => {
      const frameStart = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTs) / 1000));
      prevTs = now;
      const t = (now - startTs) / 1000;

      // Smooth damped pan & zoom interpolation (60fps, zero stutter!)
      const lerp = 1 - Math.exp(-11 * dt);
      panRef.current.x += (panRef.current.targetX - panRef.current.x) * lerp;
      panRef.current.y += (panRef.current.targetY - panRef.current.y) * lerp;
      zoomRef.current.current += (zoomRef.current.target - zoomRef.current.current) * lerp;

      const transform = computeMapTransform({
        width,
        height,
        playerX: data.playerX,
        playerY: data.playerY,
        panX: panRef.current.x,
        panY: panRef.current.y,
        zoom: zoomRef.current.current,
      });
      const { scale, centerWorldX, centerWorldY } = transform;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Rich Bathymetric Nautical Chart Base
      const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
      oceanGrad.addColorStop(0, '#051c30');
      oceanGrad.addColorStop(0.45, '#0a3a59');
      oceanGrad.addColorStop(1, '#072740');
      ctx.fillStyle = oceanGrad;
      ctx.fillRect(0, 0, width, height);

      // Visible world extents for infinite grid & seamless cloud tiling
      const halfWorldW = width / (2 * scale);
      const halfWorldH = height / (2 * scale);
      const minVisX = centerWorldX - halfWorldW - 220;
      const maxVisX = centerWorldX + halfWorldW + 220;
      const minVisY = centerWorldY - halfWorldH - 220;
      const maxVisY = centerWorldY + halfWorldH + 220;

      // 2. Bathymetric Chart Meridians & Northward Latitude Lines (every 400px = 100m North!)
      ctx.strokeStyle = 'rgba(148, 214, 228, 0.11)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      const lonStep = 240;
      const startLon = Math.floor(minVisX / lonStep) * lonStep;
      for (let wx = startLon; wx <= maxVisX; wx += lonStep) {
        const pt = worldToMapScreen(wx, centerWorldY, transform);
        ctx.moveTo(pt.x, 0);
        ctx.lineTo(pt.x, height);
      }
      const latStep = 400; // 400 world units = 100m North
      const startLat = Math.floor(minVisY / latStep) * latStep;
      for (let wy = startLat; wy <= maxVisY; wy += latStep) {
        const pt = worldToMapScreen(centerWorldX, wy, transform);
        ctx.moveTo(0, pt.y);
        ctx.lineTo(width, pt.y);
      }
      ctx.stroke();

      // Zone Horizon Bands
      const zoneLines = [
        { y: 0, label: '0m · BAŞLANGIÇ · MERCAN RESİFİ' },
        { y: -1800, label: '450m · BÖLGE 2 · AKINTI KUŞAĞI' },
        { y: -3800, label: '950m · BÖLGE 3 · ALACAKARANLIK KOYU' },
      ];
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      for (const zl of zoneLines) {
        const pt = worldToMapScreen(0, zl.y, transform);
        if (pt.y > 18 && pt.y < height - 14) {
          ctx.strokeStyle = 'rgba(243, 217, 151, 0.34)';
          ctx.setLineDash([7, 6]);
          ctx.beginPath();
          ctx.moveTo(56, pt.y);
          ctx.lineTo(width, pt.y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(247, 223, 153, 0.88)';
          ctx.fillText(zl.label, 64, pt.y - 6);
        }
      }

      // 3. Charted Northward Voyage Route Line + Directional Arrowheads
      const routePts = data.route.map((r) => worldToMapScreen(r.x, r.y, transform));
      const playerPt = worldToMapScreen(data.playerX, data.playerY, transform);
      const fullRoute = [...routePts];
      if (
        fullRoute.length === 0 ||
        Math.hypot(
          fullRoute[fullRoute.length - 1].x - playerPt.x,
          fullRoute[fullRoute.length - 1].y - playerPt.y
        ) > 10
      ) {
        fullRoute.push(playerPt);
      }

      if (fullRoute.length > 1) {
        ctx.save();
        ctx.strokeStyle = 'rgba(247, 223, 153, 0.2)';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let i = 0; i < fullRoute.length; i++) {
          if (i === 0) ctx.moveTo(fullRoute[i].x, fullRoute[i].y);
          else ctx.lineTo(fullRoute[i].x, fullRoute[i].y);
        }
        ctx.stroke();

        ctx.strokeStyle = 'rgba(247, 223, 153, 0.9)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([7, 6]);
        ctx.lineDashOffset = -t * 22;
        ctx.beginPath();
        for (let i = 0; i < fullRoute.length; i++) {
          if (i === 0) ctx.moveTo(fullRoute[i].x, fullRoute[i].y);
          else ctx.lineTo(fullRoute[i].x, fullRoute[i].y);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Mid-segment directional arrowheads showing exact travel direction (South -> North)
        ctx.fillStyle = '#f7df99';
        for (let i = 0; i < fullRoute.length - 1; i++) {
          const a = fullRoute[i];
          const b = fullRoute[i + 1];
          const segLen = Math.hypot(b.x - a.x, b.y - a.y);
          if (segLen < 34) continue;
          const mx = (a.x + b.x) * 0.5;
          const my = (a.y + b.y) * 0.5;
          const ang = Math.atan2(b.y - a.y, b.x - a.x);
          ctx.save();
          ctx.translate(mx, my);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(5.5, 0);
          ctx.lineTo(-4, -3.6);
          ctx.lineTo(-2, 0);
          ctx.lineTo(-4, 3.6);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      // Starting Origin Anchor Pin (0m)
      const originPt = worldToMapScreen(0, 0, transform);
      if (originPt.y > -24 && originPt.y < height + 24) {
        ctx.save();
        ctx.translate(originPt.x, originPt.y);
        ctx.strokeStyle = 'rgba(138, 228, 236, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Revealed Gyres & Active Ocean Landmarks (Vents, Vessels, Bosses)
      const pulse = Math.sin(t * 3.4) * 0.5 + 0.5;
      for (let i = 0; i < data.gyres.length; i++) {
        const g = data.gyres[i];
        if (!g.revealed) continue;
        const pt = worldToMapScreen(g.x, g.y, transform);
        if (pt.y < -32 || pt.y > height + 32 || pt.x < -32 || pt.x > width + 32) continue;
        drawMapGyreIcon(ctx, g, pt.x, pt.y, pulse);
      }

      for (let i = 0; i < data.markers.length; i++) {
        const m = data.markers[i];
        const pt = worldToMapScreen(m.x, m.y, transform);
        if (pt.y < -24 || pt.y > height + 24 || pt.x < -24 || pt.x > width + 24) continue;
        drawMapMarker(ctx, m, pt.x, pt.y, pulse);
      }

      // 5. Silky 60fps Volumetric Ocean Cloud Fog-of-War (Infinite Tiling + Seamless Off-Screen Wrap!)
      fogCtx.clearRect(0, 0, width, height);

      const cloudBaseGrad = fogCtx.createLinearGradient(0, 0, 0, height);
      cloudBaseGrad.addColorStop(0, 'rgba(176, 204, 224, 0.94)');
      cloudBaseGrad.addColorStop(0.55, 'rgba(196, 220, 236, 0.91)');
      cloudBaseGrad.addColorStop(1, 'rgba(170, 198, 218, 0.94)');
      fogCtx.fillStyle = cloudBaseGrad;
      fogCtx.fillRect(0, 0, width, height);

      const cellX = 320;
      const cellY = 290;
      const gxStart = Math.floor(minVisX / cellX) - 1;
      const gxEnd = Math.ceil(maxVisX / cellX) + 1;
      const gyStart = Math.floor(minVisY / cellY) - 1;
      const gyEnd = Math.ceil(maxVisY / cellY) + 1;
      const wrapMinX = minVisX - 340;
      const wrapMaxX = maxVisX + 340;

      for (let gy = gyStart; gy <= gyEnd; gy++) {
        for (let gx = gxStart; gx <= gxEnd; gx++) {
          const h1 = hashGridCell(gx, gy);
          const h2 = hashGridCell(gx + 31, gy - 17);
          const h3 = hashGridCell(gx - 19, gy + 43);

          const baseWx = gx * cellX + (h1 - 0.5) * 145;
          const baseWy = gy * cellY + (h2 - 0.5) * 130;
          const speed = 10 + h3 * 13;
          const phase = h1 * Math.PI * 2;
          const wx = wrapCloudX(baseWx, t, speed, wrapMinX, wrapMaxX);
          const wy = baseWy + Math.sin(t * 0.45 + phase) * 10;

          const pt = worldToMapScreen(wx, wy, transform);
          const drawSize = (240 + h2 * 130) * scale * 2.25;
          const half = drawSize * 0.5;
          if (pt.y < -half || pt.y > height + half || pt.x < -half || pt.x > width + half) {
            continue;
          }
          fogCtx.drawImage(cloudSprite, pt.x - half, pt.y - half, drawSize, drawSize);
        }
      }

      // Carve feathered sunlit clearings wherever the shark has explored
      fogCtx.globalCompositeOperation = 'destination-out';
      const punchHole = (wx: number, wy: number, wr: number) => {
        const pt = worldToMapScreen(wx, wy, transform);
        const sr = wr * scale;
        if (pt.y < -sr || pt.y > height + sr || pt.x < -sr || pt.x > width + sr) return;
        const grad = fogCtx.createRadialGradient(pt.x, pt.y, sr * 0.36, pt.x, pt.y, sr);
        grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
        grad.addColorStop(0.68, 'rgba(0, 0, 0, 0.94)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        fogCtx.fillStyle = grad;
        fogCtx.beginPath();
        fogCtx.arc(pt.x, pt.y, sr, 0, Math.PI * 2);
        fogCtx.fill();
      };

      for (let i = 0; i < data.explored.length; i++) {
        const ep = data.explored[i];
        punchHole(ep.x, ep.y, ep.radius * 1.18);
      }
      punchHole(data.playerX, data.playerY, 365);

      fogCtx.globalCompositeOperation = 'source-over';
      ctx.drawImage(fogCanvas, 0, 0);

      // 6. Uncharted North Watermark in Northern Cloud Bank
      const northLabelPt = worldToMapScreen(data.playerX, data.playerY - 760, transform);
      const northLabelY = Math.max(46, Math.min(height * 0.24, northLabelPt.y));
      ctx.save();
      ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(13, 42, 64, 0.72)';
      ctx.fillText('▲ KUZEY · KEŞFEDİLMEMİŞ OKYANUS', width * 0.5, northLabelY);
      ctx.restore();

      // 7. Live Player Shark Silhouette Marker (drawn above clouds, accurate heading & position!)
      drawSharkMapMarker(ctx, playerPt.x, playerPt.y, data.playerHeading, pulse, t);

      // Live player callout tag next to shark
      ctx.save();
      const tagText = `${northBadgeLabel} · SEN`;
      ctx.font = '700 10px "JetBrains Mono", monospace';
      const tw = ctx.measureText(tagText).width + 12;
      const tagX = Math.max(64, Math.min(width - tw - 12, playerPt.x + 18));
      const tagY = Math.max(24, Math.min(height - 24, playerPt.y - 10));
      ctx.fillStyle = 'rgba(4, 21, 35, 0.92)';
      ctx.strokeStyle = 'rgba(247, 223, 153, 0.85)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(tagX, tagY - 11, tw, 20, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f7df99';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(tagText, tagX + 6, tagY - 0.5);
      ctx.restore();

      // 8. Left-Edge Engraved Northward Latitude Scale Ruler (clearly ascending 0m -> 200m -> 400m -> K ↑)
      ctx.save();
      ctx.fillStyle = 'rgba(4, 19, 32, 0.82)';
      ctx.fillRect(0, 0, 54, height);
      ctx.strokeStyle = 'rgba(196, 158, 86, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(54, 0);
      ctx.lineTo(54, height);
      ctx.stroke();

      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      const rulerStep = 200; // 200 world units = 50m North
      const rulerStartY = Math.floor(minVisY / rulerStep) * rulerStep;
      for (let wy = rulerStartY; wy <= maxVisY; wy += rulerStep) {
        if (wy > 60) continue;
        const pt = worldToMapScreen(centerWorldX, wy, transform);
        if (pt.y < 30 || pt.y > height - 16) continue;
        const metersNorth = Math.max(0, Math.round(-wy / 4));
        const isMajor = metersNorth % 100 === 0;
        ctx.strokeStyle = isMajor ? 'rgba(247, 223, 153, 0.78)' : 'rgba(155, 212, 226, 0.45)';
        ctx.beginPath();
        ctx.moveTo(isMajor ? 45 : 49, pt.y);
        ctx.lineTo(54, pt.y);
        ctx.stroke();
        ctx.fillStyle = metersNorth === 0 ? '#f7df99' : isMajor ? '#d8eff5' : '#89bccb';
        ctx.fillText(`${metersNorth}m`, 42, pt.y);
      }

      // Ruler Top "K ↑" Badge
      ctx.fillStyle = '#09273e';
      ctx.fillRect(0, 0, 54, 24);
      ctx.fillStyle = '#f7df99';
      ctx.textAlign = 'center';
      ctx.fillText('K ↑', 27, 13);
      ctx.restore();

      // 9. High-Contrast Sculpted Brass Compass Rose (Bottom-Right)
      ctx.save();
      ctx.translate(width - 48, height - 48);

      ctx.fillStyle = 'rgba(4, 20, 34, 0.94)';
      ctx.strokeStyle = '#d4ae60';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(138, 214, 226, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#9acbd8';
      ctx.beginPath();
      ctx.moveTo(0, 18);
      ctx.lineTo(3.6, 3.6);
      ctx.lineTo(18, 0);
      ctx.lineTo(3.6, -3.6);
      ctx.lineTo(-3.6, -3.6);
      ctx.lineTo(-18, 0);
      ctx.lineTo(-3.6, 3.6);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f7df99';
      ctx.beginPath();
      ctx.moveTo(0, -21);
      ctx.lineTo(4.6, -2.5);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ff7d61';
      ctx.beginPath();
      ctx.moveTo(0, -21);
      ctx.lineTo(-4.6, -2.5);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#041a2b';
      ctx.strokeStyle = '#f7df99';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = '800 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#f7df99';
      ctx.fillText('K', 0, -24.5);
      ctx.font = '700 8px "JetBrains Mono", monospace';
      ctx.fillStyle = '#b4dbe6';
      ctx.fillText('G', 0, 24.5);
      ctx.fillText('D', 24.5, 0.5);
      ctx.fillText('B', -24.5, 0.5);
      ctx.restore();

      const frameMs = performance.now() - frameStart;
      if (isSoftware || frameMs > 20) {
        timerId = window.setTimeout(() => {
          timerId = null;
          rafId = requestAnimationFrame(draw);
        }, isSoftware ? 80 : 20);
      } else {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (timerId !== null) clearTimeout(timerId);
      ro.disconnect();
    };
  }, [data, northBadgeLabel]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    const speedFactor = 2.1 / zoomRef.current.current;
    panRef.current.targetX = Math.max(
      -950,
      Math.min(950, panRef.current.targetX - dx * speedFactor)
    );
    panRef.current.targetY = Math.max(
      -2600,
      Math.min(2000, panRef.current.targetY - dy * speedFactor)
    );
    if (Math.abs(panRef.current.targetX) > 25 || Math.abs(panRef.current.targetY) > 25) {
      setIsPannedAway(true);
    }
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (e.ctrlKey || e.metaKey) {
      handleZoomDelta(e.deltaY < 0 ? 0.14 : -0.14);
      return;
    }
    panRef.current.targetY = Math.max(
      -2600,
      Math.min(2000, panRef.current.targetY + e.deltaY * 1.35)
    );
    if (Math.abs(panRef.current.targetY) > 25) {
      setIsPannedAway(true);
    }
  };

  return (
    <GameFrame
      activePanel="map"
      title="Kaptan Haritası"
      titleId="expedition-map-title"
      testId="expedition-map-modal"
      shortcutKey="M"
      nav={nav}
      onClose={onClose}
      subtitle={
        <>
          <span className="font-semibold text-[#f3d997]">Bölge {data.zoneIndex}</span>
          <span aria-hidden="true">·</span>
          <span>{data.zoneName}</span>
          <span aria-hidden="true">·</span>
          <span data-testid="map-live-coords" className="font-mono-num text-[#8ff2f8]">
            {coordsSummary}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">Keşfedilen Ada {data.islandsCharted}</span>
        </>
      }
      headerRight={
        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <div className="text-[10px] font-semibold tracking-wider text-[#8ec2d2] uppercase">
              Sefer İlerlemesi
            </div>
            <div className="font-mono-num text-lg font-extrabold leading-tight text-[#f7df99]">
              %{data.discoveryPercent}
            </div>
          </div>
          {!nav && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Haritayı Kapat (M)"
              className="game-btn-gold inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-4 py-1.5 text-xs font-extrabold whitespace-nowrap cursor-pointer"
            >
              <span>Kapat</span>
              <span className="font-mono-num opacity-80">[M]</span>
            </button>
          )}
        </div>
      }
      footer={
        <>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[#c0e2eb]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border border-[#388e56] bg-[#e7d3a3]" />
              Mercan
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border border-[#fff5cc] bg-[#d94d3d]" />
              Fener
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border-2 border-[#7ce0f5] bg-[#031322]" />
              Girdap
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border border-[#ff9d42] bg-[#3c2527]" />
              Volkan
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border border-[#4cb3d4] bg-[#d8f8ff]" />
              Buzul
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border border-white bg-[#f0b636]" />
              Şamandıra
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rotate-45 bg-[#ff6b63]" />
              Mini Boss
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-4 rounded-sm bg-[#dbeaf2]" />
              Bulutlu
            </span>
          </div>
          <span className="text-[11px] text-[#83b8c8]">
            Kuzey Yukarı (K ↑) · Sürükle: Gezin · Esc / M: Kapat
          </span>
        </>
      }
    >
      {/* Interactive Brass-Framed Nautical Chart Viewport */}
      <div className="relative h-[56vh] min-h-[310px] max-h-[540px] w-full bg-[#051c30]">
        <canvas
          ref={canvasRef}
          data-testid="expedition-map-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          className="h-full w-full cursor-grab active:cursor-grabbing"
        />

        {/* Top-Right Tactical Brass Map Controls (Zoom & Recenter on Live Shark) */}
        <div className="pointer-events-none absolute right-3 top-3 flex flex-col items-end gap-2">
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              data-testid="map-recenter-btn"
              onClick={handleRecenter}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer ${
                isPannedAway ? 'game-btn-gold' : 'game-btn-hull'
              }`}
            >
              Konumuma Odaklan
            </button>
            <button
              type="button"
              data-testid="map-zoom-out-btn"
              aria-label="Haritayı Uzaklaştır"
              onClick={() => handleZoomDelta(-0.18)}
              className="game-btn-hull flex h-9 w-9 items-center justify-center rounded-md font-mono-num text-base font-bold cursor-pointer"
            >
              −
            </button>
            <span className="font-mono-num min-w-[44px] rounded-md border border-[#8bd8e0]/24 bg-[#041626]/92 px-2 py-1.5 text-center text-[11px] font-bold text-[#d7eff6]">
              %{zoomPercent}
            </span>
            <button
              type="button"
              data-testid="map-zoom-in-btn"
              aria-label="Haritayı Yakınlaştır"
              onClick={() => handleZoomDelta(0.18)}
              className="game-btn-hull flex h-9 w-9 items-center justify-center rounded-md font-mono-num text-base font-bold cursor-pointer"
            >
              +
            </button>
          </div>
        </div>
      </div>
    </GameFrame>
  );
}

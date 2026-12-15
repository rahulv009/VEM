import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mixHex, resolveBrand } from '../theme/brand';
import {
  contactShadow,
  createSnakePlant,
  makeCanvas,
  rbox,
  seeded,
  setFont,
  softGlow,
  toTexture,
  wrapLines,
} from './premiumBooth';

// A big, bright, modern exhibition hall in the style of premium virtual-event
// venues: floor-to-ceiling glass walls with a daylight city skyline, tall white
// columns, a polished tiled floor with reflections, a white space-frame roof with
// skylights, hanging screens and banners with the event branding, a giant LED
// wall with a stage, an entrance plaza (info desk, lounge, trees) and lounges
// with palms along the windows. Sized around the stalls of any layout.

const FONT = 'Inter, "Helvetica Neue", Arial, sans-serif';
const ROOF_Y = 18;
const GLASS_TOP = 15;
const TRUSS_LOW = 15.4;
const TRUSS_HIGH = 17.3;

export const HALL_ATMOSPHERE = { color: '#e9eef4', near: 60, far: 260 };

function hexToRgba(hex, alpha) {
  const h = String(hex || '#000000').replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6);
  const n = parseInt(full, 16) || 0;
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

// Where everything goes, worked out from the stalls so every layout fits.
export function getModernHallLayout(stalls = []) {
  let maxAbsX = 8.5;
  let minZ = -11;
  let maxZ = 11;
  if (stalls.length) {
    maxAbsX = 0;
    minZ = Infinity;
    maxZ = -Infinity;
    stalls.forEach((s) => {
      const p = s.position || { x: 0, z: 0 };
      maxAbsX = Math.max(maxAbsX, Math.abs(p.x));
      minZ = Math.min(minZ, p.z);
      maxZ = Math.max(maxZ, p.z);
    });
  }
  const halfW = Math.max(27, maxAbsX + 18.5);
  const backZ = minZ - 30;
  const frontZ = maxZ + 44;
  return {
    halfW,
    backZ,
    frontZ,
    minZ,
    maxZ,
    maxAbsX,
    length: frontZ - backZ,
    centerZ: (frontZ + backZ) / 2,
    entryStartZ: maxZ + 32,
    entryStartY: 7.5,
    entryEndZ: maxZ + 7,
  };
}

// ---------- textures ----------

function createFloorTexture() {
  const S = 1024;
  const [canvas, ctx] = makeCanvas(S, S);
  const rnd = seeded('hall-floor');
  const n = 8; // 8 × 8 tiles per texture repeat (each 1.5 m)
  const tile = S / n;
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      const t = 202 + Math.round((rnd() - 0.5) * 12);
      ctx.fillStyle = `rgb(${t},${t + 3},${t + 7})`;
      ctx.fillRect(x * tile, y * tile, tile, tile);
      // stone-like veining
      for (let k = 0; k < 6; k += 1) {
        ctx.strokeStyle = `rgba(255,255,255,${0.05 + rnd() * 0.08})`;
        ctx.lineWidth = 0.6 + rnd() * 1.4;
        ctx.beginPath();
        const sx = x * tile + rnd() * tile;
        const sy = y * tile + rnd() * tile;
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx + (rnd() - 0.5) * 60, sy + (rnd() - 0.5) * 60, sx + (rnd() - 0.5) * 90, sy + (rnd() - 0.5) * 90);
        ctx.stroke();
      }
    }
  }
  ctx.fillStyle = 'rgba(96,106,118,0.8)';
  for (let i = 0; i <= n; i += 1) {
    ctx.fillRect(i * tile - 1.5, 0, 3, S);
    ctx.fillRect(0, i * tile - 1.5, S, 3);
  }
  const tex = toTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8; // keeps the tile joints crisp far down the hall
  return tex;
}

// Woven carpet for the main aisle runner
function createCarpetTexture() {
  const S = 512;
  const [canvas, ctx] = makeCanvas(S, S);
  const rnd = seeded('aisle-carpet');
  ctx.fillStyle = '#363d47';
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i += 1) {
    const v = Math.round(40 + rnd() * 26);
    ctx.fillStyle = `rgba(${v},${v + 5},${v + 12},0.55)`;
    ctx.fillRect(rnd() * S, rnd() * S, 2, 2);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 2;
  for (let y = 0; y < S; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(S, y);
    ctx.stroke();
  }
  const tex = toTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

function createWallTexture() {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#f4f6f8';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = 'rgba(160,170,182,0.4)';
  ctx.fillRect(0, 0, 2, 512);
  ctx.fillRect(255, 0, 2, 512);
  const tex = toTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

// Daylight city view for the glass walls: blue sky with clouds, a hazy skyline
// in three depths and a line of trees. Tiles seamlessly left-right.
function createSkylineTexture() {
  const W = 3072;
  const H = 1024;
  const [canvas, ctx] = makeCanvas(W, H);
  const rnd = seeded('city-skyline');
  const horizon = H * 0.86;

  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#3f86d8');
  sky.addColorStop(0.55, '#8cc0ec');
  sky.addColorStop(1, '#e4f0fa');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // fluffy clouds (drawn twice so the texture wraps)
  const cloud = (cx, cy, s) => {
    for (let i = 0; i < 14; i += 1) {
      const px = cx + (rnd() - 0.5) * s * 2.6;
      const py = cy + (rnd() - 0.5) * s * 0.5;
      const r = s * (0.35 + rnd() * 0.5);
      [0, -W, W].forEach((off) => {
        const g = ctx.createRadialGradient(px + off, py, 0, px + off, py, r);
        g.addColorStop(0, 'rgba(255,255,255,0.95)');
        g.addColorStop(0.6, 'rgba(255,255,255,0.55)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(px + off - r, py - r, r * 2, r * 2);
      });
    }
  };
  for (let i = 0; i < 16; i += 1) cloud(rnd() * W, H * (0.08 + rnd() * 0.42), 40 + rnd() * 70);

  // buildings: far, mid, near
  const layers = [
    { minH: 0.08, maxH: 0.34, body: ['#b7cadb', '#c2d3e2', '#adc2d6'], win: 0.18, w: [50, 130] },
    { minH: 0.06, maxH: 0.27, body: ['#8ea6bd', '#9bb1c6', '#7f98b1', '#a7b8c8'], win: 0.25, w: [60, 150] },
    { minH: 0.04, maxH: 0.16, body: ['#6f8399', '#7a8ea3', '#65788d'], win: 0.3, w: [80, 190] },
  ];
  layers.forEach((layer, li) => {
    let x = 0;
    while (x < W) {
      const w = layer.w[0] + rnd() * (layer.w[1] - layer.w[0]);
      const tower = li === 0 && rnd() > 0.88;
      const h = H * (tower ? 0.42 + rnd() * 0.12 : layer.minH + rnd() * (layer.maxH - layer.minH));
      const color = layer.body[Math.floor(rnd() * layer.body.length)];
      [0, -W].forEach((off) => {
        if (x + off + w < 0 && off < 0) return;
        const bx = x + off;
        const top = horizon - h;
        const g = ctx.createLinearGradient(bx, 0, bx + w, 0);
        g.addColorStop(0, mixHex(color, 0.12));
        g.addColorStop(1, mixHex(color, -0.12));
        ctx.fillStyle = g;
        if (tower) {
          ctx.beginPath();
          ctx.moveTo(bx + w * 0.2, top);
          ctx.lineTo(bx + w * 0.8, top);
          ctx.lineTo(bx + w, horizon + 20);
          ctx.lineTo(bx, horizon + 20);
          ctx.closePath();
          ctx.fill();
          ctx.fillRect(bx + w * 0.48, top - 60, 3, 60);
        } else {
          ctx.fillRect(bx, top, w, h + 20);
        }
        // window grid
        ctx.fillStyle = `rgba(230,242,252,${layer.win})`;
        for (let wy = top + 8; wy < horizon - 4; wy += 9) {
          for (let wx = bx + 5; wx < bx + w - 5; wx += 8) {
            if (rnd() > 0.3) ctx.fillRect(wx, wy, 4, 4);
          }
        }
      });
      x += w + rnd() * 14;
    }
  });

  // a band of trees in front of the city
  for (let i = 0; i < 520; i += 1) {
    const px = rnd() * W;
    const py = horizon - 6 + rnd() * 26;
    const r = 8 + rnd() * 16;
    const shade = ['#4f7a4a', '#5f8c55', '#46703f', '#6a9a5e'][Math.floor(rnd() * 4)];
    [0, -W, W].forEach((off) => {
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(px + off, py, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  const haze = ctx.createLinearGradient(0, horizon - 340, 0, horizon + 40);
  haze.addColorStop(0, 'rgba(228,240,250,0)');
  haze.addColorStop(1, 'rgba(228,240,250,0.5)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, horizon - 340, W, 380);
  ctx.fillStyle = '#8fa58a';
  ctx.fillRect(0, horizon + 18, W, H - horizon);

  const tex = toTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function drawRibbons(ctx, W, H, rnd, alpha = 0.12) {
  for (let i = 0; i < 7; i += 1) {
    const y0 = H * (0.45 + i * 0.07);
    const amp = H * (0.08 + rnd() * 0.12);
    ctx.beginPath();
    ctx.moveTo(0, y0 + amp * 0.4);
    ctx.bezierCurveTo(W * 0.3, y0 - amp, W * 0.65, y0 + amp, W, y0 - amp * 0.6);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, y0 - amp, 0, H);
    g.addColorStop(0, `rgba(255,255,255,${alpha * (0.6 + i * 0.1)})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fill();
  }
}

function loadImage(url, onLoad) {
  if (!url) return;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => onLoad(img);
  img.src = url;
}

function drawLogo(ctx, img, x, y, boxW, boxH) {
  const scale = Math.min(boxW / img.width, boxH / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  ctx.drawImage(img, x + (boxW - w) / 2, y + (boxH - h) / 2, w, h);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Giant LED screen at the far end: event name, tagline, hall, exhibitors, logo.
function createLedWallTexture(info) {
  const { eventName, tagline, hallName, primary, accent, exhibitors, logoUrl } = info;
  const W = 2048;
  const H = 750;
  const [canvas, ctx] = makeCanvas(W, H);
  const tex = toTexture(canvas);
  const draw = (logo) => {
    const rnd = seeded(`${eventName}-led`);
    const g = ctx.createLinearGradient(0, H, W, 0);
    g.addColorStop(0, mixHex(primary, -0.72));
    g.addColorStop(0.55, mixHex(primary, -0.3));
    g.addColorStop(1, primary);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    softGlow(ctx, W * 0.82, H * 0.15, W * 0.5, 'rgba(255,255,255,0.3)');
    softGlow(ctx, W * 0.12, H * 1.0, W * 0.45, hexToRgba(accent, 0.45));
    drawRibbons(ctx, W, H, rnd, 0.1);

    let left = 150;
    if (logo) {
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, 140, 150, 300, 300, 40);
      ctx.fill();
      drawLogo(ctx, logo, 165, 175, 250, 250);
      left = 520;
    }
    const maxW = W - left - 150;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    setFont(ctx, 'WELCOME TO', maxW, 46, '700');
    ctx.fillText('WELCOME TO', left, 215);
    ctx.fillStyle = '#ffffff';
    const size = setFont(ctx, eventName, maxW, 170, '800');
    ctx.fillText(eventName, left - 4, 215 + size);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = `500 46px ${FONT}`;
    wrapLines(ctx, tagline, maxW, 1).forEach((line) => ctx.fillText(line, left, 215 + size + 80));

    ctx.font = `700 38px ${FONT}`;
    const chip = hallName.toUpperCase();
    const chipW = ctx.measureText(chip).width + 64;
    ctx.fillStyle = accent;
    roundRect(ctx, left, 215 + size + 120, chipW, 64, 32);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.textBaseline = 'middle';
    ctx.fillText(chip, left + 32, 215 + size + 153);

    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(0, H - 92, W, 92);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = `600 36px ${FONT}`;
    ctx.fillText(['EXHIBITORS', ...exhibitors].join('   •   '), 150, H - 46);
    ctx.textBaseline = 'alphabetic';
    tex.needsUpdate = true;
  };
  draw(null);
  loadImage(logoUrl, draw);
  return tex;
}

// Hanging TV-style screen with the event branding (two-tone like an event slide).
function createHangingScreenTexture(info) {
  const { eventName, dates, hallName, primary, accent, logoUrl } = info;
  const W = 1280;
  const H = 720;
  const [canvas, ctx] = makeCanvas(W, H);
  const tex = toTexture(canvas);
  const draw = (logo) => {
    const left = ctx.createLinearGradient(0, 0, W * 0.5, H);
    left.addColorStop(0, mixHex(primary, 0.35));
    left.addColorStop(1, mixHex(primary, 0.1));
    ctx.fillStyle = left;
    ctx.fillRect(0, 0, W * 0.52, H);
    ctx.fillStyle = mixHex(primary, -0.35);
    ctx.fillRect(W * 0.52, 0, W * 0.48, H);
    ctx.fillStyle = hexToRgba(accent, 0.9);
    ctx.fillRect(W * 0.52 - 8, 0, 16, H);

    ctx.textBaseline = 'middle';
    if (logo) {
      drawLogo(ctx, logo, 60, 140, W * 0.52 - 120, 280);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 84px ${FONT}`;
      const lines = wrapLines(ctx, eventName, W * 0.52 - 120, 3);
      lines.forEach((l, i) => ctx.fillText(l, 60, H / 2 + (i - (lines.length - 1) / 2) * 96));
    }
    ctx.fillStyle = '#ffffff';
    const rx = W * 0.52 + 60;
    const rw = W * 0.48 - 110;
    setFont(ctx, (dates || 'LIVE NOW').toUpperCase(), rw, 70, '800');
    ctx.fillText((dates || 'LIVE NOW').toUpperCase(), rx, H * 0.38);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    setFont(ctx, hallName.toUpperCase(), rw, 40, '700');
    ctx.fillText(hallName.toUpperCase(), rx, H * 0.56);
    ctx.fillStyle = accent;
    ctx.fillRect(rx, H * 0.66, 120, 10);
    tex.needsUpdate = true;
  };
  draw(null);
  loadImage(logoUrl, draw);
  return tex;
}

function createBannerTexture({ eventName, color, accent, line, logoUrl }) {
  const W = 512;
  const H = 1280;
  const [canvas, ctx] = makeCanvas(W, H);
  const tex = toTexture(canvas);
  const draw = (logo) => {
    const rnd = seeded(`${eventName}-${line}`);
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, mixHex(color, -0.55));
    g.addColorStop(1, color);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    softGlow(ctx, W * 0.8, H * 0.12, W * 0.9, 'rgba(255,255,255,0.25)');
    drawRibbons(ctx, W, H, rnd, 0.12);
    ctx.textAlign = 'center';
    let y = 170;
    if (logo) {
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, W / 2 - 110, 90, 220, 220, 30);
      ctx.fill();
      drawLogo(ctx, logo, W / 2 - 90, 110, 180, 180);
      y = 400;
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 64px ${FONT}`;
    wrapLines(ctx, eventName, W - 80, 3).forEach((l, i) => ctx.fillText(l, W / 2, y + i * 74));
    ctx.fillStyle = accent;
    ctx.fillRect(W / 2 - 70, H * 0.52, 140, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = `600 46px ${FONT}`;
    wrapLines(ctx, line, W - 90, 3).forEach((l, i) => ctx.fillText(l, W / 2, H * 0.52 + 100 + i * 58));
    tex.needsUpdate = true;
  };
  draw(null);
  loadImage(logoUrl, draw);
  return tex;
}

function createWelcomeTexture({ eventName, hallName, primary, accent }) {
  const W = 2048;
  const H = 330;
  const [canvas, ctx] = makeCanvas(W, H);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = primary;
  ctx.fillRect(0, H - 26, W, 26);
  ctx.fillStyle = accent;
  ctx.fillRect(0, H - 26, W * 0.18, 26);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#64748b';
  setFont(ctx, eventName.toUpperCase(), W - 300, 44, '700');
  ctx.fillText(eventName.toUpperCase(), W / 2, 78);
  ctx.fillStyle = mixHex(primary, -0.25);
  setFont(ctx, `Welcome to ${hallName}`, W - 240, 128, '800');
  ctx.fillText(`Welcome to ${hallName}`, W / 2, 190);
  return toTexture(canvas);
}

function createSignTexture(text, primary) {
  const W = 1024;
  const H = 240;
  const [canvas, ctx] = makeCanvas(W, H);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = primary;
  ctx.fillRect(0, H - 18, W, 18);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = mixHex(primary, -0.3);
  setFont(ctx, text, W - 120, 120, '800');
  ctx.fillText(text, W / 2, H / 2 - 6);
  return toTexture(canvas);
}

function createMedallionTexture({ eventName, primary, accent }) {
  const S = 1024;
  const [canvas, ctx] = makeCanvas(S, S);
  const c = S / 2;
  ctx.fillStyle = hexToRgba(primary, 0.92);
  ctx.beginPath();
  ctx.arc(c, c, c - 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(c, c, c - 40, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  ctx.beginPath();
  ctx.arc(c, c, c - 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = mixHex(primary, -0.2);
  ctx.font = `800 96px ${FONT}`;
  const lines = wrapLines(ctx, eventName, S - 300, 3);
  lines.forEach((l, i) => ctx.fillText(l, c, c + (i - (lines.length - 1) / 2) * 110));
  return toTexture(canvas);
}

function createFoliageTexture(seedText) {
  const S = 512;
  const [canvas, ctx] = makeCanvas(S, S);
  const rnd = seeded(seedText);
  const greens = ['#2f6b3a', '#3b7d45', '#4a8f50', '#27582f', '#5b9c5a'];
  for (let i = 0; i < 900; i += 1) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * (S * 0.46);
    const x = S / 2 + Math.cos(a) * r;
    const y = S / 2 + Math.sin(a) * r * 0.9;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rnd() * Math.PI);
    ctx.fillStyle = greens[Math.floor(rnd() * greens.length)];
    ctx.beginPath();
    ctx.ellipse(0, 0, 7 + rnd() * 7, 3 + rnd() * 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return toTexture(canvas);
}

// ---------- plants & furniture ----------

const leafMaterials = {};
function getLeafMaterial(color) {
  if (!leafMaterials[color]) {
    leafMaterials[color] = new THREE.MeshStandardMaterial({ color, roughness: 0.55, side: THREE.DoubleSide });
  }
  return leafMaterials[color];
}

// Indoor palm / dracaena: long arching leaves on a few stems, in a white pot.
// All leaves of a plant are merged into one mesh (cheap to draw).
export function createPalm(rnd, { height = 2.2, potColor = '#f2f0ec' } = {}) {
  const plant = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.34, 0.7, 32),
    new THREE.MeshStandardMaterial({ color: potColor, roughness: 0.45 })
  );
  pot.position.y = 0.35;
  pot.castShadow = true;
  plant.add(pot);
  const soil = new THREE.Mesh(
    new THREE.CircleGeometry(0.4, 24).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#3a2a1e', roughness: 1 })
  );
  soil.position.y = 0.68;
  plant.add(soil);

  const stemMat = new THREE.MeshStandardMaterial({ color: '#7a6450', roughness: 0.9 });
  const leaves = [];
  const stems = 3;
  for (let s = 0; s < stems; s += 1) {
    const h = height * (0.55 + rnd() * 0.45);
    const lean = (rnd() - 0.5) * 0.35;
    const dir = rnd() * Math.PI * 2;
    const top = new THREE.Vector3(Math.cos(dir) * Math.sin(lean) * h, 0.68 + h, Math.sin(dir) * Math.sin(lean) * h);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, h, 6), stemMat);
    stem.position.set(top.x / 2, 0.68 + h / 2, top.z / 2);
    stem.lookAt(top.x, top.y + 10, top.z);
    stem.rotateX(Math.PI / 2);
    stem.castShadow = true;
    plant.add(stem);

    const count = 18 + Math.floor(rnd() * 8);
    for (let i = 0; i < count; i += 1) {
      const len = 0.55 + rnd() * 0.45;
      const w = 0.035 + rnd() * 0.02;
      const shape = new THREE.Shape();
      shape.moveTo(-w, 0);
      shape.quadraticCurveTo(-w * 1.2, len * 0.5, 0, len);
      shape.quadraticCurveTo(w * 1.2, len * 0.5, w, 0);
      shape.lineTo(-w, 0);
      const geo = new THREE.ShapeGeometry(shape, 4);
      const droop = 0.3 + rnd() * 1.1; // 0 = straight up
      const m = new THREE.Matrix4()
        .makeTranslation(top.x, top.y, top.z)
        .multiply(new THREE.Matrix4().makeRotationY(i * 2.39996 + s))
        .multiply(new THREE.Matrix4().makeRotationX(droop));
      geo.applyMatrix4(m);
      leaves.push(geo);
    }
  }
  const merged = mergeGeometries(leaves);
  leaves.forEach((g) => g.dispose());
  const crown = new THREE.Mesh(merged, getLeafMaterial(rnd() > 0.5 ? '#3c7a3f' : '#2f6b37'));
  crown.castShadow = true;
  plant.add(crown);
  const shadow = contactShadow(1.3, 1.3, 0.5);
  shadow.position.y = 0.004;
  plant.add(shadow);
  return plant;
}

function createTree(rnd, foliageMat, potMat) {
  const tree = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.62, 0.9, 32), potMat);
  pot.position.y = 0.45;
  pot.castShadow = true;
  tree.add(pot);
  const soil = new THREE.Mesh(
    new THREE.CircleGeometry(0.7, 24).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#3a2a1e', roughness: 1 })
  );
  soil.position.y = 0.86;
  tree.add(soil);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.12, 3.2, 8),
    new THREE.MeshStandardMaterial({ color: '#6b5a4a', roughness: 0.9 })
  );
  trunk.position.y = 0.86 + 1.6;
  trunk.castShadow = true;
  tree.add(trunk);
  for (let i = 0; i < 9; i += 1) {
    const s = 1.6 + rnd() * 1.1;
    const card = new THREE.Mesh(new THREE.PlaneGeometry(s, s), foliageMat);
    card.position.set((rnd() - 0.5) * 1.2, 3.7 + (rnd() - 0.3) * 1.3, (rnd() - 0.5) * 1.2);
    card.rotation.set((rnd() - 0.5) * 1.2, rnd() * Math.PI, (rnd() - 0.5) * 0.8);
    card.castShadow = true;
    tree.add(card);
  }
  const shadow = contactShadow(2.2, 2.2, 0.45);
  shadow.position.y = 0.004;
  tree.add(shadow);
  return tree;
}

// Modern lounge corner: two sofas, an armchair pair, a coffee table and a rug.
function createLounge(white, fabricColor = '#4b5563') {
  const fabric = new THREE.MeshStandardMaterial({ color: fabricColor, roughness: 0.85 });
  const fabricLight = new THREE.MeshStandardMaterial({ color: '#d6dbe1', roughness: 0.85 });
  const lounge = new THREE.Group();
  [-1, 1].forEach((dir) => {
    const sofa = new THREE.Group();
    const seat = rbox(2.2, 0.42, 0.9, 0.12, fabric);
    seat.position.y = 0.21;
    const back = rbox(2.2, 0.5, 0.22, 0.1, fabric);
    back.position.set(0, 0.62, -0.34);
    const cushion = rbox(0.5, 0.36, 0.14, 0.06, fabricLight);
    cushion.position.set(-0.6, 0.6, -0.18);
    cushion.rotation.x = -0.25;
    sofa.add(seat, back, cushion);
    sofa.position.z = dir * 1.6;
    sofa.rotation.y = dir > 0 ? Math.PI : 0;
    lounge.add(sofa);
  });
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.05, 40), white);
  tableTop.position.y = 0.44;
  const tableStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.25, 0.42, 16),
    new THREE.MeshStandardMaterial({ color: '#c0c6ce', metalness: 0.9, roughness: 0.25 })
  );
  tableStem.position.y = 0.21;
  lounge.add(tableTop, tableStem);
  const rug = new THREE.Mesh(
    new THREE.CircleGeometry(2.6, 48).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#d6d3cc', roughness: 1 })
  );
  rug.position.y = 0.004;
  lounge.add(rug);
  const shadow = contactShadow(4.8, 5, 0.4);
  shadow.position.y = 0.006;
  lounge.add(shadow);
  lounge.traverse((c) => {
    if (c.isMesh && !c.material.transparent) c.castShadow = true;
  });
  return lounge;
}

// ---------- building ----------

function instanced(geometry, material, matrices) {
  const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
  matrices.forEach((m, k) => mesh.setMatrixAt(k, m));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}

function buildSpaceFrame(group, layout) {
  const x0 = -layout.halfW;
  const x1 = layout.halfW;
  const z0 = layout.backZ;
  const z1 = layout.frontZ;
  const nx = Math.round((x1 - x0) / 6);
  const nz = Math.round((z1 - z0) / 6);
  const cx = (x1 - x0) / nx;
  const cz = (z1 - z0) / nz;
  const up = new THREE.Vector3(0, 1, 0);
  const rods = [];
  const nodes = [];
  const rod = (a, b, r) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const q = new THREE.Quaternion().setFromUnitVectors(up, dir.normalize());
    const p = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    rods.push(new THREE.Matrix4().compose(p, q, new THREE.Vector3(r, len, r)));
  };
  const B = (i, j) => new THREE.Vector3(x0 + i * cx, TRUSS_LOW, z0 + j * cz);
  const T = (i, j) => new THREE.Vector3(x0 + (i + 0.5) * cx, TRUSS_HIGH, z0 + (j + 0.5) * cz);
  for (let i = 0; i <= nx; i += 1) {
    for (let j = 0; j <= nz; j += 1) {
      if (i < nx) rod(B(i, j), B(i + 1, j), 0.07);
      if (j < nz) rod(B(i, j), B(i, j + 1), 0.07);
      nodes.push(new THREE.Matrix4().makeTranslation(B(i, j)));
    }
  }
  for (let i = 0; i < nx; i += 1) {
    for (let j = 0; j < nz; j += 1) {
      if (i < nx - 1) rod(T(i, j), T(i + 1, j), 0.06);
      if (j < nz - 1) rod(T(i, j), T(i, j + 1), 0.06);
      rod(T(i, j), B(i, j), 0.045);
      rod(T(i, j), B(i + 1, j), 0.045);
      rod(T(i, j), B(i, j + 1), 0.045);
      rod(T(i, j), B(i + 1, j + 1), 0.045);
    }
  }
  const steel = new THREE.MeshStandardMaterial({ color: '#f2f4f7', roughness: 0.42, metalness: 0.35 });
  group.add(instanced(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), steel, rods));
  group.add(instanced(new THREE.SphereGeometry(0.16, 10, 8), steel, nodes));
}

function buildRoof(group, layout) {
  const width = layout.halfW * 2;
  const roof = new THREE.Mesh(
    new THREE.PlaneGeometry(width, layout.length),
    new THREE.MeshStandardMaterial({ color: '#e8ecf0', roughness: 0.95 })
  );
  roof.rotation.x = Math.PI / 2;
  roof.position.set(0, ROOF_Y, layout.centerZ);
  group.add(roof);

  const skyMat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  for (let x = -layout.halfW + 7; x <= layout.halfW - 7; x += 10) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(3.4, layout.length - 12), skyMat);
    strip.rotation.x = Math.PI / 2;
    strip.position.set(x, ROOF_Y - 0.05, layout.centerZ);
    group.add(strip);
  }

  // ring pendant lights hanging from the truss
  const spots = [];
  for (let x = -layout.halfW + 8; x <= layout.halfW - 8; x += 12) {
    for (let z = layout.backZ + 8; z <= layout.frontZ - 8; z += 12) spots.push([x, z]);
  }
  const ringGeo = new THREE.TorusGeometry(1.1, 0.06, 8, 48).rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#fff6e5', toneMapped: false });
  const cableGeo = new THREE.CylinderGeometry(0.01, 0.01, 1, 4);
  const cableMat = new THREE.MeshBasicMaterial({ color: '#6b7280' });
  const ringM = [];
  const cableM = [];
  spots.forEach(([x, z]) => {
    ringM.push(new THREE.Matrix4().makeTranslation(x, 12.5, z));
    [-1, 1].forEach((s) => {
      cableM.push(
        new THREE.Matrix4().compose(
          new THREE.Vector3(x + s * 1.1, (12.5 + TRUSS_LOW) / 2, z),
          new THREE.Quaternion(),
          new THREE.Vector3(1, TRUSS_LOW - 12.5, 1)
        )
      );
    });
  });
  group.add(instanced(ringGeo, ringMat, ringM));
  group.add(instanced(cableGeo, cableMat, cableM));
}

function buildWalls(group, layout, info) {
  const { halfW, length, centerZ, backZ, frontZ } = layout;
  const wallTex = createWallTexture();
  wallTex.repeat.set((halfW * 2) / 3, 1);
  const endMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.75 });
  const white = new THREE.MeshStandardMaterial({ color: '#f5f6f8', roughness: 0.5 });
  const frameMat = new THREE.MeshStandardMaterial({ color: '#dfe3e8', roughness: 0.35, metalness: 0.6 });
  const baseMat = new THREE.MeshStandardMaterial({ color: '#5b6470', roughness: 0.5 });
  const accentLine = new THREE.MeshBasicMaterial({ color: info.primary, toneMapped: false });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#dcecf6',
    transparent: true,
    opacity: 0.12,
    roughness: 0.03,
    metalness: 0,
    depthWrite: false,
  });
  const skyTex = createSkylineTexture();
  const skyW = length + 260;
  skyTex.repeat.set(skyW / 150, 1);
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, fog: false });

  const columns = [];
  const mullions = [];
  const glassH = GLASS_TOP - 0.35;
  [-1, 1].forEach((side) => {
    const x = side * halfW;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, length), baseMat);
    base.position.set(x, 0.175, centerZ);
    group.add(base);
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(0.6, ROOF_Y - GLASS_TOP, length), white);
    fascia.position.set(x, (GLASS_TOP + ROOF_Y) / 2, centerZ);
    group.add(fascia);
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, length), accentLine);
    line.position.set(x - side * 0.3, GLASS_TOP - 0.08, centerZ);
    group.add(line);
    [0.35, 5.2, 10.1, GLASS_TOP].forEach((y) => {
      const transom = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, length), frameMat);
      transom.position.set(x - side * 0.05, y, centerZ);
      group.add(transom);
    });
    for (let z = backZ + 4.5; z < frontZ - 1; z += 9) {
      columns.push(new THREE.Matrix4().makeTranslation(x - side * 0.6, GLASS_TOP / 2, z));
      for (let k = 1; k < 3; k += 1) mullions.push(new THREE.Matrix4().makeTranslation(x - side * 0.05, 0.35 + glassH / 2, z + k * 3));
    }
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(length, glassH), glassMat);
    glass.rotation.y = -side * (Math.PI / 2);
    glass.position.set(x - side * 0.02, 0.35 + glassH / 2, centerZ);
    glass.renderOrder = 2;
    group.add(glass);
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(skyW, 50), skyMat);
    sky.rotation.y = -side * (Math.PI / 2);
    sky.position.set(x + side * 40, 20, centerZ);
    group.add(sky);
  });
  const columnMesh = instanced(new THREE.BoxGeometry(1.1, GLASS_TOP, 1.1), white, columns);
  columnMesh.castShadow = true;
  columnMesh.receiveShadow = true;
  group.add(columnMesh);
  group.add(instanced(new THREE.BoxGeometry(0.1, glassH, 0.14), frameMat, mullions));

  [backZ, frontZ].forEach((z) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, ROOF_Y, 0.4), endMat);
    wall.position.set(0, ROOF_Y / 2, z);
    wall.receiveShadow = true;
    group.add(wall);
  });
}

function buildLedWall(group, layout, info) {
  const ledW = Math.min(30, layout.halfW * 1.05);
  const ledH = ledW / 2.73;
  const bottom = 3.4;
  const z = layout.backZ + 0.3;
  const bezel = rbox(
    ledW + 0.7,
    ledH + 0.7,
    0.4,
    0.08,
    new THREE.MeshStandardMaterial({ color: '#0b0f14', roughness: 0.3, metalness: 0.4 })
  );
  bezel.position.set(0, bottom + ledH / 2, z + 0.2);
  group.add(bezel);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(ledW, ledH),
    new THREE.MeshBasicMaterial({ map: createLedWallTexture(info), toneMapped: false })
  );
  screen.position.set(0, bottom + ledH / 2, z + 0.41);
  group.add(screen);

  const stage = rbox(ledW + 6, 0.7, 7, 0.05, new THREE.MeshStandardMaterial({ color: '#1c222b', roughness: 0.35, metalness: 0.2 }));
  stage.position.set(0, 0.35, z + 4);
  group.add(stage);
  const edge = new THREE.Mesh(
    new THREE.BoxGeometry(ledW + 6, 0.05, 0.05),
    new THREE.MeshBasicMaterial({ color: info.accent, toneMapped: false })
  );
  edge.position.set(0, 0.55, z + 7.52);
  group.add(edge);

  [-1, 1].forEach((side) => {
    const col = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 10.5),
      new THREE.MeshBasicMaterial({
        map: createBannerTexture({ ...info, color: side < 0 ? info.primary : info.accentDeep, line: info.hallName }),
        toneMapped: false,
      })
    );
    col.position.set(side * (ledW / 2 + 4.5), bottom + 5.25, z + 0.35);
    group.add(col);
  });
}

function buildHangingSigns(group, layout, info) {
  const cableMat = new THREE.MeshBasicMaterial({ color: '#4b5563' });
  const cable = (x, y, z, toY) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, toY - y, 4), cableMat);
    c.position.set(x, (y + toY) / 2, z);
    group.add(c);
  };

  // welcome banner spanning the main aisle at the entrance
  const welcome = new THREE.Group();
  welcome.add(rbox(16.4, 2.8, 0.2, 0.04, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 })));
  const welcomeMat = new THREE.MeshBasicMaterial({ map: createWelcomeTexture(info), toneMapped: false });
  [1, -1].forEach((dir) => {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.58), welcomeMat);
    face.position.z = dir * 0.105;
    if (dir < 0) face.rotation.y = Math.PI;
    welcome.add(face);
  });
  welcome.position.set(0, 10, layout.maxZ + 13);
  group.add(welcome);
  [-7, 7].forEach((x) => cable(x, 11.4, layout.maxZ + 13, TRUSS_LOW));

  // big hanging screens with the event branding (like TV screens in a hall),
  // beside the entrance so they never hide the LED wall down the main aisle
  const screenTex = createHangingScreenTexture(info);
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false });
  const frameMat = new THREE.MeshStandardMaterial({ color: '#15191f', roughness: 0.35, metalness: 0.4 });
  const screens = [-1, 1].map((side) => [side * (layout.maxAbsX + 9), layout.maxZ + 6]);
  screens.forEach(([x, z]) => {
    const sw = 6.4;
    const sh = 3.6;
    const box = new THREE.Group();
    box.add(rbox(sw + 0.3, sh + 0.3, 0.35, 0.05, frameMat));
    [1, -1].forEach((dir) => {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), screenMat);
      face.position.z = dir * 0.18;
      if (dir < 0) face.rotation.y = Math.PI;
      box.add(face);
    });
    box.position.set(x, 9.2, z);
    group.add(box);
    [-sw / 2 + 0.4, sw / 2 - 0.4].forEach((dx) => cable(x + dx, 9.2 + sh / 2 + 0.15, z, TRUSS_LOW));
  });

  // vertical fabric banners above the booth rows
  const lines = ['Meet the brands', info.hallName, 'Live demos & offers', 'Explore every hall'];
  let k = 0;
  for (let z = layout.minZ - 6; z <= layout.maxZ + 4; z += 16) {
    [-1, 1].forEach((side) => {
      const color = k % 2 === 0 ? info.primary : info.accentDeep;
      const banner = new THREE.Mesh(
        new THREE.PlaneGeometry(2.8, 7),
        new THREE.MeshBasicMaterial({
          map: createBannerTexture({ ...info, color, line: lines[k % lines.length] }),
          toneMapped: false,
          side: THREE.DoubleSide,
        })
      );
      const x = side * (layout.maxAbsX + 6);
      banner.position.set(x, 10.8, z);
      group.add(banner);
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(3.0, 0.08, 0.08),
        new THREE.MeshStandardMaterial({ color: '#d1d5db', metalness: 0.6, roughness: 0.3 })
      );
      bar.position.set(x, 14.32, z);
      group.add(bar);
      cable(x, 14.32, z, TRUSS_LOW);
      k += 1;
    });
  }
}

function buildPlazaAndLounges(group, layout, info) {
  const rnd = seeded('plaza');
  const plazaZ = layout.maxZ + 13;
  const white = new THREE.MeshPhysicalMaterial({ color: '#f7f8fa', roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const potMat = new THREE.MeshStandardMaterial({ color: '#eceae6', roughness: 0.6 });
  const foliageMat = new THREE.MeshStandardMaterial({
    map: createFoliageTexture('ficus'),
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.7,
  });

  // floor medallion with the event name
  const medallion = new THREE.Mesh(
    new THREE.CircleGeometry(4.2, 64).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      map: createMedallionTexture(info),
      transparent: true,
      roughness: 0.25,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  medallion.position.set(0, 0.006, plazaZ);
  medallion.renderOrder = 1;
  group.add(medallion);

  // information desk: curved white counter, LED line and a lit sign
  const desk = new THREE.Group();
  const deskShape = new THREE.Shape();
  deskShape.absarc(0, 0, 1.9, Math.PI * 0.15, Math.PI * 0.85, false);
  deskShape.absarc(0, 0, 1.35, Math.PI * 0.85, Math.PI * 0.15, true);
  deskShape.closePath();
  const deskGeo = new THREE.ExtrudeGeometry(deskShape, {
    depth: 1.05,
    bevelEnabled: true,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    curveSegments: 40,
  });
  deskGeo.rotateX(-Math.PI / 2);
  const deskBody = new THREE.Mesh(deskGeo, white);
  deskBody.castShadow = true;
  desk.add(deskBody);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 0.62),
    new THREE.MeshBasicMaterial({ map: createSignTexture('Information', info.primary), toneMapped: false })
  );
  sign.position.set(0, 2.55, 0.35);
  sign.rotation.y = Math.PI;
  desk.add(sign);
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 2.25, 8),
    new THREE.MeshStandardMaterial({ color: '#9ca3af', metalness: 0.8, roughness: 0.3 })
  );
  post.position.set(0, 1.12, 0.3);
  desk.add(post);
  const deskShadow = contactShadow(4.6, 3.2, 0.45);
  deskShadow.position.set(0, 0.004, -0.8);
  desk.add(deskShadow);
  desk.rotation.y = Math.PI;
  desk.position.set(-layout.maxAbsX - 1, 0, plazaZ + 1);
  group.add(desk);

  const plazaLounge = createLounge(white);
  plazaLounge.position.set(layout.maxAbsX + 1, 0, plazaZ + 1);
  group.add(plazaLounge);

  // lounges and palms along the glass walls
  const sideX = layout.halfW - 6;
  for (let z = layout.minZ; z <= layout.maxZ + 0.1; z += 14) {
    [-1, 1].forEach((side) => {
      const lounge = createLounge(white, side < 0 ? '#475569' : '#3f4f63');
      lounge.position.set(side * sideX, 0, z);
      lounge.rotation.y = Math.PI / 2;
      group.add(lounge);
    });
  }
  for (let z = layout.backZ + 9; z < layout.frontZ - 4; z += 9) {
    [-1, 1].forEach((side) => {
      const palm = createPalm(rnd, { height: 1.8 + rnd() * 1.0 });
      palm.position.set(side * (layout.halfW - 1.9), 0, z);
      palm.rotation.y = rnd() * Math.PI;
      group.add(palm);
    });
  }

  // trees around the plaza
  [
    [-layout.maxAbsX - 6, plazaZ - 5],
    [layout.maxAbsX + 6, plazaZ - 5],
    [-layout.maxAbsX - 6, plazaZ + 8],
    [layout.maxAbsX + 6, plazaZ + 8],
    [-5.5, layout.frontZ - 7],
    [5.5, layout.frontZ - 7],
  ].forEach(([x, z]) => {
    const tree = createTree(rnd, foliageMat, potMat);
    tree.position.set(x, 0, z);
    tree.rotation.y = rnd() * Math.PI;
    group.add(tree);
  });
  [
    // on the stage, just behind its front edge
    [-4.2, layout.backZ + 7.1],
    [4.2, layout.backZ + 7.1],
  ].forEach(([x, z]) => {
    const plant = createSnakePlant(rnd);
    plant.scale.setScalar(1.3);
    plant.position.set(x, 0.7, z);
    group.add(plant);
  });
}

function buildLights(group, layout, quality) {
  const hemi = new THREE.HemisphereLight('#ffffff', '#d3d9e0', 1.1);
  hemi.position.set(0, ROOF_Y, 0);
  group.add(hemi);
  const cz = (layout.maxZ + layout.minZ) / 2;
  const span = Math.max(layout.maxAbsX + 9, (layout.maxZ - layout.minZ) / 2 + 9);
  const sun = new THREE.DirectionalLight('#fff4e5', 1.5);
  sun.position.set(16, 42, cz + 18);
  sun.target.position.set(0, 0, cz);
  sun.castShadow = true;
  const size = quality === 'desktop' ? 2048 : 1024;
  sun.shadow.mapSize.set(size, size);
  sun.shadow.camera.left = -span;
  sun.shadow.camera.right = span;
  sun.shadow.camera.top = span;
  sun.shadow.camera.bottom = -span;
  sun.shadow.camera.near = 5;
  sun.shadow.camera.far = 110;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  group.add(sun, sun.target);
}

function buildFloor(group, layout, info, quality) {
  const width = layout.halfW * 2;
  const tex = createFloorTexture();
  tex.repeat.set(width / 12, layout.length / 12);
  const reflective = quality === 'desktop' && typeof window !== 'undefined';
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(width, layout.length),
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.2,
      metalness: 0,
      transparent: reflective,
      opacity: reflective ? 0.88 : 1,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, layout.centerZ);
  floor.receiveShadow = true;
  floor.renderOrder = -1;
  group.add(floor);

  // carpet runner down the main aisle, from the entrance medallion to the stage
  const runnerStart = layout.backZ + 8.2;
  const runnerEnd = layout.maxZ + 8.6;
  const runnerLen = runnerEnd - runnerStart;
  const runnerW = Math.min(5, layout.maxAbsX * 0.6);
  const carpet = createCarpetTexture();
  carpet.repeat.set(runnerW / 2.5, runnerLen / 2.5);
  const runner = new THREE.Mesh(
    new THREE.PlaneGeometry(runnerW, runnerLen),
    new THREE.MeshStandardMaterial({ map: carpet, roughness: 0.95 })
  );
  runner.rotation.x = -Math.PI / 2;
  runner.position.set(0, 0.008, (runnerStart + runnerEnd) / 2);
  runner.receiveShadow = true;
  group.add(runner);
  const edgeMat = new THREE.MeshStandardMaterial({ color: info.primary, roughness: 0.6 });
  [-1, 1].forEach((side) => {
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.14, runnerLen), edgeMat);
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(side * (runnerW / 2 + 0.07), 0.009, (runnerStart + runnerEnd) / 2);
    group.add(edge);
  });

  if (reflective) {
    // a real mirror image of the hall under the polished floor
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const mirror = new Reflector(new THREE.PlaneGeometry(width, layout.length), {
      clipBias: 0.003,
      textureWidth: Math.round((window.innerWidth || 1280) * dpr * 0.5),
      textureHeight: Math.round((window.innerHeight || 800) * dpr * 0.5),
      color: 0x8a8a8a,
    });
    mirror.rotation.x = -Math.PI / 2;
    // a little below the floor so the two never flicker against each other far away
    mirror.position.set(0, -0.02, layout.centerZ);
    group.add(mirror);
  }
}

// Where the hall's furniture stands, so visitors can walk around it.
// Circles and boxes on the floor (x/z in metres), plus the open walking area.
// Keep in step with buildPlazaAndLounges and buildLedWall.
export function getHallObstacles(layout) {
  const plazaZ = layout.maxZ + 13;
  const circles = [
    { x: -layout.maxAbsX - 1, z: plazaZ + 1, r: 2.4 }, // information desk
    { x: layout.maxAbsX + 1, z: plazaZ + 1, r: 2.9 }, // plaza lounge
  ];
  for (let z = layout.minZ; z <= layout.maxZ + 0.1; z += 14) {
    [-1, 1].forEach((side) => circles.push({ x: side * (layout.halfW - 6), z, r: 2.9 }));
  }
  for (let z = layout.backZ + 9; z < layout.frontZ - 4; z += 9) {
    [-1, 1].forEach((side) => circles.push({ x: side * (layout.halfW - 1.9), z, r: 0.8 }));
  }
  [
    [-layout.maxAbsX - 6, plazaZ - 5],
    [layout.maxAbsX + 6, plazaZ - 5],
    [-layout.maxAbsX - 6, plazaZ + 8],
    [layout.maxAbsX + 6, plazaZ + 8],
    [-5.5, layout.frontZ - 7],
    [5.5, layout.frontZ - 7],
  ].forEach(([x, z]) => circles.push({ x, z, r: 1.1 }));
  const ledW = Math.min(30, layout.halfW * 1.05);
  const boxes = [{ x0: -(ledW + 6) / 2, x1: (ledW + 6) / 2, z0: layout.backZ, z1: layout.backZ + 8 }]; // stage
  const bounds = {
    x0: -layout.halfW + 2.5,
    x1: layout.halfW - 2.5,
    z0: layout.backZ + 9.5,
    z1: layout.frontZ - 4,
  };
  return { circles, boxes, bounds, plazaZ };
}

export function buildModernHall(scene, hall = {}, { stalls = [], event = {}, quality = 'desktop' } = {}) {
  const layout = getModernHallLayout(stalls);
  const brand = resolveBrand(event);
  const info = {
    eventName: event?.name || 'Virtual Expo',
    tagline: event?.tagline || 'Explore every hall and stall in 3D',
    dates: event?.dates || '',
    hallName: hall?.name || 'Exhibition Hall',
    primary: brand.primaryColor,
    accent: brand.accentColor,
    accentDeep: mixHex(brand.primaryColor, -0.35),
    logoUrl: brand.logoUrl,
    exhibitors: stalls.filter((s) => s.status !== 'available').map((s) => s.name).slice(0, 12),
  };

  const group = new THREE.Group();
  group.name = 'modern-hall';
  buildLights(group, layout, quality);
  buildFloor(group, layout, info, quality);
  buildWalls(group, layout, info);
  buildRoof(group, layout);
  buildSpaceFrame(group, layout);
  buildLedWall(group, layout, info);
  buildHangingSigns(group, layout, info);
  buildPlazaAndLounges(group, layout, info);
  scene.add(group);
  return layout;
}

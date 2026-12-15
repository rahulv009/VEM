import * as THREE from 'three';
import { mixHex, readableTextOn } from '../theme/brand';
import {
  contactShadow,
  makeCanvas,
  rbox,
  rod,
  roundRectPath,
  seeded,
  setFont,
  softGlow,
  toTexture,
  wrapLines,
} from './boothKit';
import { createHeroDisplay } from './heroProducts';

export { contactShadow, makeCanvas, rbox, seeded, setFont, softGlow, toTexture, wrapLines } from './boothKit';

// Realistic, modern trade-show booth (the look of real expo stands):
// curved backlit fabric graphic wall with a lit brand header, a tall lit brand
// tower, a printed ring sign hanging over the stand, glossy reception counter with
// a lit logo panel, wall-mounted TV, glass product shelves, a touchscreen kiosk, a
// brochure stand, a real-size hero product on a lit plinth and a plant, on a wooden
// platform with LED edges. Footprint is about 6.8 m × 4.1 m (front faces +z).

const FONT = 'Inter, "Helvetica Neue", Arial, sans-serif';

// ---------- printed graphics ----------

// Big backlit fabric print for the curved back wall (brand colours, flowing light
// ribbons, the brand name and a short line on the left; the right side stays calm
// because the TV and the shelves sit in front of it).
function createWallGraphic({ name, category, tagline, accent, available }) {
  const W = 2048;
  const H = 1004;
  const [canvas, ctx] = makeCanvas(W, H, boothTexScale());
  const rnd = seeded(`${name}-wall`);
  const deep = mixHex(accent, -0.72);
  const mid = mixHex(accent, -0.3);

  const base = ctx.createLinearGradient(0, H, W, 0);
  base.addColorStop(0, deep);
  base.addColorStop(0.45, mid);
  base.addColorStop(1, accent);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);

  softGlow(ctx, W * 0.8, H * 0.12, W * 0.55, 'rgba(255,255,255,0.32)');
  softGlow(ctx, W * 0.55, H * 0.95, W * 0.4, 'rgba(255,255,255,0.12)');

  // layered flowing ribbons
  for (let i = 0; i < 7; i += 1) {
    const y0 = H * (0.5 + i * 0.065) + (rnd() - 0.5) * 30;
    const amp = 70 + rnd() * 110;
    ctx.beginPath();
    ctx.moveTo(0, y0 + amp * 0.4);
    ctx.bezierCurveTo(W * 0.32, y0 - amp, W * 0.62, y0 + amp, W, y0 - amp * 0.7);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, y0 - amp, 0, H);
    g.addColorStop(0, `rgba(255,255,255,${0.07 + i * 0.012})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fill();
  }
  // fine bright lines that follow the ribbons
  for (let i = 0; i < 9; i += 1) {
    const y0 = H * (0.42 + i * 0.05) + (rnd() - 0.5) * 40;
    const amp = 80 + rnd() * 120;
    ctx.strokeStyle = `rgba(255,255,255,${0.12 + rnd() * 0.22})`;
    ctx.lineWidth = 1.5 + rnd() * 2.5;
    ctx.beginPath();
    ctx.moveTo(W * 0.18, y0 + amp * 0.3);
    ctx.bezierCurveTo(W * 0.42, y0 - amp, W * 0.68, y0 + amp, W, y0 - amp * 0.6);
    ctx.stroke();
  }
  // halftone dot field, upper right
  for (let yy = 40; yy < H * 0.45; yy += 26) {
    for (let xx = W * 0.6; xx < W - 30; xx += 26) {
      const fade = (1 - yy / (H * 0.45)) * ((xx - W * 0.6) / (W * 0.4));
      const r = 1 + fade * 5;
      ctx.fillStyle = `rgba(255,255,255,${0.08 + fade * 0.22})`;
      ctx.beginPath();
      ctx.arc(xx, yy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // darken behind the text so it reads well
  const shade = ctx.createLinearGradient(0, 0, W * 0.58, 0);
  shade.addColorStop(0, 'rgba(0,0,0,0.42)');
  shade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  const left = 190;
  const maxW = W * 0.36;
  ctx.textBaseline = 'alphabetic';

  const cat = (category || '').toUpperCase();
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  setFont(ctx, cat, maxW, 40, '700');
  if ('letterSpacing' in ctx) ctx.letterSpacing = '4px';
  ctx.fillText(cat, left, 250);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

  ctx.fillStyle = '#ffffff';
  const nameSize = setFont(ctx, name, maxW, 200, '800');
  ctx.fillText(name, left - 6, 250 + nameSize * 0.98);

  const ruleY = 250 + nameSize * 0.98 + 48;
  ctx.fillStyle = mixHex(accent, 0.55);
  ctx.fillRect(left, ruleY, 170, 10);

  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.font = `500 42px ${FONT}`;
  wrapLines(ctx, available ? 'This booth is available. Book it from the Exhibitor Portal.' : tagline, W * 0.43, 2).forEach(
    (line, i) => ctx.fillText(line, left, ruleY + 90 + i * 58)
  );

  return toTexture(canvas);
}

// Front-lit header band on top of the wall: the brand name, big and clean.
function createHeaderGraphic({ name, accent, available }) {
  const W = 2400;
  const H = 230;
  const [canvas, ctx] = makeCanvas(W, H, boothTexScale());
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(1, '#eef1f5');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = mixHex(accent, -0.2);
  const size = setFont(ctx, name, W * 0.5, 150, '800');
  ctx.fillText(name, W / 2, H / 2 + 6);
  const textW = ctx.measureText(name).width;

  // brand mark either side of the name
  ctx.fillStyle = accent;
  const barW = 90;
  const barH = Math.max(10, size * 0.09);
  ctx.fillRect(W / 2 - textW / 2 - 60 - barW, H / 2 - barH / 2, barW, barH);
  ctx.fillRect(W / 2 + textW / 2 + 60, H / 2 - barH / 2, barW, barH);

  if (available) {
    ctx.fillStyle = '#64748b';
    ctx.font = `600 34px ${FONT}`;
    ctx.fillText('AVAILABLE BOOTH', W / 2, H - 34);
  }
  return toTexture(canvas);
}

function createCounterPanel({ name, accent }) {
  const W = 1024;
  const H = 360;
  const [canvas, ctx] = makeCanvas(W, H, boothTexScale());
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, mixHex(accent, -0.45));
  g.addColorStop(1, mixHex(accent, 0.05));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  softGlow(ctx, W * 0.7, H * 0.2, W * 0.6, 'rgba(255,255,255,0.22)');
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(W * 0.3, H * (0.7 + i * 0.08));
    ctx.bezierCurveTo(W * 0.5, H * (0.4 + i * 0.08), W * 0.75, H * (0.95 + i * 0.05), W, H * (0.55 + i * 0.08));
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  setFont(ctx, name, W - 180, 140, '800');
  ctx.fillText(name, W / 2, H / 2 + 4);
  return toTexture(canvas);
}

function createTvSlide({ name, offerings, accent }) {
  const W = 1280;
  const H = 720;
  const [canvas, ctx] = makeCanvas(W, H, boothTexScale());
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#0b1220');
  g.addColorStop(1, mixHex(accent, -0.45));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * 0.8, H * 0.3, 20, W * 0.8, H * 0.3, 520);
  glow.addColorStop(0, `${accent}aa`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = accent;
  roundRectPath(ctx, 80, 80, 210, 54, 27);
  ctx.fill();
  ctx.fillStyle = readableTextOn(accent);
  ctx.font = `700 28px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('NOW SHOWING', 104, 108);

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffffff';
  setFont(ctx, name, W - 160, 110, '800');
  ctx.fillText(name, 80, 270);

  ctx.font = `500 44px ${FONT}`;
  (offerings || []).slice(0, 3).forEach((item, i) => {
    ctx.fillStyle = accent;
    ctx.fillRect(84, 352 + i * 84, 14, 14);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    const text = wrapLines(ctx, item, W - 260, 1)[0] || '';
    ctx.fillText(text, 122, 368 + i * 84);
  });

  // fake video progress bar
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(80, H - 70, W - 160, 8);
  ctx.fillStyle = accent;
  ctx.fillRect(80, H - 70, (W - 160) * 0.42, 8);
  return toTexture(canvas);
}

// The oak texture is the same for every booth: paint it once and share it.
let woodTextureCache = null;
export function createWoodTexture() {
  if (!woodTextureCache) woodTextureCache = paintWoodTexture();
  return woodTextureCache;
}

function paintWoodTexture() {
  const W = 1024;
  const H = 1024;
  const [canvas, ctx] = makeCanvas(W, H);
  const rnd = seeded('oak-floor');
  const plankH = 128;
  for (let y = 0; y < H; y += plankH) {
    let x = -Math.floor(rnd() * 600);
    while (x < W) {
      const len = 500 + rnd() * 500;
      const tone = 0.9 + rnd() * 0.18;
      const base = [205, 170, 128].map((c) => Math.min(255, Math.round(c * tone)));
      ctx.fillStyle = `rgb(${base.join(',')})`;
      ctx.fillRect(x, y, len, plankH);
      for (let i = 0; i < 26; i += 1) {
        const gy = y + rnd() * plankH;
        ctx.strokeStyle = `rgba(110,72,38,${0.05 + rnd() * 0.08})`;
        ctx.lineWidth = 1 + rnd() * 2;
        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.bezierCurveTo(x + len * 0.3, gy + (rnd() - 0.5) * 10, x + len * 0.7, gy + (rnd() - 0.5) * 10, x + len, gy);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(70,45,22,0.45)';
      ctx.fillRect(x, y, 2, plankH);
      x += len;
    }
    ctx.fillStyle = 'rgba(70,45,22,0.5)';
    ctx.fillRect(0, y, W, 2);
  }
  const tex = toTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.4, 1.7);
  return tex;
}

// ---------- products & props ----------

function createBicycle(frameColor) {
  const bike = new THREE.Group();
  const frameMat = new THREE.MeshPhysicalMaterial({
    color: frameColor,
    metalness: 0.35,
    roughness: 0.25,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  });
  const tyreMat = new THREE.MeshStandardMaterial({ color: '#16181c', roughness: 0.85 });
  const alloyMat = new THREE.MeshStandardMaterial({ color: '#d7dbe0', metalness: 1, roughness: 0.25 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#23262b', metalness: 0.5, roughness: 0.4 });

  const R = 0.34; // 700c road wheel
  const rear = new THREE.Vector3(-0.5, R, 0);
  const front = new THREE.Vector3(0.5, R, 0);
  const bb = new THREE.Vector3(-0.02, 0.28, 0);
  const seatTop = new THREE.Vector3(-0.17, 0.86, 0);
  const headTop = new THREE.Vector3(0.36, 0.86, 0);
  const headLow = new THREE.Vector3(0.41, 0.7, 0);

  [rear, front].forEach((axle) => {
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(R - 0.014, 0.016, 12, 64), tyreMat);
    tyre.position.copy(axle);
    tyre.castShadow = true;
    bike.add(tyre);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(R - 0.04, 0.012, 8, 64), alloyMat);
    rim.scale.z = 1.4;
    rim.position.copy(axle);
    bike.add(rim);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.1, 12), alloyMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.copy(axle);
    bike.add(hub);

    // thin wire spokes (cheap line segments that read as real spokes)
    const pts = [];
    for (let i = 0; i < 24; i += 1) {
      const a = (i / 24) * Math.PI * 2;
      const side = i % 2 === 0 ? 0.045 : -0.045;
      pts.push(axle.x, axle.y, side, axle.x + Math.cos(a) * (R - 0.05), axle.y + Math.sin(a) * (R - 0.05), 0);
    }
    const spokeGeo = new THREE.BufferGeometry();
    spokeGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    bike.add(new THREE.LineSegments(spokeGeo, new THREE.LineBasicMaterial({ color: '#c8ccd2' })));
  });

  // main triangle
  bike.add(rod(bb, headLow, 0.022, frameMat));
  bike.add(rod(seatTop, headTop, 0.017, frameMat));
  bike.add(rod(bb, seatTop, 0.017, frameMat));
  bike.add(rod(headLow, headTop, 0.024, frameMat));
  // stays
  [-0.055, 0.055].forEach((z) => {
    const r = rear.clone().setZ(z);
    bike.add(rod(bb.clone().setZ(z * 0.6), r, 0.011, frameMat));
    bike.add(rod(seatTop.clone().add(new THREE.Vector3(0.02, -0.04, z * 0.3)), r, 0.01, frameMat));
    // fork blades
    bike.add(rod(headLow.clone().setZ(z * 0.5), front.clone().setZ(z), 0.011, frameMat));
  });

  // seatpost + saddle
  const postTop = new THREE.Vector3(-0.22, 1.0, 0);
  bike.add(rod(seatTop, postTop, 0.012, alloyMat));
  const saddle = rbox(0.27, 0.045, 0.13, 0.02, darkMat);
  saddle.scale.z = 0.9;
  saddle.position.set(-0.22, 1.025, 0);
  bike.add(saddle);

  // stem + flat handlebar + grips
  const stemTop = new THREE.Vector3(0.43, 0.98, 0);
  bike.add(rod(headTop, stemTop, 0.014, darkMat));
  const bar = rod(new THREE.Vector3(0.45, 0.99, -0.3), new THREE.Vector3(0.45, 0.99, 0.3), 0.012, darkMat);
  bike.add(bar);
  [-0.27, 0.27].forEach((z) => {
    bike.add(rod(new THREE.Vector3(0.45, 0.99, z - 0.04), new THREE.Vector3(0.45, 0.99, z + 0.04), 0.017, tyreMat));
  });

  // crankset + pedals
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.008, 8, 40), alloyMat);
  ring.position.set(bb.x, bb.y, 0.07);
  bike.add(ring);
  const crankA = rod(new THREE.Vector3(bb.x, bb.y, 0.085), new THREE.Vector3(bb.x + 0.1, bb.y - 0.13, 0.085), 0.012, alloyMat);
  const crankB = rod(new THREE.Vector3(bb.x, bb.y, -0.085), new THREE.Vector3(bb.x - 0.1, bb.y + 0.13, -0.085), 0.012, alloyMat);
  bike.add(crankA, crankB);
  const pedalA = rbox(0.1, 0.02, 0.07, 0.008, darkMat);
  pedalA.position.set(bb.x + 0.1, bb.y - 0.13, 0.12);
  const pedalB = rbox(0.1, 0.02, 0.07, 0.008, darkMat);
  pedalB.position.set(bb.x - 0.1, bb.y + 0.13, -0.12);
  bike.add(pedalA, pedalB);

  // chain (thin loop between chainring and rear hub)
  bike.add(rod(new THREE.Vector3(bb.x, bb.y + 0.09, 0.07), new THREE.Vector3(rear.x, rear.y + 0.04, 0.07), 0.004, darkMat, 6));
  bike.add(rod(new THREE.Vector3(bb.x, bb.y - 0.09, 0.07), new THREE.Vector3(rear.x, rear.y - 0.04, 0.07), 0.004, darkMat, 6));

  bike.traverse((c) => {
    if (c.isMesh) c.castShadow = true;
  });
  return bike;
}

function createShelfProducts(accent, rnd, shelfWidth) {
  const group = new THREE.Group();
  const accentGloss = new THREE.MeshPhysicalMaterial({ color: accent, roughness: 0.3, clearcoat: 0.8 });
  const white = new THREE.MeshStandardMaterial({ color: '#f4f5f7', roughness: 0.4 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1f2329', roughness: 0.5 });
  const boxMats = [accentGloss, white, dark];

  let x = -shelfWidth / 2 + 0.12;
  while (x < shelfWidth / 2 - 0.12) {
    const kind = Math.floor(rnd() * 3);
    if (kind === 0) {
      // sports bottle
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.038, 0.2, 18), rnd() > 0.5 ? accentGloss : white);
      bottle.position.set(x, 0.1, 0);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.04, 14), dark);
      cap.position.set(x, 0.22, 0);
      group.add(bottle, cap);
      x += 0.11;
    } else if (kind === 1) {
      // helmet
      const helmet = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
        rnd() > 0.4 ? accentGloss : white
      );
      helmet.scale.set(1.15, 0.9, 0.95);
      helmet.position.set(x + 0.04, 0.005, 0);
      group.add(helmet);
      x += 0.25;
    } else {
      // product box
      const w = 0.16 + rnd() * 0.08;
      const h = 0.12 + rnd() * 0.12;
      const box = rbox(w, h, 0.22, 0.006, boxMats[Math.floor(rnd() * boxMats.length)]);
      box.position.set(x + w / 2 - 0.05, h / 2, 0);
      group.add(box);
      x += w + 0.05;
    }
  }
  group.traverse((c) => {
    if (c.isMesh) c.castShadow = true;
  });
  return group;
}

export function createSnakePlant(rnd) {
  const plant = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: '#efeae3', roughness: 0.55 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.18, 0.52, 32), potMat);
  pot.position.y = 0.26;
  pot.castShadow = true;
  plant.add(pot);
  const soil = new THREE.Mesh(
    new THREE.CircleGeometry(0.21, 24),
    new THREE.MeshStandardMaterial({ color: '#3a2a1e', roughness: 1 })
  );
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.5;
  plant.add(soil);

  const leafMats = ['#2f6b3a', '#3d7f47', '#27582f'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, side: THREE.DoubleSide }));
  for (let i = 0; i < 22; i += 1) {
    const h = 0.55 + rnd() * 0.65;
    const leafShape = new THREE.Shape();
    const w = 0.035 + rnd() * 0.025;
    leafShape.moveTo(-w, 0);
    leafShape.quadraticCurveTo(-w * 1.3, h * 0.6, 0, h);
    leafShape.quadraticCurveTo(w * 1.3, h * 0.6, w, 0);
    leafShape.lineTo(-w, 0);
    const leaf = new THREE.Mesh(new THREE.ShapeGeometry(leafShape, 6), leafMats[i % 3]);
    const a = rnd() * Math.PI * 2;
    const rr = rnd() * 0.12;
    leaf.position.set(Math.cos(a) * rr, 0.48, Math.sin(a) * rr);
    leaf.rotation.y = rnd() * Math.PI;
    leaf.rotation.z = (rnd() - 0.5) * 0.45;
    leaf.rotation.x = (rnd() - 0.5) * 0.3;
    leaf.castShadow = true;
    plant.add(leaf);
  }
  return plant;
}

function createFlyerTexture(accent, name) {
  const [canvas, ctx] = makeCanvas(256, 360);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 360);
  const g = ctx.createLinearGradient(0, 0, 256, 210);
  g.addColorStop(0, mixHex(accent, -0.45));
  g.addColorStop(1, accent);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 210);
  softGlow(ctx, 210, 30, 170, 'rgba(255,255,255,0.35)');
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'alphabetic';
  setFont(ctx, name, 212, 44, '800');
  ctx.fillText(name, 22, 180);
  ctx.fillStyle = '#cbd5e1';
  for (let i = 0; i < 4; i += 1) ctx.fillRect(22, 238 + i * 26, 140 + (i % 2) * 60, 10);
  return toTexture(canvas);
}

function createBrochureStand(flyerMat, aluminium) {
  const stand = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.02, 36), aluminium);
  base.position.y = 0.01;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.0, 12), aluminium);
  pole.position.y = 0.5;
  stand.add(base, pole);

  const holder = new THREE.Group();
  const board = rbox(0.44, 0.6, 0.02, 0.008, aluminium);
  holder.add(board);
  [
    [-0.105, 0.14],
    [0.105, 0.14],
    [-0.105, -0.14],
    [0.105, -0.14],
  ].forEach(([x, y]) => {
    const flyer = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.24), flyerMat);
    flyer.position.set(x, y, 0.014);
    holder.add(flyer);
  });
  holder.position.y = 1.28;
  holder.rotation.x = -0.2;
  stand.add(holder);
  stand.traverse((c) => {
    if (c.isMesh) c.castShadow = true;
  });
  return stand;
}

// ---------- curved wall helpers ----------
// The back wall is part of a big circle whose centre is in front of the booth, so it
// gently wraps around the visitor, like a real tension-fabric expo wall.
const WALL_R = 6.5; // radius of the wall's front face
const WALL_THETA = 5.6 / WALL_R; // 5.6 m wide, measured along the curve
const WALL_MID_Z = -2.1; // z of the wall face at its middle
const WALL_CENTER_Z = WALL_MID_Z + WALL_R;
const FLOOR_Y = 0.08; // top of the booth platform

function arcPoint(r, phi) {
  return { x: r * Math.sin(phi), z: WALL_CENTER_Z - r * Math.cos(phi) };
}

export function curvedSlab(rIn, rOut, y0, h, material) {
  // The rounded edge (bevel) grows the shape outwards, so build it that much
  // smaller: the finished faces then sit exactly at rIn / rOut and y0 .. y0 + h.
  const bevel = 0.012;
  const a0 = Math.PI / 2 - WALL_THETA / 2;
  const a1 = Math.PI / 2 + WALL_THETA / 2;
  const shape = new THREE.Shape();
  shape.absarc(0, -WALL_CENTER_Z, rOut - bevel, a0, a1, false);
  shape.absarc(0, -WALL_CENTER_Z, rIn + bevel, a1, a0, true);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: h - bevel * 2,
    curveSegments: 72,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y0 + bevel, 0);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// A print that follows the wall's curve, facing the visitor.
export function curvedPrint(r, yCenter, h, texture, widthScale = 0.985) {
  texture.repeat.x = -1; // the inside of a cylinder reads mirrored: flip it back
  texture.offset.x = 1;
  const theta = WALL_THETA * widthScale;
  const geo = new THREE.CylinderGeometry(r, r, h, 96, 1, true, Math.PI - theta / 2, theta);
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, side: THREE.BackSide })
  );
  mesh.position.set(0, yCenter, WALL_CENTER_Z);
  return mesh;
}

export function arcTube(r, y, radius, material, widthScale = 1) {
  const theta = WALL_THETA * widthScale;
  const pts = [];
  for (let i = 0; i <= 48; i += 1) {
    const p = arcPoint(r, -theta / 2 + (theta * i) / 48);
    pts.push(new THREE.Vector3(p.x, y, p.z));
  }
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, radius, 6, false), material);
}

// Coloured light that a backlit wall spills onto the floor in front of it.
function wallFloorGlow(color, reach = 1.5, strength = 0.5) {
  const inner = WALL_R - reach;
  const geo = new THREE.RingGeometry(inner, WALL_R - 0.01, 64, 6, Math.PI / 2 - WALL_THETA / 2, WALL_THETA);
  const pos = geo.attributes.position;
  const tint = new THREE.Color(color);
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    const t = Math.max(0, (Math.hypot(pos.getX(i), pos.getY(i)) - inner) / reach); // 0 far .. 1 at the wall
    const k = t * t * strength;
    colors[i * 3] = tint.r * k;
    colors[i * 3 + 1] = tint.g * k;
    colors[i * 3 + 2] = tint.b * k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    })
  );
  mesh.position.set(0, FLOOR_Y + 0.004, WALL_CENTER_Z);
  return mesh;
}

// ---------- modern stand features: hanging ring sign, brand tower, kiosk ----------

const HALL_TRUSS_Y = 15.4; // underside of the hall's roof truss (see modernHall.js)

function isTouchDevice() {
  return (
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(pointer: coarse)').matches || (navigator.maxTouchPoints || 0) > 0)
  );
}

// Phones get the big booth prints at half resolution: still sharp on a small
// screen, and a quarter of the GPU memory for a hall full of stands.
function boothTexScale() {
  return isTouchDevice() ? 0.5 : 1;
}

// Printed fabric for the ring sign that hangs over the stand: the brand name
// three times around, so it reads from every direction in the hall.
function createRingSignTexture({ name, accent }) {
  const W = 2048;
  const H = 176;
  const [canvas, ctx] = makeCanvas(W, H, boothTexScale());
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mixHex(accent, 0.1));
  g.addColorStop(1, mixHex(accent, -0.2));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillRect(0, 0, W, 7);
  ctx.fillRect(0, H - 7, W, 7);
  const ink = readableTextOn(accent);
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const text = String(name || '').toUpperCase();
  const seg = W / 3;
  setFont(ctx, text, seg - 170, 104, '800');
  for (let i = 0; i < 3; i += 1) {
    ctx.fillText(text, seg * (i + 0.5), H / 2 + 5);
    ctx.beginPath();
    ctx.arc(seg * (i + 1), H / 2, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTexture(canvas);
}

const SIGN_Y = 5.3; // height of the ring sign's centre above the hall floor

function createRingSign({ name, accent }, aluminium) {
  const R = 1.7;
  const H = 0.85;
  const sign = new THREE.Group();
  const fabric = createRingSignTexture({ name, accent });
  const outer = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R, H, 96, 1, true),
    // gently backlit fabric: the print glows a little by itself
    new THREE.MeshStandardMaterial({
      map: fabric,
      emissive: '#ffffff',
      emissiveMap: fabric,
      emissiveIntensity: 0.35,
      roughness: 0.8,
    })
  );
  sign.add(outer);
  const inner = new THREE.Mesh(
    new THREE.CylinderGeometry(R - 0.015, R - 0.015, H, 96, 1, true),
    new THREE.MeshStandardMaterial({ color: mixHex(accent, -0.35), roughness: 0.85, side: THREE.BackSide })
  );
  sign.add(inner);
  [H / 2, -H / 2].forEach((y) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.022, 8, 120), aluminium);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = y;
    sign.add(rim);
  });
  // three thin steel cables up to the roof truss
  const cableMat = new THREE.MeshBasicMaterial({ color: '#59616b' });
  const cableLen = HALL_TRUSS_Y - (SIGN_Y + H / 2);
  [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach((a) => {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, cableLen, 4), cableMat);
    cable.position.set(Math.sin(a) * R, H / 2 + cableLen / 2, Math.cos(a) * R);
    sign.add(cable);
  });
  return sign;
}

// Vertical lit panel for the brand tower: the name runs bottom-to-top.
function createTowerGraphic({ name, accent }) {
  const W = 256;
  const H = 2048;
  const [canvas, ctx] = makeCanvas(W, H, boothTexScale());
  const g = ctx.createLinearGradient(0, H, 0, 0);
  g.addColorStop(0, mixHex(accent, -0.6));
  g.addColorStop(0.6, mixHex(accent, -0.15));
  g.addColorStop(1, accent);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  softGlow(ctx, W * 0.5, H * 0.08, W * 1.4, 'rgba(255,255,255,0.28)');
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, H * (0.72 + i * 0.045));
    ctx.bezierCurveTo(W * 0.4, H * (0.66 + i * 0.045), W * 0.7, H * (0.8 + i * 0.04), W, H * (0.7 + i * 0.045));
    ctx.stroke();
  }
  // brand initial in a white tile at the top
  ctx.fillStyle = '#ffffff';
  roundRectPath(ctx, 40, 52, W - 80, W - 80, 28);
  ctx.fill();
  ctx.fillStyle = mixHex(accent, -0.15);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 120px ${FONT}`;
  ctx.fillText(String(name || '?').trim().charAt(0).toUpperCase(), W / 2, 52 + (W - 80) / 2 + 6);
  // the name, vertical
  ctx.save();
  ctx.translate(W / 2, H * 0.6);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = readableTextOn(accent);
  setFont(ctx, String(name || '').toUpperCase(), H * 0.62, 132, '800');
  ctx.fillText(String(name || '').toUpperCase(), 0, 6);
  ctx.restore();
  return toTexture(canvas);
}

function createBrandTower({ name, accent }, glossWhite, accentLed) {
  const TW = 0.56;
  const TH = 3.55;
  const tower = new THREE.Group();
  const body = rbox(TW, TH, TW, 0.04, glossWhite);
  body.position.y = TH / 2;
  tower.add(body);
  const panelMat = new THREE.MeshBasicMaterial({ map: createTowerGraphic({ name, accent }), toneMapped: false });
  const panelH = TH - 0.3;
  // front (+z), left (-x) and right (+x) faces
  [
    [0, TW / 2 + 0.002, 0],
    [-TW / 2 - 0.002, 0, -Math.PI / 2],
    [TW / 2 + 0.002, 0, Math.PI / 2],
  ].forEach(([x, z, ry]) => {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(TW - 0.1, panelH), panelMat);
    panel.position.set(x, TH / 2 + 0.05, z);
    panel.rotation.y = ry;
    tower.add(panel);
  });
  // thin LED lines on the four vertical edges and a lit crown
  [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ].forEach(([sx, sz]) => {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.014, TH - 0.12, 0.014), accentLed);
    edge.position.set(sx * (TW / 2 + 0.002), TH / 2, sz * (TW / 2 + 0.002));
    tower.add(edge);
  });
  const crown = new THREE.Mesh(new THREE.BoxGeometry(TW + 0.01, 0.025, TW + 0.01), accentLed);
  crown.position.y = TH - 0.06;
  tower.add(crown);
  const shadow = contactShadow(1.0, 1.0, 0.5);
  shadow.position.y = 0.003;
  tower.add(shadow);
  return tower;
}

// Touchscreen kiosk content: brand header, a big button, product tiles and a QR block.
function createKioskScreen({ name, accent, offerings, available }) {
  const W = 512;
  const H = 900;
  const [canvas, ctx] = makeCanvas(W, H, boothTexScale());
  const rnd = seeded(`${name}-kiosk`);
  ctx.fillStyle = '#f4f6f9';
  ctx.fillRect(0, 0, W, H);
  const head = ctx.createLinearGradient(0, 0, W, 190);
  head.addColorStop(0, mixHex(accent, -0.45));
  head.addColorStop(1, accent);
  ctx.fillStyle = head;
  ctx.fillRect(0, 0, W, 190);
  softGlow(ctx, W * 0.85, 20, 260, 'rgba(255,255,255,0.3)');
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `600 26px ${FONT}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('WELCOME TO', 36, 70);
  ctx.fillStyle = '#ffffff';
  setFont(ctx, name, W - 72, 72, '800');
  ctx.fillText(name, 34, 146);

  ctx.fillStyle = accent;
  roundRectPath(ctx, 36, 222, W - 72, 92, 46);
  ctx.fill();
  ctx.fillStyle = readableTextOn(accent);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 34px ${FONT}`;
  ctx.fillText(available ? 'Book this stand' : 'Touch to explore', W / 2, 270);
  ctx.textAlign = 'left';

  const items = (offerings && offerings.length ? offerings : ['Products', 'Offers', 'Demos', 'Contact']).slice(0, 4);
  items.forEach((item, i) => {
    const x = 36 + (i % 2) * ((W - 72) / 2 + 8);
    const y = 346 + Math.floor(i / 2) * 196;
    const w = (W - 72) / 2 - 8;
    ctx.fillStyle = '#ffffff';
    roundRectPath(ctx, x, y, w, 180, 22);
    ctx.fill();
    ctx.fillStyle = mixHex(accent, 0.75);
    roundRectPath(ctx, x + 18, y + 18, 64, 64, 18);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(x + 50, y + 50, 14 + rnd() * 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1f2937';
    ctx.font = `700 22px ${FONT}`;
    ctx.textBaseline = 'alphabetic';
    wrapLines(ctx, item, w - 36, 2).forEach((line, li) => ctx.fillText(line, x + 18, y + 120 + li * 28));
  });

  // QR-style block + caption
  const qx = 36;
  const qy = 752;
  ctx.fillStyle = '#ffffff';
  roundRectPath(ctx, qx, qy, 120, 120, 14);
  ctx.fill();
  ctx.fillStyle = '#111827';
  for (let yy = 0; yy < 9; yy += 1) {
    for (let xx = 0; xx < 9; xx += 1) {
      const corner = (xx < 3 && yy < 3) || (xx > 5 && yy < 3) || (xx < 3 && yy > 5);
      if (corner || rnd() > 0.55) ctx.fillRect(qx + 12 + xx * 10.7, qy + 12 + yy * 10.7, 10, 10);
    }
  }
  ctx.fillStyle = '#334155';
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText('Scan to save', qx + 142, qy + 52);
  ctx.fillStyle = '#64748b';
  ctx.font = `500 20px ${FONT}`;
  ctx.fillText('brochures & offers', qx + 142, qy + 84);
  return toTexture(canvas);
}

function createKiosk(info, glossWhite, aluminium, blackGloss, accentLed) {
  const kiosk = new THREE.Group();
  const base = rbox(0.56, 0.03, 0.4, 0.012, aluminium);
  base.position.y = 0.015;
  kiosk.add(base);
  const body = rbox(0.62, 1.74, 0.08, 0.03, glossWhite);
  body.position.y = 0.03 + 0.87;
  kiosk.add(body);
  const bezel = rbox(0.56, 0.98, 0.012, 0.01, blackGloss);
  bezel.position.set(0, 1.22, 0.044);
  kiosk.add(bezel);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.52, 0.915),
    new THREE.MeshBasicMaterial({ map: createKioskScreen(info), toneMapped: false })
  );
  screen.position.set(0, 1.22, 0.0512);
  kiosk.add(screen);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.004), accentLed);
  strip.position.set(0, 0.42, 0.042);
  kiosk.add(strip);
  const shadow = contactShadow(0.9, 0.7, 0.5);
  shadow.position.y = 0.003;
  kiosk.add(shadow);
  return kiosk;
}

// ---------- the booth ----------

const PLATFORM_W = 6.8;
const PLATFORM_D = 4.1;
const PLATFORM_Z = -0.35;

export function buildPremiumBooth(stall, index = 0) {
  const booth = new THREE.Group();
  const accent = stall.accentHex || '#2563eb';
  const available = stall.status === 'available';
  const rnd = seeded(`${stall.name}-${index}`);
  const category = available ? `Available • ₹${Number(stall.price || 5000).toLocaleString('en-IN')}` : stall.category || '';
  const tagline =
    stall.tagline || stall.overview || (stall.offerings || []).slice(0, 2).join(' • ') || `Welcome to ${stall.name}`;

  const glossWhite = new THREE.MeshPhysicalMaterial({
    color: '#f7f8fa',
    roughness: 0.22,
    clearcoat: 0.7,
    clearcoatRoughness: 0.15,
  });
  const aluminium = new THREE.MeshStandardMaterial({ color: '#c3c8cf', metalness: 1, roughness: 0.3 });
  const blackGloss = new THREE.MeshStandardMaterial({ color: '#0d0f12', roughness: 0.25, metalness: 0.3 });
  const woodTex = createWoodTexture();
  woodTex.repeat.set(2.4 * (PLATFORM_W / 6), 1.7); // same for every booth (shared texture)
  const wood = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.42 });
  const glass = new THREE.MeshStandardMaterial({
    color: '#dfeef5',
    transparent: true,
    opacity: 0.28,
    roughness: 0.04,
    metalness: 0.1,
    depthWrite: false,
  });
  const accentLed = new THREE.MeshBasicMaterial({ color: accent, toneMapped: false });
  const whiteLed = new THREE.MeshBasicMaterial({ color: '#fff7e6', toneMapped: false });
  const flyerMat = new THREE.MeshStandardMaterial({
    map: createFlyerTexture(accent, stall.name),
    roughness: 0.45,
    side: THREE.DoubleSide,
  });

  // --- soft halo on the hall floor + wooden platform with aluminium edges and LED lines ---
  const halo = contactShadow(PLATFORM_W + 1.4, PLATFORM_D + 1.5, 0.32);
  halo.position.set(0, 0.004, PLATFORM_Z);
  booth.add(halo);
  const platform = rbox(PLATFORM_W, FLOOR_Y, PLATFORM_D, 0.02, wood);
  platform.position.set(0, FLOOR_Y / 2, PLATFORM_Z);
  booth.add(platform);
  const frontZ = PLATFORM_Z + PLATFORM_D / 2;
  const nose = rbox(PLATFORM_W + 0.02, FLOOR_Y, 0.035, 0.01, aluminium);
  nose.position.set(0, FLOOR_Y / 2, frontZ - 0.04);
  booth.add(nose);
  const noseGlow = new THREE.Mesh(new THREE.BoxGeometry(PLATFORM_W - 0.2, 0.012, 0.02), accentLed);
  noseGlow.position.set(0, 0.012, frontZ - 0.005);
  booth.add(noseGlow);
  [-1, 1].forEach((side) => {
    const sideGlow = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, PLATFORM_D - 0.2), accentLed);
    sideGlow.position.set(side * (PLATFORM_W / 2 + 0.005), 0.012, PLATFORM_Z);
    booth.add(sideGlow);
  });

  // --- curved backlit graphic wall ---
  const WALL_H = 2.75;
  const WALL_T = 0.12;
  booth.add(curvedSlab(WALL_R, WALL_R + WALL_T, FLOOR_Y, WALL_H, glossWhite));
  booth.add(
    curvedPrint(
      WALL_R - 0.004,
      FLOOR_Y + WALL_H / 2,
      WALL_H - 0.1,
      createWallGraphic({ name: stall.name, category, tagline, accent, available })
    )
  );

  booth.add(wallFloorGlow(accent));

  // --- lit brand header on top of the wall, standing a little proud of it ---
  const HEADER_H = 0.56;
  const HEADER_OUT = 0.18;
  const headerY = FLOOR_Y + WALL_H;
  booth.add(curvedSlab(WALL_R - HEADER_OUT, WALL_R + WALL_T, headerY, HEADER_H, glossWhite));
  booth.add(
    curvedPrint(
      WALL_R - HEADER_OUT - 0.004,
      headerY + HEADER_H / 2,
      HEADER_H - 0.1,
      createHeaderGraphic({ name: stall.name, accent, available }),
      0.97
    )
  );
  booth.add(arcTube(WALL_R - HEADER_OUT + 0.03, headerY - 0.012, 0.009, accentLed, 0.97));

  // --- arm spotlights on top of the header, aimed at the wall print (like real stands) ---
  const lampMat = new THREE.MeshStandardMaterial({ color: '#16181c', roughness: 0.4, metalness: 0.5 });
  const lampFace = new THREE.MeshBasicMaterial({ color: '#fff4dc', toneMapped: false });
  const headerTop = headerY + HEADER_H;
  [-0.3, 0, 0.3].forEach((phi) => {
    const base = arcPoint(WALL_R - HEADER_OUT / 2 + 0.03, phi);
    const tip = arcPoint(WALL_R - HEADER_OUT - 0.42, phi);
    const from = new THREE.Vector3(base.x, headerTop, base.z);
    const to = new THREE.Vector3(tip.x, headerTop + 0.16, tip.z);
    booth.add(rod(from, to, 0.012, lampMat, 8));
    const aim = arcPoint(WALL_R, phi);
    const dir = new THREE.Vector3(aim.x, FLOOR_Y + 1.6, aim.z).sub(to).normalize();
    const lamp = new THREE.Group();
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.05, 0.13, 16), lampMat);
    head.castShadow = true;
    lamp.add(head);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.043, 20), lampFace);
    face.rotation.x = Math.PI / 2; // faces -y, the wide end of the lamp
    face.position.y = -0.066;
    lamp.add(face);
    lamp.position.copy(to);
    lamp.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
    booth.add(lamp);
  });

  // --- tall lit brand tower closing the left end of the wall ---
  const tower = createBrandTower({ name: stall.name, accent }, glossWhite, accentLed);
  tower.position.set(-3.02, FLOOR_Y, -1.5);
  tower.rotation.y = 0.3;
  booth.add(tower);

  // --- printed ring sign hanging over the stand, readable from across the hall ---
  const ringSign = createRingSign({ name: stall.name, accent }, aluminium);
  ringSign.position.set(0, SIGN_Y, PLATFORM_Z);
  booth.add(ringSign);

  // --- TV on the wall, right of the brand text ---
  const tvPhi = Math.asin(1.05 / WALL_R);
  const tvPos = arcPoint(WALL_R - 0.05, tvPhi);
  const tv = new THREE.Group();
  tv.add(rbox(1.36, 0.78, 0.05, 0.012, blackGloss));
  const tvScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 0.73),
    new THREE.MeshBasicMaterial({
      map: createTvSlide({ name: stall.name, offerings: stall.offerings, accent }),
      toneMapped: false,
    })
  );
  tvScreen.position.z = 0.0255;
  tv.add(tvScreen);
  tv.position.set(tvPos.x, 1.95, tvPos.z);
  tv.rotation.y = -tvPhi;
  booth.add(tv);

  // --- glass product shelving that follows the curve (right) ---
  const shelfW = 0.7;
  const shelf = new THREE.Group();
  [
    [-shelfW / 2, -0.18],
    [shelfW / 2, -0.18],
    [-shelfW / 2, 0.18],
    [shelfW / 2, 0.18],
  ].forEach(([sx, sz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.2, 10), aluminium);
    post.position.set(sx, 1.1, sz);
    shelf.add(post);
  });
  [0.45, 0.95, 1.45, 1.95].forEach((sy) => {
    const pane = new THREE.Mesh(new THREE.BoxGeometry(shelfW + 0.04, 0.012, 0.4), glass);
    pane.position.set(0, sy, 0);
    shelf.add(pane);
    const goods = createShelfProducts(accent, rnd, shelfW);
    goods.position.set(0, sy + 0.006, 0);
    shelf.add(goods);
  });
  const shelfShadow = contactShadow(1.0, 0.7, 0.45);
  shelfShadow.position.y = 0.003;
  shelf.add(shelfShadow);
  const shelfPhi = Math.asin(2.33 / WALL_R);
  const shelfPos = arcPoint(WALL_R - 0.3, shelfPhi);
  shelf.position.set(shelfPos.x, FLOOR_Y, shelfPos.z);
  shelf.rotation.y = -shelfPhi;
  booth.add(shelf);

  // --- reception counter: gloss white, lit brand panel, oak top, LED under-glow ---
  const counter = new THREE.Group();
  const body = rbox(1.8, 1.0, 0.62, 0.09, glossWhite);
  body.position.y = 0.5;
  counter.add(body);
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.58, 0.66),
    new THREE.MeshBasicMaterial({ map: createCounterPanel({ name: stall.name, accent }), toneMapped: false })
  );
  panel.position.set(0, 0.55, 0.312);
  counter.add(panel);
  const top = rbox(1.96, 0.05, 0.74, 0.02, wood);
  top.position.y = 1.025;
  counter.add(top);
  const underGlow = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.01, 0.01), whiteLed);
  underGlow.position.set(0, 0.995, 0.36);
  counter.add(underGlow);
  const kick = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.07, 0.5), blackGloss);
  kick.position.y = 0.035;
  counter.add(kick);
  const tablet = rbox(0.3, 0.2, 0.015, 0.008, blackGloss);
  tablet.position.set(-0.52, 1.09, 0.08);
  tablet.rotation.x = -1.2;
  counter.add(tablet);
  [0, 1].forEach((i) => {
    const flyer = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.24), flyerMat);
    flyer.rotation.x = -Math.PI / 2;
    flyer.rotation.z = 0.25 - i * 0.35;
    flyer.position.set(0.3 + i * 0.22, 1.052 + i * 0.001, 0.08);
    counter.add(flyer);
  });
  const counterShadow = contactShadow(2.4, 1.1, 0.55);
  counterShadow.position.y = 0.003;
  counter.add(counterShadow);
  counter.position.set(-1.15, FLOOR_Y, 0.7);
  counter.rotation.y = 0.12;
  booth.add(counter);

  // --- touchscreen kiosk (front-left corner) ---
  const kiosk = createKiosk(
    { name: stall.name, accent, offerings: stall.offerings, available },
    glossWhite,
    aluminium,
    blackGloss,
    accentLed
  );
  kiosk.position.set(-2.6, FLOOR_Y, 1.15);
  kiosk.rotation.y = 0.5;
  booth.add(kiosk);

  // --- brochure stand (front-right corner) ---
  const stand = createBrochureStand(flyerMat, aluminium);
  const standShadow = contactShadow(0.65, 0.65, 0.45);
  standShadow.position.y = 0.003;
  stand.add(standShadow);
  stand.position.set(2.55, FLOOR_Y, 1.2);
  stand.rotation.y = -0.45;
  booth.add(stand);

  // --- hero product on a round plinth with an LED ring ---
  // cycling: the real-size bike; other exhibitors: their own real-size display;
  // a stand that is still for sale keeps an empty, lit plinth.
  const HERO_X = 0.95;
  const HERO_Z = 0.35;
  let hero = null;
  let plinthR = 0.8;
  let heroRotation = -0.35;
  if (!available) {
    if (stall.sportType === 'cycling') {
      hero = createBicycle(accent);
    } else {
      const display = createHeroDisplay(stall.sportType, accent, stall.name);
      hero = display.group;
      plinthR = display.plinthRadius;
      heroRotation = display.rotation;
    }
  }
  const plinthShadow = contactShadow(plinthR * 2.75, plinthR * 2.75, 0.5);
  plinthShadow.position.set(HERO_X, FLOOR_Y + 0.003, HERO_Z);
  booth.add(plinthShadow);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(plinthR, plinthR + 0.03, 0.14, 72), glossWhite);
  plinth.position.set(HERO_X, FLOOR_Y + 0.07, HERO_Z);
  plinth.castShadow = true;
  booth.add(plinth);
  const plinthRing = new THREE.Mesh(new THREE.TorusGeometry(plinthR + 0.035, 0.008, 6, 96), accentLed);
  plinthRing.rotation.x = Math.PI / 2;
  plinthRing.position.set(HERO_X, FLOOR_Y + 0.012, HERO_Z);
  booth.add(plinthRing);
  if (hero) {
    hero.position.set(HERO_X, FLOOR_Y + 0.14, HERO_Z);
    hero.rotation.y = heroRotation;
    booth.add(hero);
  }

  // --- plant (right side, in front of the shelves) ---
  [[3.0, 0.15]].forEach(([x, z]) => {
    const shadow = contactShadow(0.8, 0.8, 0.6);
    shadow.position.set(x, FLOOR_Y + 0.003, z);
    booth.add(shadow);
    const plant = createSnakePlant(rnd);
    plant.position.set(x, FLOOR_Y, z);
    booth.add(plant);
  });

  // --- warm spotlight washing the booth front (makes it feel lit, like a real stand);
  // phones skip it to stay fast ---
  if (!isTouchDevice()) {
    const spot = new THREE.SpotLight('#fff3df', 26, 13, Math.PI / 4, 0.6, 1.5);
    spot.position.set(0, 4.6, 2.8);
    spot.target.position.set(0, 0.9, -1.0);
    booth.add(spot, spot.target);
  }

  booth.traverse((c) => {
    if (c.isMesh && !c.material.transparent) c.receiveShadow = true;
  });
  return booth;
}

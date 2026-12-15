import * as THREE from 'three';
import { mixHex } from '../theme/brand';
import { contactShadow, FONT, makeCanvas, rbox, rod, seeded, setFont, toTexture } from './boothKit';

// Real-size "hero" product displays for the front of a booth, one per kind of
// exhibitor. Each one stands on the booth's round plinth: the group's origin is
// the plinth top, +z faces the visitors. Sizes are real-world metres.

// ---------- shared materials ----------

function mats(accent) {
  return {
    accent: new THREE.MeshStandardMaterial({ color: accent, roughness: 0.4, metalness: 0.15 }),
    accentDark: new THREE.MeshStandardMaterial({ color: mixHex(accent, -0.45), roughness: 0.5 }),
    black: new THREE.MeshStandardMaterial({ color: '#1b1e23', roughness: 0.45, metalness: 0.2 }),
    rubber: new THREE.MeshStandardMaterial({ color: '#16181b', roughness: 0.85 }),
    chrome: new THREE.MeshStandardMaterial({ color: '#d9dde2', metalness: 1, roughness: 0.18 }),
    alu: new THREE.MeshStandardMaterial({ color: '#c3c8cf', metalness: 1, roughness: 0.3 }),
    white: new THREE.MeshPhysicalMaterial({ color: '#f7f8fa', roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
  };
}

function shadowUnder(group, w, d, opacity = 0.5) {
  const s = contactShadow(w, d, opacity);
  s.position.y = 0.003;
  group.add(s);
}

// ---------- running: treadmill (gait-analysis station) ----------

function createBeltTexture() {
  const [canvas, ctx] = makeCanvas(256, 256);
  const rnd = seeded('belt');
  ctx.fillStyle = '#2b2e33';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i += 1) {
    const v = 34 + Math.floor(rnd() * 22);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 4})`;
    ctx.fillRect(rnd() * 256, rnd() * 256, 2, 1);
  }
  const tex = toTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

function createConsoleScreen(accent) {
  const [canvas, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 512, 8);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText('6.5', 28, 104);
  ctx.font = `600 24px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('km/h', 140, 104);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText('12:40', 290, 104);
  // elevation profile bars
  for (let i = 0; i < 22; i += 1) {
    const h = 20 + Math.abs(Math.sin(i * 0.55)) * 70;
    ctx.fillStyle = i < 14 ? accent : 'rgba(255,255,255,0.25)';
    ctx.fillRect(28 + i * 21, 236 - h, 14, h);
  }
  return toTexture(canvas);
}

function createTreadmill(accent) {
  const m = mats(accent);
  const g = new THREE.Group();
  const deck = rbox(1.9, 0.12, 0.84, 0.04, m.black);
  deck.position.set(0, 0.06, 0);
  g.add(deck);
  const hood = rbox(0.42, 0.2, 0.86, 0.07, m.black);
  hood.position.set(0.76, 0.12, 0);
  g.add(hood);
  const hoodBand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.205, 0.865), m.accent);
  hoodBand.position.set(0.6, 0.12, 0);
  g.add(hoodBand);
  const belt = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 0.52),
    new THREE.MeshStandardMaterial({ map: createBeltTexture(), roughness: 0.95 })
  );
  belt.rotation.x = -Math.PI / 2;
  belt.position.set(-0.17, 0.122, 0);
  belt.receiveShadow = true;
  g.add(belt);
  [-1, 1].forEach((side) => {
    const rail = rbox(1.45, 0.022, 0.13, 0.008, m.alu);
    rail.position.set(-0.17, 0.125, side * 0.335);
    g.add(rail);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.025, 0.004), m.accent);
    stripe.position.set(-0.1, 0.07, side * 0.422);
    g.add(stripe);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 20), m.black);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(-0.93, 0.07, side * 0.4);
    g.add(cap);
    // uprights and side handrails
    const foot = new THREE.Vector3(0.7, 0.2, side * 0.39);
    const top = new THREE.Vector3(0.9, 1.25, side * 0.39);
    g.add(rod(foot, top, 0.032, m.black, 14));
    g.add(rod(new THREE.Vector3(0.84, 1.0, side * 0.39), new THREE.Vector3(0.3, 1.0, side * 0.39), 0.017, m.alu, 12));
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.22, 12), m.rubber);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(0.5, 1.0, side * 0.39);
    g.add(grip);
  });
  // console leaning back towards the runner, with a live screen
  const consoleGroup = new THREE.Group();
  consoleGroup.add(rbox(0.09, 0.34, 0.66, 0.035, m.black));
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.25),
    new THREE.MeshBasicMaterial({ map: createConsoleScreen(accent), toneMapped: false })
  );
  screen.position.set(-0.047, 0.02, 0);
  screen.rotation.y = -Math.PI / 2;
  consoleGroup.add(screen);
  consoleGroup.position.set(0.92, 1.33, 0);
  consoleGroup.rotation.z = 0.55;
  g.add(consoleGroup);
  shadowUnder(g, 2.3, 1.2, 0.55);
  return { group: g, plinthRadius: 1.05, rotation: -0.42 };
}

// ---------- team sports: jersey on a dress form + match ball ----------

function createJerseyTexture(accent, name) {
  const W = 1024;
  const H = 512;
  const [canvas, ctx] = makeCanvas(W, H);
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, mixHex(accent, -0.25));
  g.addColorStop(0.5, accent);
  g.addColorStop(1, mixHex(accent, -0.25));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // side panels and collar
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(W * 0.22, 0, W * 0.06, H);
  ctx.fillRect(W * 0.72, 0, W * 0.06, H);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, 26);
  ctx.fillStyle = mixHex(accent, -0.5);
  ctx.fillRect(0, 26, W, 8);
  // front: sponsor name and number; back: number
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  setFont(ctx, String(name || '').toUpperCase(), W * 0.2, 46, '800');
  ctx.fillText(String(name || '').toUpperCase(), W * 0.5, H * 0.34);
  ctx.font = `800 120px ${FONT}`;
  ctx.fillText('10', W * 0.5, H * 0.6);
  ctx.font = `800 170px ${FONT}`;
  ctx.fillText('10', W * 0.0, H * 0.52);
  ctx.fillText('10', W * 1.0, H * 0.52);
  return toTexture(canvas);
}

function createBallTexture(accent) {
  const W = 1024;
  const H = 512;
  const [canvas, ctx] = makeCanvas(W, H);
  ctx.fillStyle = '#f7f8fa';
  ctx.fillRect(0, 0, W, H);
  const dark = mixHex(accent, -0.5);
  for (let k = 0; k < 4; k += 1) {
    const cx = (k + 0.25) * (W / 4);
    const cy = H * (k % 2 ? 0.62 : 0.38);
    [0, -W, W].forEach((off) => {
      ctx.save();
      ctx.translate(cx + off, cy);
      ctx.beginPath();
      ctx.moveTo(-90, -60);
      ctx.quadraticCurveTo(10, -120, 95, -40);
      ctx.quadraticCurveTo(60, 40, 85, 90);
      ctx.quadraticCurveTo(-20, 70, -95, 60);
      ctx.quadraticCurveTo(-60, 0, -90, -60);
      ctx.closePath();
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.lineWidth = 10;
      ctx.strokeStyle = dark;
      ctx.stroke();
      ctx.restore();
    });
  }
  ctx.strokeStyle = 'rgba(60,70,80,0.35)';
  ctx.lineWidth = 3;
  for (let k = 0; k < 8; k += 1) {
    ctx.beginPath();
    const x0 = (k / 8) * W;
    ctx.moveTo(x0, 0);
    ctx.bezierCurveTo(x0 + 60, H * 0.3, x0 - 60, H * 0.7, x0 + 20, H);
    ctx.stroke();
  }
  return toTexture(canvas);
}

function createDressForm(accent, name, m) {
  const form = new THREE.Group();
  const profile = [
    [0.001, 0],
    [0.15, 0],
    [0.155, 0.07],
    [0.142, 0.15],
    [0.138, 0.23],
    [0.15, 0.31],
    [0.166, 0.39],
    [0.176, 0.47],
    [0.178, 0.54],
    [0.165, 0.6],
    [0.125, 0.655],
    [0.075, 0.69],
    [0.056, 0.71],
    [0.056, 0.77],
    [0.001, 0.77],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const torsoGeo = new THREE.LatheGeometry(profile, 48, Math.PI, Math.PI * 2);
  torsoGeo.scale(1.32, 1, 0.68);
  const torso = new THREE.Mesh(
    torsoGeo,
    new THREE.MeshStandardMaterial({ map: createJerseyTexture(accent, name), roughness: 0.78 })
  );
  torso.position.y = 0.98;
  torso.castShadow = true;
  form.add(torso);
  const neckCap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 24), m.black);
  neckCap.position.y = 0.98 + 0.785;
  form.add(neckCap);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.98, 12), m.chrome);
  pole.position.y = 0.49;
  form.add(pole);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.025, 40), m.black);
  base.position.y = 0.0125;
  form.add(base);
  return form;
}

function createFootballDisplay(accent, name) {
  const m = mats(accent);
  const g = new THREE.Group();
  const form = createDressForm(accent, name, m);
  form.position.set(-0.28, 0, -0.05);
  form.rotation.y = 0.15;
  g.add(form);
  const ballMat = new THREE.MeshPhysicalMaterial({
    map: createBallTexture(accent),
    roughness: 0.35,
    clearcoat: 0.5,
    clearcoatRoughness: 0.3,
  });
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.78, 40), m.white);
  pedestal.position.set(0.36, 0.39, 0.12);
  pedestal.castShadow = true;
  g.add(pedestal);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 8, 32), m.chrome);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0.36, 0.785, 0.12);
  g.add(ring);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 40, 28), ballMat);
  ball.position.set(0.36, 0.89, 0.12);
  ball.rotation.set(0.3, 0.6, 0.1);
  ball.castShadow = true;
  g.add(ball);
  [
    [0.05, 0.45],
    [-0.62, 0.42],
  ].forEach(([x, z], i) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 32, 24), ballMat);
    b.position.set(x, 0.11, z);
    b.rotation.set(i, 1.2 + i, 0.4);
    b.castShadow = true;
    g.add(b);
  });
  shadowUnder(g, 1.5, 1.2, 0.45);
  return { group: g, plinthRadius: 0.85, rotation: -0.2 };
}

// ---------- fitness: dumbbell rack, kettlebells and a mat ----------

function createDumbbell(radius, headLen, m) {
  const d = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 12), m.chrome);
  handle.rotation.x = Math.PI / 2;
  d.add(handle);
  [-1, 1].forEach((side) => {
    const head = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, headLen, 6), m.rubber);
    head.rotation.x = Math.PI / 2;
    head.position.z = side * (0.07 + headLen / 2);
    head.castShadow = true;
    d.add(head);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.55, radius * 0.55, 0.008, 20), m.accent);
    band.rotation.x = Math.PI / 2;
    band.position.z = side * (0.07 + headLen + 0.004);
    d.add(band);
  });
  return d;
}

function createKettlebell(size, material, m) {
  const k = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(size, 28, 20), material);
  body.scale.y = 0.92;
  body.position.y = size * 0.9;
  body.castShadow = true;
  k.add(body);
  const flat = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.62, size * 0.62, 0.012, 24), m.rubber);
  flat.position.y = 0.006;
  k.add(flat);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(size * 0.62, size * 0.14, 10, 28, Math.PI), material);
  handle.position.y = size * 1.62;
  handle.castShadow = true;
  k.add(handle);
  return k;
}

function createFitnessDisplay(accent) {
  const m = mats(accent);
  const g = new THREE.Group();
  const rack = new THREE.Group();
  // two side frames (trapezoids) and the sloped tiers
  // drawn mirrored in x, because turning it side-on below maps x to -z:
  // low tier at the front (+z), high tier at the back, upright back edge
  const sideShape = new THREE.Shape();
  sideShape.moveTo(0.3, 0);
  sideShape.lineTo(-0.3, 0);
  sideShape.lineTo(-0.16, 0.5);
  sideShape.lineTo(0.16, 0.82);
  sideShape.lineTo(0.3, 0.82);
  sideShape.closePath();
  const sideGeo = new THREE.ExtrudeGeometry(sideShape, { depth: 0.04, bevelEnabled: false });
  sideGeo.rotateY(Math.PI / 2);
  [-0.72, 0.72].forEach((x) => {
    const side = new THREE.Mesh(sideGeo, m.black);
    side.position.set(x - 0.02, 0, 0);
    side.castShadow = true;
    rack.add(side);
  });
  const tiers = [
    { y: 0.5, z: 0.16 },
    { y: 0.82, z: -0.16 },
  ];
  tiers.forEach(({ y, z }, ti) => {
    [-0.075, 0.075].forEach((dz) => {
      const rail = rbox(1.44, 0.035, 0.035, 0.008, m.black);
      rail.position.set(0, y - 0.02, z + dz);
      rack.add(rail);
    });
    for (let i = 0; i < 5; i += 1) {
      const r = 0.045 + (ti * 5 + i) * 0.0035;
      const len = 0.05 + (ti * 5 + i) * 0.004;
      const db = createDumbbell(r, len, m);
      db.position.set(-0.56 + i * 0.28, y + r * 0.87, z);
      rack.add(db);
    }
  });
  rack.position.z = -0.12;
  g.add(rack);
  [
    [-0.45, 0.5, 0.085, m.accent],
    [-0.15, 0.55, 0.1, m.accentDark],
    [0.18, 0.52, 0.115, m.accent],
  ].forEach(([x, z, s, mat]) => {
    const kb = createKettlebell(s, mat, m);
    kb.position.set(x, 0, z);
    kb.rotation.y = x * 0.6;
    g.add(kb);
  });
  const mat = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.62, 32), m.accentDark);
  mat.rotation.z = Math.PI / 2;
  mat.position.set(0.46, 0.07, 0.48);
  mat.castShadow = true;
  g.add(mat);
  shadowUnder(g, 1.9, 1.4, 0.5);
  return { group: g, plinthRadius: 0.95, rotation: -0.25 };
}

// ---------- racquet sports: racquets on a lit pedestal + shuttles ----------

class EllipsePath extends THREE.Curve {
  constructor(a, b) {
    super();
    this.a = a;
    this.b = b;
  }

  getPoint(t, target = new THREE.Vector3()) {
    const ang = t * Math.PI * 2;
    return target.set(Math.cos(ang) * this.a, Math.sin(ang) * this.b, 0);
  }
}

let stringTexture = null;
function getStringTexture() {
  if (stringTexture) return stringTexture;
  const [canvas, ctx] = makeCanvas(256, 320);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(128, 160, 124, 156, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(245,245,245,0.95)';
  ctx.lineWidth = 2;
  for (let x = 6; x < 256; x += 11) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 320);
    ctx.stroke();
  }
  for (let y = 6; y < 320; y += 11) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  ctx.restore();
  stringTexture = toTexture(canvas);
  return stringTexture;
}

function createRacquet({ headA, headB, frameR, shaftLen, handleLen, frameMat, gripMat, m }) {
  const r = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.016, handleLen, 12), gripMat);
  handle.position.y = handleLen / 2;
  r.add(handle);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.01, 12), m.black);
  cap.position.y = 0.005;
  r.add(cap);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(frameR * 0.75, frameR * 0.75, shaftLen, 8), frameMat);
  shaft.position.y = handleLen + shaftLen / 2;
  r.add(shaft);
  const headY = handleLen + shaftLen + headB;
  const frame = new THREE.Mesh(new THREE.TubeGeometry(new EllipsePath(headA, headB), 72, frameR, 8, true), frameMat);
  frame.position.y = headY;
  frame.castShadow = true;
  r.add(frame);
  const strings = new THREE.Mesh(
    new THREE.PlaneGeometry(headA * 2, headB * 2),
    new THREE.MeshStandardMaterial({
      map: getStringTexture(),
      transparent: true,
      alphaTest: 0.05,
      depthWrite: false,
      side: THREE.DoubleSide,
      roughness: 0.6,
    })
  );
  strings.position.y = headY;
  r.add(strings);
  return r;
}

function createShowcaseBoard(accent, name) {
  const W = 512;
  const H = 800;
  const [canvas, ctx] = makeCanvas(W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(1, mixHex(accent, 0.78));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, H * 0.4, 10, W / 2, H * 0.4, W * 0.6);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = accent;
  ctx.fillRect(0, H - 150, W, 150);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  setFont(ctx, String(name || '').toUpperCase(), W - 80, 72, '800');
  ctx.fillText(String(name || '').toUpperCase(), W / 2, H - 75);
  return toTexture(canvas);
}

function createRacquetDisplay(accent, name) {
  const m = mats(accent);
  const g = new THREE.Group();
  const pedestal = rbox(0.62, 0.86, 0.36, 0.03, m.white);
  pedestal.position.y = 0.43;
  g.add(pedestal);
  // lit showcase board behind the racquets so they stand out from a distance
  const board = rbox(0.66, 1.0, 0.04, 0.015, m.white);
  board.position.set(0, 0.86 + 0.5, -0.19);
  g.add(board);
  const print = new THREE.Mesh(
    new THREE.PlaneGeometry(0.6, 0.94),
    new THREE.MeshBasicMaterial({ map: createShowcaseBoard(accent, name), toneMapped: false })
  );
  print.position.set(0, 0.86 + 0.5, -0.168);
  g.add(print);
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(0.625, 0.05, 0.365),
    new THREE.MeshBasicMaterial({ color: accent, toneMapped: false })
  );
  band.position.y = 0.72;
  g.add(band);
  const holder = rbox(0.5, 0.05, 0.12, 0.012, m.black);
  holder.position.set(0, 0.885, -0.05);
  g.add(holder);
  const grip = new THREE.MeshStandardMaterial({ color: '#f2f2f2', roughness: 0.8 });
  const racquets = [
    { x: -0.16, rz: 0.16, opts: { headA: 0.1, headB: 0.122, frameR: 0.006, shaftLen: 0.24, handleLen: 0.2, frameMat: m.accent, gripMat: grip } },
    { x: 0, rz: 0, opts: { headA: 0.135, headB: 0.168, frameR: 0.011, shaftLen: 0.14, handleLen: 0.22, frameMat: m.black, gripMat: m.accent } },
    { x: 0.16, rz: -0.16, opts: { headA: 0.1, headB: 0.122, frameR: 0.006, shaftLen: 0.24, handleLen: 0.2, frameMat: m.accentDark, gripMat: grip } },
  ];
  racquets.forEach(({ x, rz, opts }) => {
    const rq = createRacquet({ ...opts, m });
    rq.position.set(x, 0.86, -0.05);
    rq.rotation.z = rz;
    g.add(rq);
  });
  // shuttlecocks standing on the pedestal top, a tube of shuttles on the plinth
  const featherMat = new THREE.MeshStandardMaterial({ color: '#fbfbf8', roughness: 0.7, side: THREE.DoubleSide });
  [-0.12, 0, 0.12].forEach((x, i) => {
    const sh = new THREE.Group();
    // rounded cork underneath (lower half of a sphere), feather skirt above
    const cork = new THREE.Mesh(new THREE.SphereGeometry(0.013, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), m.white);
    cork.position.y = 0.013;
    sh.add(cork);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.013, 0.07, 16, 1, true), featherMat);
    skirt.position.y = 0.013 + 0.035;
    sh.add(skirt);
    sh.position.set(x, 0.86, 0.11 - (i % 2) * 0.02);
    g.add(sh);
  });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.44, 24), m.accent);
  tube.rotation.z = Math.PI / 2;
  tube.rotation.y = 0.5;
  tube.position.set(0.12, 0.042, 0.45);
  tube.castShadow = true;
  g.add(tube);
  shadowUnder(g, 1.1, 0.9, 0.5);
  return { group: g, plinthRadius: 0.8, rotation: -0.2 };
}

// ---------- golf: putting green, flag and a tour bag with clubs ----------

function createTurfTexture() {
  const [canvas, ctx] = makeCanvas(256, 256);
  const rnd = seeded('turf');
  ctx.fillStyle = '#3f8f45';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i += 1) {
    const v = rnd();
    ctx.fillStyle = v > 0.5 ? 'rgba(120,190,110,0.35)' : 'rgba(30,80,40,0.35)';
    ctx.fillRect(rnd() * 256, rnd() * 256, 1, 2);
  }
  const tex = toTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createGolfDisplay(accent) {
  const m = mats(accent);
  const g = new THREE.Group();
  const green = new THREE.Mesh(
    new THREE.CircleGeometry(0.76, 64).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: createTurfTexture(), roughness: 0.95 })
  );
  green.position.y = 0.004;
  green.receiveShadow = true;
  g.add(green);
  const cup = new THREE.Mesh(new THREE.CircleGeometry(0.054, 32).rotateX(-Math.PI / 2), m.rubber);
  cup.position.set(0.34, 0.006, -0.12);
  g.add(cup);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.25, 8), m.white);
  pin.position.set(0.34, 0.625, -0.12);
  pin.castShadow = true;
  g.add(pin);
  const flagShape = new THREE.Shape();
  flagShape.moveTo(0, 0);
  flagShape.lineTo(0.32, -0.09);
  flagShape.lineTo(0, -0.2);
  flagShape.closePath();
  const flag = new THREE.Mesh(
    new THREE.ShapeGeometry(flagShape),
    new THREE.MeshStandardMaterial({ color: accent, roughness: 0.7, side: THREE.DoubleSide })
  );
  flag.position.set(0.346, 1.24, -0.12);
  flag.rotation.y = -0.5;
  g.add(flag);
  const ballMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 });
  [
    [0.12, 0.2],
    [0.2, -0.02],
    [-0.05, 0.42],
  ].forEach(([x, z]) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.0215, 16, 12), ballMat);
    b.position.set(x, 0.026, z);
    b.castShadow = true;
    g.add(b);
  });

  // golf bag standing on its legs
  const bag = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.12, 0.66, 28), m.accent);
  body.position.y = 0.43;
  body.castShadow = true;
  bag.add(body);
  const bottom = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.118, 0.12, 28), m.black);
  bottom.position.y = 0.06;
  bag.add(bottom);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.142, 0.1, 28), m.black);
  cuff.position.y = 0.81;
  bag.add(cuff);
  const pocket = rbox(0.17, 0.36, 0.06, 0.025, m.accentDark);
  pocket.position.set(0, 0.42, 0.125);
  bag.add(pocket);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.137, 0.137, 0.03, 28), m.white);
  stripe.position.y = 0.7;
  bag.add(stripe);
  // clubs: woods with head covers, irons with flat heads
  const rnd = seeded(`golf-${accent}`);
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    const rr = 0.06 + rnd() * 0.04;
    const x = Math.cos(a) * rr;
    const z = Math.sin(a) * rr;
    const top = 1.05 + rnd() * 0.16;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, top - 0.8, 6), m.chrome);
    shaft.position.set(x, (top + 0.8) / 2, z);
    bag.add(shaft);
    if (i < 3) {
      const cover = new THREE.Mesh(new THREE.SphereGeometry(0.06, 18, 14), i === 1 ? m.white : i === 0 ? m.accentDark : m.black);
      cover.scale.set(1, 1.3, 0.9);
      cover.position.set(x, top + 0.05, z);
      cover.castShadow = true;
      bag.add(cover);
    } else {
      const head = rbox(0.075, 0.045, 0.018, 0.006, m.chrome);
      head.position.set(x + 0.02, top + 0.01, z);
      head.rotation.set(0.2, a, -0.3);
      bag.add(head);
    }
  }
  [-1, 1].forEach((side) => {
    bag.add(rod(new THREE.Vector3(side * 0.06, 0.6, -0.1), new THREE.Vector3(side * 0.2, 0, -0.32), 0.008, m.black, 6));
  });
  bag.rotation.x = -0.1;
  bag.position.set(-0.34, 0, 0.02);
  g.add(bag);
  shadowUnder(g, 1.4, 1.2, 0.4);
  return { group: g, plinthRadius: 0.8, rotation: -0.15 };
}

// ---------- anything else: a trio of lit product podiums ----------

function createPodiumDisplay(accent) {
  const m = mats(accent);
  const g = new THREE.Group();
  [
    [-0.42, 0.5, 0.0],
    [0, 0.78, -0.12],
    [0.42, 0.62, 0.02],
  ].forEach(([x, h, z], i) => {
    const podium = rbox(0.36, h, 0.36, 0.02, m.white);
    podium.position.set(x, h / 2, z);
    g.add(podium);
    const product = rbox(0.2, 0.26 - i * 0.03, 0.14, 0.015, i === 1 ? m.accent : m.accentDark);
    product.position.set(x, h + (0.26 - i * 0.03) / 2, z);
    product.rotation.y = 0.3 - i * 0.2;
    g.add(product);
  });
  shadowUnder(g, 1.5, 0.9, 0.45);
  return { group: g, plinthRadius: 0.8, rotation: -0.15 };
}

// One builder per exhibitor kind; cycling uses the real bicycle from the booth file.
export function createHeroDisplay(sportType, accent, name) {
  switch (sportType) {
    case 'running':
      return createTreadmill(accent);
    case 'football':
      return createFootballDisplay(accent, name);
    case 'fitness':
      return createFitnessDisplay(accent);
    case 'racquet':
      return createRacquetDisplay(accent, name);
    case 'golf':
      return createGolfDisplay(accent);
    default:
      return createPodiumDisplay(accent);
  }
}

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { contactShadow, seeded } from './boothKit';
import { getHallObstacles } from './modernHall';
import { createFaceRig, upgradeMaterials } from './humanize';
import { createPhotoStaff } from './photoStaff';

// Real-looking people in the hall, like at a live expo: visitors walking between
// the stands, browsing at them, using a stand's touchscreen and talking at the
// counter, and a member of staff behind the counter of every booked stand.
// The 3D people are Microsoft Rocketbox avatars (MIT licence, see
// public/models/people/LICENSE.txt), each with a walk and an idle animation.
// Up close their faces come alive (see humanize.js): they blink, glance around,
// look at the visitor and smile; staff greet you when you walk up to their stand.
// Phones load lighter copies of the models (models/people/mobile/).

const MODEL_DIR = `${import.meta.env.BASE_URL}models/people/`;
const FACE_RANGE = 14; // metres: faces further away than this are too small to see
const ALL_MODELS = [
  'Business_Male_02',
  'Business_Female_01',
  'Male_Adult_08',
  'Female_Adult_05',
  'Business_Male_06',
  'Business_Female_02',
  'Male_Adult_02',
  'Female_Adult_15',
];
const STAFF_MODELS = ['Business_Female_01', 'Business_Male_02', 'Business_Female_02', 'Business_Male_06'];

const FLOOR_Y = 0.08; // top of a booth platform
// Area a stand takes up (booth-local, front faces +z), with room to pass
const BOOTH_HALF_X = 3.9;
const BOOTH_Z0 = -2.9;
const BOOTH_Z1 = 2.3;

const loader = new GLTFLoader();
const templates = new Map(); // model name -> Promise<template | null>

// ---------- loading and measuring a model ----------

// Which way the model faces (from the foot to the toes) and how fast it really
// walks (how fast the standing foot slides back), so the feet never skate.
function measureTemplate(scene, walk) {
  const foot = scene.getObjectByName('Bip01_L_Foot');
  const toe = scene.getObjectByName('Bip01_L_Toe0');
  const rFoot = scene.getObjectByName('Bip01_R_Foot');
  const rToe = scene.getObjectByName('Bip01_R_Toe0');
  let yawOffset = 0;
  const forward = new THREE.Vector3(0, 0, 1);
  scene.updateMatrixWorld(true);
  if (foot && toe) {
    // feet point a little outwards, so take the middle of both feet
    const d = toe.getWorldPosition(new THREE.Vector3()).sub(foot.getWorldPosition(new THREE.Vector3()));
    if (rFoot && rToe) d.add(rToe.getWorldPosition(new THREE.Vector3()).sub(rFoot.getWorldPosition(new THREE.Vector3())));
    d.y = 0;
    if (d.lengthSq() > 1e-6) {
      d.normalize();
      forward.copy(d);
      yawOffset = Math.atan2(d.x, d.z);
    }
  }
  let speed = 1.15;
  if (walk && foot && rFoot) {
    const mixer = new THREE.AnimationMixer(scene);
    mixer.clipAction(walk).play();
    const steps = 60;
    const dt = walk.duration / steps;
    let prev = null;
    let sum = 0;
    let count = 0;
    const pl = new THREE.Vector3();
    const pr = new THREE.Vector3();
    for (let i = 0; i <= steps; i += 1) {
      mixer.setTime(i * dt);
      scene.updateMatrixWorld(true);
      foot.getWorldPosition(pl);
      rFoot.getWorldPosition(pr);
      const stance = pl.y < pr.y ? 'L' : 'R';
      const along = (stance === 'L' ? pl : pr).dot(forward);
      if (prev && prev.stance === stance) {
        const v = (prev.along - along) / dt;
        if (v > 0) {
          sum += v;
          count += 1;
        }
      }
      prev = { stance, along };
    }
    mixer.stopAllAction();
    mixer.uncacheRoot(scene);
    if (count > 4) speed = THREE.MathUtils.clamp(sum / count, 0.8, 1.6);
  }
  return { yawOffset, speed };
}

function loadTemplate(name, mobile) {
  const key = `${mobile ? 'mobile/' : ''}${name}`;
  if (!templates.has(key)) {
    templates.set(
      key,
      new Promise((resolve) => {
        loader.load(
          `${MODEL_DIR}${key}.glb`,
          (gltf) => {
            const clips = gltf.animations || [];
            const walk = clips.find((c) => /walk/i.test(c.name)) || clips[0];
            const idle = clips.find((c) => /idle/i.test(c.name)) || clips[1] || clips[0];
            gltf.scene.traverse((o) => {
              if (o.isMesh) o.frustumCulled = false;
            });
            upgradeMaterials(gltf.scene, { quality: mobile ? 'mobile' : 'desktop' });
            const { yawOffset, speed } = measureTemplate(gltf.scene, walk);
            resolve({ name, scene: gltf.scene, walk, idle, yawOffset, speed });
          },
          undefined,
          () => resolve(null) // a missing model just means fewer people
        );
      })
    );
  }
  return templates.get(key);
}

// ---------- walking map: open floor points joined by clear straight paths ----------

function toWorld(stall, lx, lz) {
  const a = stall.facingAngle || 0;
  return {
    x: stall.position.x + lx * Math.cos(a) + lz * Math.sin(a),
    z: stall.position.z - lx * Math.sin(a) + lz * Math.cos(a),
  };
}

function toLocal(stall, x, z) {
  const a = stall.facingAngle || 0;
  const dx = x - stall.position.x;
  const dz = z - stall.position.z;
  return { x: dx * Math.cos(a) - dz * Math.sin(a), z: dx * Math.sin(a) + dz * Math.cos(a) };
}

// Does the segment p→q pass through the axis-aligned box? (slab test)
function segmentHitsBox(px, pz, qx, qz, x0, x1, z0, z1) {
  let t0 = 0;
  let t1 = 1;
  const dx = qx - px;
  const dz = qz - pz;
  const clip = (p, q) => {
    if (Math.abs(p) < 1e-9) return q >= 0;
    const r = q / p;
    if (p < 0) {
      if (r > t1) return false;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return false;
      if (r < t1) t1 = r;
    }
    return true;
  };
  return clip(-dx, px - x0) && clip(dx, x1 - px) && clip(-dz, pz - z0) && clip(dz, z1 - pz) && t0 <= t1;
}

function segmentHitsCircle(px, pz, qx, qz, c) {
  const dx = qx - px;
  const dz = qz - pz;
  const len2 = dx * dx + dz * dz || 1e-9;
  const t = THREE.MathUtils.clamp(((c.x - px) * dx + (c.z - pz) * dz) / len2, 0, 1);
  const ex = px + dx * t - c.x;
  const ez = pz + dz * t - c.z;
  return ex * ex + ez * ez < c.r * c.r;
}

function buildWalkMap(layout, stalls) {
  const obstacles = getHallObstacles(layout);
  const { bounds } = obstacles;
  const blocked = (x, z, pad = 0) => {
    if (x < bounds.x0 || x > bounds.x1 || z < bounds.z0 || z > bounds.z1) return true;
    if (obstacles.circles.some((c) => (x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + pad) ** 2)) return true;
    if (obstacles.boxes.some((b) => x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad)) return true;
    return stalls.some((s) => {
      const l = toLocal(s, x, z);
      return l.x > -BOOTH_HALF_X - pad && l.x < BOOTH_HALF_X + pad && l.z > BOOTH_Z0 - pad && l.z < BOOTH_Z1 + pad;
    });
  };
  const clear = (a, b) => {
    if (obstacles.circles.some((c) => segmentHitsCircle(a.x, a.z, b.x, b.z, c))) return false;
    if (obstacles.boxes.some((bx) => segmentHitsBox(a.x, a.z, b.x, b.z, bx.x0, bx.x1, bx.z0, bx.z1))) return false;
    return !stalls.some((s) => {
      const la = toLocal(s, a.x, a.z);
      const lb = toLocal(s, b.x, b.z);
      return segmentHitsBox(la.x, la.z, lb.x, lb.z, -BOOTH_HALF_X, BOOTH_HALF_X, BOOTH_Z0, BOOTH_Z1);
    });
  };

  const nodes = [];
  const STEP = 4;
  for (let x = bounds.x0 + 1; x <= bounds.x1 - 1; x += STEP) {
    for (let z = bounds.z0 + 1; z <= bounds.z1 - 1; z += STEP) {
      if (!blocked(x, z, 0.6)) nodes.push({ x, z, kind: 'floor', links: [] });
    }
  }
  // spots in front of each booked stand where visitors stop and look
  stalls.forEach((s) => {
    if (s.status === 'available') return;
    [-1.3, 1.5].forEach((lx) => {
      const p = toWorld(s, lx, 3.3);
      if (!blocked(p.x, p.z, 0.2)) {
        const look = toWorld(s, lx * 0.5, 0);
        nodes.push({ x: p.x, z: p.z, kind: 'booth', stallId: s.id, lookX: look.x, lookZ: look.z, links: [] });
      }
    });
  });
  for (let i = 0; i < nodes.length; i += 1) {
    for (let j = i + 1; j < nodes.length; j += 1) {
      const a = nodes[i];
      const b = nodes[j];
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      const reach = a.kind === 'booth' || b.kind === 'booth' ? 6.5 : STEP * 1.5;
      if (d > 0.5 && d <= reach && clear(a, b)) {
        a.links.push(j);
        b.links.push(i);
      }
    }
  }
  return { nodes: nodes.filter((n) => n.links.length > 0 || n.kind === 'booth'), all: nodes, blocked, clear };
}

// Shortest route through the walking map (A*)
function findPath(map, fromIdx, toIdx, avoid = null) {
  const { all } = map;
  // going past the viewer costs a lot, so routes swing around them
  const penalty = (i) => (avoid && (all[i].x - avoid.x) ** 2 + (all[i].z - avoid.z) ** 2 < 16 ? 40 : 0);
  const open = new Set([fromIdx]);
  const came = new Map();
  const g = new Map([[fromIdx, 0]]);
  const h = (i) => Math.hypot(all[i].x - all[toIdx].x, all[i].z - all[toIdx].z);
  const f = new Map([[fromIdx, h(fromIdx)]]);
  let guard = 0;
  while (open.size && guard < 4000) {
    guard += 1;
    let cur = null;
    open.forEach((i) => {
      if (cur === null || f.get(i) < f.get(cur)) cur = i;
    });
    if (cur === toIdx) {
      const path = [cur];
      while (came.has(cur)) {
        cur = came.get(cur);
        path.unshift(cur);
      }
      return path;
    }
    open.delete(cur);
    all[cur].links.forEach((n) => {
      const tentative = g.get(cur) + Math.hypot(all[cur].x - all[n].x, all[cur].z - all[n].z) + penalty(n);
      if (tentative < (g.has(n) ? g.get(n) : Infinity)) {
        came.set(n, cur);
        g.set(n, tentative);
        f.set(n, tentative + h(n));
        open.add(n);
      }
    });
  }
  return null;
}

// ---------- one person ----------

function makePerson(template, { shadows, seed }) {
  const body = cloneSkinned(template.scene);
  body.rotation.y = -template.yawOffset; // face +z
  body.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = shadows;
      o.receiveShadow = false;
      o.frustumCulled = false;
    }
  });
  const group = new THREE.Group();
  group.add(body);
  const blob = contactShadow(0.85, 0.85, 0.4);
  blob.position.y = 0.006;
  group.add(blob);
  const mixer = new THREE.AnimationMixer(body);
  const walk = mixer.clipAction(template.walk);
  const idle = mixer.clipAction(template.idle);
  const face = createFaceRig(body, seed);
  return { group, body, blob, mixer, walk, idle, template, face, moving: null, pendingDt: 0, frame: 0, glance: 0, glanceWait: 2 };
}

function setMoving(p, moving, fade = 0.35) {
  if (p.moving === moving) return;
  const to = moving ? p.walk : p.idle;
  const from = moving ? p.idle : p.walk;
  if (p.moving === null) {
    to.play();
  } else {
    to.reset().setEffectiveWeight(1).fadeIn(fade).play();
    from.fadeOut(fade);
  }
  p.moving = moving;
}

function turnToward(current, target, maxStep) {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return current + THREE.MathUtils.clamp(d, -maxStep, maxStep);
}

// ---------- the crowd ----------

export function createCrowd(parent, { layout, stalls = [], quality = 'desktop' } = {}) {
  const mobile = quality !== 'desktop';
  const rnd = seeded(`crowd-${stalls.length}-${layout.maxZ}`);
  const root = new THREE.Group();
  root.name = 'people';
  parent.add(root);

  const booked = stalls.filter((s) => s.status !== 'available');
  const map = buildWalkMap(layout, stalls);
  const people = [];
  const walkers = [];
  let disposed = false;
  let focusStallId = null;
  let focusFront = null; // front of the stand being visited
  const camPos = new THREE.Vector3(0, 1.6, 1000);

  // stands with a real staff photo show that person behind the counter (no 3D staff)
  const photoStaff = booked
    .filter((s) => s.staffPhoto)
    .map((s) => {
      const ps = createPhotoStaff(s, FLOOR_Y);
      root.add(ps.group);
      return ps;
    });

  const modelNames = mobile ? ALL_MODELS.slice(0, 4) : ALL_MODELS;
  const walkerCount = mobile ? 7 : 16;
  const browseChance = mobile ? 0.35 : 0.7;

  function addPerson(template, x, y, z, yaw) {
    const p = makePerson(template, { shadows: !mobile, seed: rnd() });
    p.group.position.set(x, y, z);
    p.yaw = yaw;
    p.group.rotation.y = yaw;
    p.walk.time = rnd() * template.walk.duration;
    p.idle.time = rnd() * template.idle.duration;
    p.idle.timeScale = 0.9 + rnd() * 0.2;
    root.add(p.group);
    people.push(p);
    return p;
  }

  // --- choosing where a walker goes next ---
  function nearestNode(x, z) {
    let best = -1;
    let bestD = Infinity;
    map.all.forEach((n, i) => {
      if (!n.links.length) return;
      const d = (n.x - x) ** 2 + (n.z - z) ** 2;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  }

  function pickDestination(fromIdx) {
    const candidates = [];
    map.all.forEach((n, i) => {
      if (i === fromIdx || !n.links.length) return;
      if (n.kind === 'booth' && n.stallId === focusStallId) return;
      if (walkers.some((w) => w.destIdx === i && n.kind === 'booth')) return;
      const far = Math.hypot(n.x - map.all[fromIdx].x, n.z - map.all[fromIdx].z) > 6;
      if (!far) return;
      if ((n.x - camPos.x) ** 2 + (n.z - camPos.z) ** 2 < 36) return; // not right next to the viewer
      candidates.push(i);
      if (n.kind === 'booth') candidates.push(i, i); // stands are popular
    });
    return candidates.length ? candidates[Math.floor(rnd() * candidates.length)] : -1;
  }

  function planRoute(w) {
    const from = nearestNode(w.group.position.x, w.group.position.z);
    if (from < 0) return false;
    const dest = pickDestination(from);
    if (dest < 0) return false;
    const path = findPath(map, from, dest, camPos);
    if (!path) return false;
    w.destIdx = dest;
    // small sideways offset so people don't all walk the exact same line
    w.route = path.map((i, k) => {
      const n = map.all[i];
      const last = k === path.length - 1;
      return { x: n.x + (last ? 0 : w.laneX), z: n.z + (last ? 0 : w.laneZ) };
    });
    w.routeIndex = 0;
    w.state = 'walk';
    setMoving(w, true);
    return true;
  }

  // --- spawn everyone once the models are in ---
  Promise.all(modelNames.map((n) => loadTemplate(n, mobile))).then((loaded) => {
    if (disposed) return;
    const pool = loaded.filter(Boolean);
    if (!pool.length) return;
    const byName = new Map(pool.map((t) => [t.name, t]));
    const pick = (names) => {
      const ok = names.map((n) => byName.get(n)).filter(Boolean);
      return ok.length ? ok[Math.floor(rnd() * ok.length)] : pool[Math.floor(rnd() * pool.length)];
    };

    // staff behind every booked counter, facing the visitors
    booked.forEach((s, i) => {
      if (s.staffPhoto) return;
      const t = byName.get(STAFF_MODELS[i % STAFF_MODELS.length]) || pick(STAFF_MODELS);
      const p = toWorld(s, -1.15, -0.12);
      const staff = addPerson(t, p.x, FLOOR_Y, p.z, (s.facingAngle || 0) + (rnd() - 0.5) * 0.3);
      staff.role = 'staff';
      staff.stallId = s.id;
    });

    // visitors at the stands: at the touchscreen, by the product, at the counter
    const spots = [
      { lx: -2.33, lz: 1.66, lookX: -2.6, lookZ: 1.15, eyeY: 1.35 }, // using the kiosk screen
      { lx: 2.15, lz: 1.52, lookX: 0.95, lookZ: 0.35, eyeY: 1.0 }, // looking at the product
      { lx: 0.02, lz: 1.08, lookX: -1.15, lookZ: -0.1, eyeY: null, talk: true }, // at the counter's corner, talking to the staff
    ];
    booked.forEach((s) => {
      if (rnd() > browseChance) return;
      const chance = [0.5, 0.5, 0.35]; // kiosk, product, counter
      const chosen = spots.filter((_, k) => rnd() < chance[k] * (mobile ? 0.7 : 1)).slice(0, mobile ? 1 : 2);
      if (!chosen.length) chosen.push(spots[Math.floor(rnd() * 2)]);
      chosen.forEach((spot) => {
        const p = toWorld(s, spot.lx, spot.lz);
        const look = toWorld(s, spot.lookX, spot.lookZ);
        const yaw = Math.atan2(look.x - p.x, look.z - p.z);
        const v = addPerson(pick(ALL_MODELS), p.x, FLOOR_Y, p.z, yaw);
        v.stallId = s.id;
        v.role = 'visitor';
        if (spot.talk) {
          // the staff member and this visitor look at each other
          const staff =
            people.find((o) => o.role === 'staff' && o.stallId === s.id) || photoStaff.find((o) => o.stallId === s.id);
          if (staff) {
            if (staff.role === 'staff') staff.talkTo = v;
            v.talkTo = staff;
          }
        } else {
          v.lookAt = new THREE.Vector3(look.x, spot.eyeY, look.z);
        }
        setMoving(v, false);
      });
    });
    people.forEach((p) => {
      if (p.moving === null) setMoving(p, false);
    });

    // walkers spread over the hall, already on their way somewhere
    const floorNodes = map.all.map((n, i) => i).filter((i) => map.all[i].links.length && map.all[i].kind === 'floor');
    for (let k = 0; k < walkerCount && floorNodes.length; k += 1) {
      const start = map.all[floorNodes[Math.floor(rnd() * floorNodes.length)]];
      const w = addPerson(pick(ALL_MODELS), start.x + (rnd() - 0.5), 0, start.z + (rnd() - 0.5), rnd() * Math.PI * 2);
      w.isWalker = true;
      w.role = 'walker';
      w.pace = 0.88 + rnd() * 0.22;
      w.walk.timeScale = w.pace;
      w.speed = w.template.speed * w.pace;
      w.laneX = (rnd() - 0.5) * 1.2;
      w.laneZ = (rnd() - 0.5) * 1.2;
      w.wait = 0;
      walkers.push(w);
      if (!planRoute(w)) {
        w.state = 'wait';
        w.wait = 1 + rnd() * 3;
        setMoving(w, false);
      }
    }
  });

  // --- per-frame update ---
  const tmp = new THREE.Vector3();
  function updateWalker(w, dt) {
    if (w.state === 'wait' || w.state === 'browse') {
      w.wait -= dt;
      if (w.lookYaw !== undefined) {
        w.yaw = turnToward(w.yaw, w.lookYaw, dt * 1.6);
        w.group.rotation.y = w.yaw;
      }
      const node = map.all[w.destIdx];
      const nearViewer = (w.group.position.x - camPos.x) ** 2 + (w.group.position.z - camPos.z) ** 2 < 25;
      const mustLeave = nearViewer || (w.state === 'browse' && node && node.stallId === focusStallId);
      w.retry = (w.retry || 0) - dt;
      if (w.wait <= 0 || (mustLeave && w.retry <= 0)) {
        w.lookYaw = undefined;
        if (!planRoute(w)) {
          w.wait = 1 + rnd() * 2;
          w.retry = 1;
        }
      }
      return;
    }
    const target = w.route[w.routeIndex];
    const pos = w.group.position;
    let dx = target.x - pos.x;
    let dz = target.z - pos.z;
    const dist = Math.hypot(dx, dz);
    const lastLeg = w.routeIndex === w.route.length - 1;
    if ((!lastLeg && dist < 1.3) || (lastLeg && dist < 0.35)) {
      if (!lastLeg) {
        w.routeIndex += 1;
        return;
      }
      const node = map.all[w.destIdx];
      w.state = node && node.kind === 'booth' && node.stallId !== focusStallId ? 'browse' : 'wait';
      w.wait = w.state === 'browse' ? 5 + rnd() * 9 : rnd() * 2.5;
      if (w.state === 'browse') w.lookYaw = Math.atan2(node.lookX - pos.x, node.lookZ - pos.z);
      setMoving(w, false);
      return;
    }
    // keep a little distance from other people and from the viewer
    let ax = 0;
    let az = 0;
    const push = (ox, oz, radius) => {
      const ex = pos.x - ox;
      const ez = pos.z - oz;
      const d2 = ex * ex + ez * ez;
      if (d2 > 1e-6 && d2 < radius * radius) {
        const d = Math.sqrt(d2);
        const s = (radius - d) / radius;
        ax += (ex / d) * s;
        az += (ez / d) * s;
      }
    };
    people.forEach((o) => {
      if (o !== w) push(o.group.position.x, o.group.position.z, 1.1);
    });
    push(camPos.x, camPos.z, 4.5);
    push(camPos.x, camPos.z, 3.2); // (counted twice: people give the viewer extra room)
    // keep the view clear between the visitor (camera) and the stand being visited
    if (focusFront) {
      const sx = focusFront.x - camPos.x;
      const sz = focusFront.z - camPos.z;
      const len2 = sx * sx + sz * sz || 1e-6;
      const t = THREE.MathUtils.clamp(((pos.x - camPos.x) * sx + (pos.z - camPos.z) * sz) / len2, 0, 1);
      push(camPos.x + sx * t, camPos.z + sz * t, 2.4);
    }
    dx = dx / dist + ax * 1.6;
    dz = dz / dist + az * 1.6;
    const wantYaw = Math.atan2(dx, dz);
    w.yaw = turnToward(w.yaw, wantYaw, dt * 2.4);
    w.group.rotation.y = w.yaw;
    // walk forward the way the body faces (slower while turning sharply)
    let off = wantYaw - w.yaw;
    while (off > Math.PI) off -= Math.PI * 2;
    while (off < -Math.PI) off += Math.PI * 2;
    const step = w.speed * dt * Math.max(0.35, Math.cos(off));
    tmp.set(Math.sin(w.yaw) * step, 0, Math.cos(w.yaw) * step);
    let nx = pos.x + tmp.x;
    let nz = pos.z + tmp.z;
    const rx = nx - camPos.x;
    const rz = nz - camPos.z;
    const rd = Math.hypot(rx, rz);
    if (rd < 3.2 && rd < Math.hypot(pos.x - camPos.x, pos.z - camPos.z)) {
      // drop the part of the step that heads towards the viewer
      const inward = (tmp.x * rx + tmp.z * rz) / (rd || 1);
      nx -= (rx / (rd || 1)) * inward;
      nz -= (rz / (rd || 1)) * inward;
    }
    if (!map.blocked(nx, nz, -0.4)) {
      pos.set(nx, 0, nz);
      w.stuck = 0;
    } else {
      // pressed against something: find another way after a moment
      w.stuck = (w.stuck || 0) + dt;
      if (w.stuck > 1.2) {
        w.stuck = 0;
        if (!planRoute(w)) {
          w.state = 'wait';
          w.wait = 1 + rnd() * 2;
          setMoving(w, false);
        }
      }
    }
    w.walk.timeScale = w.pace * Math.max(0.35, Math.cos(off));
  }

  // --- faces: who looks at whom, smiles and greetings ---
  const headAt = new THREE.Vector3();
  function headOf(o) {
    return headAt.set(o.group.position.x, o.group.position.y + 1.55, o.group.position.z);
  }
  function inFrontOf(p, x, z) {
    const yaw = Math.atan2(x - p.group.position.x, z - p.group.position.z) - p.group.rotation.y;
    return Math.cos(yaw) > 0.2; // within ~78 degrees of where they face
  }
  function updateFace(p, dt, d2) {
    const near = d2 < 81 && inFrontOf(p, camPos.x, camPos.z);
    let target = null;
    let smile;
    if (p.role === 'staff') {
      // staff look at you when you come near their stand, else at the visitor they serve
      const mine = focusStallId === p.stallId;
      if (near || (mine && d2 < 196)) target = camPos;
      else if (p.talkTo) target = headOf(p.talkTo);
      smile = mine ? 0.75 : near ? 0.45 : 0.28;
      if (mine && !p.greeted && d2 < 49) {
        p.greeted = true;
        p.face.greet();
      }
    } else {
      // visitors and passers-by now and then glance at you when you are close
      p.glanceWait -= dt;
      if (p.glance > 0) p.glance -= dt;
      else if (p.glanceWait <= 0 && d2 < 30 && near) {
        p.glance = 1 + rnd() * 1.6;
        p.glanceWait = 5 + rnd() * 6;
      }
      if (p.glance > 0 && near) target = camPos;
      else if (p.talkTo) target = headOf(p.talkTo);
      else if (p.lookAt) target = p.lookAt;
      smile = p.talkTo ? 0.4 : 0.12;
    }
    p.face.update(dt, p.group, target, smile);
  }

  return {
    group: root,
    update(dt, cameraPosition, visitingStallId = null) {
      if (disposed) return;
      if (cameraPosition) camPos.copy(cameraPosition);
      if (visitingStallId !== focusStallId) {
        const s = visitingStallId ? stalls.find((x) => x.id === visitingStallId) : null;
        focusFront = s ? toWorld(s, 0, 2.0) : null;
      }
      if (visitingStallId !== focusStallId) people.forEach((p) => (p.greeted = false));
      focusStallId = visitingStallId;
      walkers.forEach((w) => updateWalker(w, dt));
      photoStaff.forEach((ps) => ps.update(camPos));
      // animate near people every frame, far ones less often
      people.forEach((p) => {
        p.pendingDt += dt;
        p.frame += 1;
        const d2 = p.group.position.distanceToSquared(camPos);
        const every = d2 > 1600 ? 3 : d2 > 400 ? 2 : 1;
        if (p.frame % every === 0) {
          const step = p.pendingDt;
          p.mixer.update(step);
          p.pendingDt = 0;
          if (p.face) {
            if (d2 < FACE_RANGE * FACE_RANGE) updateFace(p, step, d2);
            else p.face.reset();
          }
        }
      });
    },
    dispose() {
      disposed = true;
      people.forEach((p) => {
        p.mixer.stopAllAction();
        p.mixer.uncacheRoot(p.body);
        p.body.traverse((o) => {
          if (o.isSkinnedMesh) o.skeleton.dispose();
        });
        p.blob.geometry.dispose();
        p.blob.material.dispose();
      });
      photoStaff.forEach((ps) => ps.dispose());
      photoStaff.length = 0;
      people.length = 0;
      walkers.length = 0;
      root.removeFromParent();
    },
  };
}

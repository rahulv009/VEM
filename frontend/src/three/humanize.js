import * as THREE from 'three';

// Makes the 3D people feel alive up close: better skin, eye and hair materials, and a
// face that blinks, glances around, looks at the visitor and smiles.
// Works on the Rocketbox "Bip01" face bones (eyelids, eyes, mouth corners, cheeks, brows).
// None of these bones are moved by the walk/idle animations, so the face is set fresh
// every frame from its rest pose; the head and neck are turned on top of the animation.

const FACE_BONES = {
  neck: 'Bip01_Neck',
  head: 'Bip01_Head',
  lEye: 'Bip01_LEye',
  rEye: 'Bip01_REye',
  lTop: 'Bip01_LEyeBlinkTop',
  rTop: 'Bip01_REyeBlinkTop',
  lBottom: 'Bip01_LEyeBlinkBottom',
  rBottom: 'Bip01_REyeBlinkBottom',
  lCorner: 'Bip01_LMouthCorner',
  rCorner: 'Bip01_RMouthCorner',
  lCheek: 'Bip01_LCheek',
  rCheek: 'Bip01_RCheek',
  lInBrow: 'Bip01_LInnerEyebrow',
  rInBrow: 'Bip01_RInnerEyebrow',
  lOutBrow: 'Bip01_LOuterEyebrow',
  rOutBrow: 'Bip01_ROuterEyebrow',
  mBrow: 'Bip01_MMiddleEyebrow',
};

// How far each part moves (metres, in the person's own frame: +x = their left,
// +y = up, +z = forward). Measured on the models so the lids close fully.
const BLINK_TOP = [0, -0.0105, 0.0022];
const BLINK_BOTTOM = [0, 0.0028, 0.0006];
const SMILE_CORNER = [0.0042, 0.0052, -0.0026]; // x is outward for each side
const SMILE_CHEEK = [0.0012, 0.0028, 0.0008];
const BROW_RAISE = [0, 0.0028, 0.0004];

// ---------- materials ----------

const upgraded = new WeakSet();

// Real skin lets light in and scatters it: the shadow side stays soft and turns warm
// instead of going grey like plastic. A cheap version of that for the sun light.
const SKIN_DIFFUSE = `float skinNL = dot( geometryNormal, directLight.direction );
	float skinWrap = saturate( ( skinNL + 0.5 ) / 1.5 );
	vec3 skinScatter = vec3( 1.0, 0.36, 0.22 ) * saturate( skinWrap - saturate( skinNL ) ) * 0.85;
	reflectedLight.directDiffuse += ( vec3( skinWrap ) + skinScatter ) * directLight.color * BRDF_Lambert( material.diffuseColor );`;

// A soft "character light", like the key light a photographer puts on people: it comes
// from above and to the side of the viewer and only lights the people, so faces and
// clothes get shape (nose, cheeks, eye sockets, folds) and the eyes a little sparkle,
// instead of the flat look of the hall's even light. Costs no extra scene lights.
function characterLight(skin) {
  return `
	{
		vec3 keyDir = normalize( vec3( -0.45, 0.62, 0.64 ) );
		float keyNL = dot( normal, keyDir );
		${
      skin
        ? 'float keyWrap = saturate( ( keyNL + 0.25 ) / 1.25 );\n\t\tvec3 keyLight = vec3( 1.0, 0.96, 0.9 ) * ( keyWrap + vec3( 0.9, 0.3, 0.18 ) * saturate( keyWrap - saturate( keyNL ) ) * 0.5 );'
        : 'vec3 keyLight = vec3( 1.0, 0.97, 0.93 ) * saturate( ( keyNL + 0.2 ) / 1.2 );'
    }
		reflectedLight.indirectDiffuse *= 0.55;
		reflectedLight.directDiffuse += keyLight * 0.85 * BRDF_Lambert( material.diffuseColor );
		reflectedLight.directSpecular += vec3( 0.9 ) * saturate( keyNL ) * BRDF_GGX( keyDir, geometryViewDir, normal, material );
	}`;
}

function patchPersonMaterial(mat, skin) {
  mat.onBeforeCompile = (shader) => {
    let fs = shader.fragmentShader;
    if (skin) {
      fs = fs.replace(
        '#include <lights_physical_pars_fragment>',
        THREE.ShaderChunk.lights_physical_pars_fragment.replace(
          'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
          SKIN_DIFFUSE
        )
      );
    }
    fs = fs.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>${characterLight(skin)}`);
    shader.fragmentShader = fs;
  };
  mat.customProgramCacheKey = () => (skin ? 'vem-person-skin' : 'vem-person');
}

/**
 * Better materials for one loaded model (its clones share them).
 * Skin scatters light softly, eyes and lips stay glossy (from the model's roughness map),
 * and hair edges are smoothed.
 */
export function upgradeMaterials(root, { quality = 'desktop' } = {}) {
  const desktop = quality === 'desktop';
  root.traverse((o) => {
    if (!o.isMesh) return;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    const next = list.map((m) => {
      if (!m || upgraded.has(m)) return m;
      const name = (m.name || '').toLowerCase();
      let out = m;
      if (/head/.test(name) && desktop) {
        // skin: slightly weaker reflections than plastic (real skin reflects ~3% of light)
        out = new THREE.MeshPhysicalMaterial();
        THREE.MeshStandardMaterial.prototype.copy.call(out, m);
        out.specularIntensity = 0.6;
        out.ior = 1.4;
        m.dispose();
      }
      patchPersonMaterial(out, /head/.test(name));
      out.metalness = 0;
      if (!out.roughnessMap) out.roughness = /head/.test(name) ? 0.55 : Math.max(0.62, out.roughness ?? 1);
      else out.roughness = 1;
      out.envMapIntensity = /head/.test(name) ? 0.75 : 0.7;
      if (/glasses/.test(name)) {
        // glasses: only the frames (the half see-through lenses are left out)
        out.alphaTest = 0.6;
        out.transparent = false;
        out.side = THREE.DoubleSide;
      } else if (/opacity/.test(name) || out.alphaTest > 0 || out.transparent) {
        // hair, lashes and brows: full strands with soft, non-flickering edges
        out.alphaTest = 0.45;
        out.transparent = false;
        out.alphaToCoverage = desktop;
        out.side = THREE.DoubleSide;
      }
      upgraded.add(out);
      return out;
    });
    o.material = Array.isArray(o.material) ? next : next[0];
  });
}

// ---------- the face ----------

const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _pq = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function approach(current, target, rate, dt) {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

/**
 * A face controller for one person. `body` is the cloned model (its frame is the
 * person's own frame: forward +z). Returns null if the model has no face bones.
 */
export function createFaceRig(body, seed = Math.random()) {
  const bones = {};
  Object.entries(FACE_BONES).forEach(([k, n]) => {
    bones[k] = body.getObjectByName(n) || null;
  });
  if (!bones.head || !bones.lEye || !bones.rEye) return null;

  // rest pose of the face, and the person's axes expressed inside the head
  body.updateMatrixWorld(true);
  const bodyInv = new THREE.Matrix4().copy(body.matrixWorld).invert();
  const headRel = new THREE.Matrix4().multiplyMatrices(bodyInv, bones.head.matrixWorld);
  const headRelInv = new THREE.Matrix4().copy(headRel).invert();
  const toHead = (x, y, z) => new THREE.Vector3(x, y, z).transformDirection(headRelInv);
  const headScale = new THREE.Vector3().setFromMatrixScale(headRel).x || 1;
  // a direction of length `len` metres in the person's frame, as a head-local offset
  const offset = (vec, mirror) => {
    const d = new THREE.Vector3(vec[0] * (mirror ? -1 : 1), vec[1], vec[2]);
    const len = d.length();
    if (len === 0) return d;
    return toHead(d.x, d.y, d.z).multiplyScalar(len / headScale);
  };
  const headUp = toHead(0, 1, 0);
  const headRight = toHead(1, 0, 0); // pitch axis

  const rest = new Map();
  ['lEye', 'rEye', 'lTop', 'rTop', 'lBottom', 'rBottom', 'lCorner', 'rCorner', 'lCheek', 'rCheek', 'lInBrow', 'rInBrow', 'lOutBrow', 'rOutBrow', 'mBrow'].forEach((k) => {
    const b = bones[k];
    if (b) rest.set(k, { p: b.position.clone(), q: b.quaternion.clone() });
  });

  const off = {
    lTop: offset(BLINK_TOP),
    rTop: offset(BLINK_TOP),
    lBottom: offset(BLINK_BOTTOM),
    rBottom: offset(BLINK_BOTTOM),
    lCorner: offset(SMILE_CORNER),
    rCorner: offset(SMILE_CORNER, true),
    lCheek: offset(SMILE_CHEEK),
    rCheek: offset(SMILE_CHEEK, true),
    brow: offset(BROW_RAISE),
  };

  // random but steady per person
  let s = Math.floor(seed * 2147483646) + 1;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  const st = {
    blinkT: 1 + rnd() * 3, // seconds to the next blink
    blinkPhase: -1, // <0: eyes open; 0..1 during a blink
    doubleBlink: false,
    gazeT: 0.5 + rnd() * 2,
    gazeYaw: 0,
    gazePitch: 0,
    headYaw: 0,
    headPitch: 0,
    eyeYaw: 0,
    eyePitch: 0,
    smile: 0.1 + rnd() * 0.15,
    baseSmile: 0.1 + rnd() * 0.15,
    brow: 0,
    nodT: -1,
    active: false,
  };

  function setOffset(key, restKey, vec, amount) {
    const b = bones[key];
    const r = rest.get(restKey || key);
    if (!b || !r) return;
    b.position.copy(r.p).addScaledVector(vec, amount);
  }

  function blinkAmount(dt) {
    if (st.blinkPhase < 0) {
      st.blinkT -= dt;
      if (st.blinkT <= 0) {
        st.blinkPhase = 0;
        st.doubleBlink = rnd() < 0.15;
      }
      return 0;
    }
    st.blinkPhase += dt / 0.2; // a blink takes about 0.2 s
    const t = st.blinkPhase;
    if (t >= 1) {
      st.blinkPhase = -1;
      st.blinkT = st.doubleBlink ? 0.12 : 2 + rnd() * 4;
      st.doubleBlink = false;
      return 0;
    }
    // shut quickly, open a little slower
    return t < 0.35 ? t / 0.35 : t < 0.45 ? 1 : 1 - (t - 0.45) / 0.55;
  }

  // turn a bone by a rotation given in world space (on top of its animated pose)
  function turnWorld(bone, worldRot) {
    bone.parent.getWorldQuaternion(_pq);
    _q2.copy(_pq).invert().multiply(worldRot).multiply(_pq);
    bone.quaternion.premultiply(_q2);
  }

  function applyFace(blink, smile, brow, lookYaw, lookPitch) {
    // eyelids follow the eyes a little when looking down or up
    const lid = THREE.MathUtils.clamp(blink + Math.max(0, -lookPitch) * 0.9, 0, 1);
    setOffset('lTop', null, off.lTop, lid);
    setOffset('rTop', null, off.rTop, lid);
    setOffset('lBottom', null, off.lBottom, blink);
    setOffset('rBottom', null, off.rBottom, blink);
    setOffset('lCorner', null, off.lCorner, smile);
    setOffset('rCorner', null, off.rCorner, smile);
    setOffset('lCheek', null, off.lCheek, smile);
    setOffset('rCheek', null, off.rCheek, smile);
    ['lInBrow', 'rInBrow', 'lOutBrow', 'rOutBrow', 'mBrow'].forEach((k) => setOffset(k, null, off.brow, brow));
    // eyes turn inside the head
    ['lEye', 'rEye'].forEach((k) => {
      const b = bones[k];
      const r = rest.get(k);
      if (!b || !r) return;
      _q.setFromAxisAngle(headUp, lookYaw);
      _q2.setFromAxisAngle(headRight, -lookPitch);
      b.quaternion.copy(_q).multiply(_q2).multiply(r.q);
    });
  }

  return {
    /** Put the face back to rest (eyes open, neutral). */
    reset() {
      if (!st.active) return;
      applyFace(0, 0, 0, 0, 0);
      st.active = false;
    },

    /** A small nod and a warmer smile, e.g. when a visitor walks up. */
    greet() {
      st.nodT = 0;
      st.brow = 1;
    },

    /**
     * Call right after the animation mixer has updated this person.
     * group: the person's group (its rotation.y is their facing)
     * target: world position to look at (the visitor's eyes) or null
     * smile: how much to smile, 0..1
     */
    update(dt, group, target, smile = st.baseSmile) {
      st.active = true;
      const blink = blinkAmount(dt);

      // where to look: at the target if it is in front, else idle glances around
      let wantYaw = 0;
      let wantPitch = 0;
      let looking = false;
      if (target) {
        bones.head.getWorldPosition(_v);
        _v2.copy(target).sub(_v);
        const yaw = wrapAngle(Math.atan2(_v2.x, _v2.z) - group.rotation.y);
        if (Math.abs(yaw) < 1.45) {
          wantYaw = THREE.MathUtils.clamp(yaw, -1.0, 1.0);
          wantPitch = THREE.MathUtils.clamp(Math.atan2(_v2.y, Math.hypot(_v2.x, _v2.z)), -0.35, 0.3);
          looking = true;
        }
      }
      st.gazeT -= dt;
      if (st.gazeT <= 0) {
        // a quick glance somewhere else now and then, even when looking at someone
        st.gazeT = looking ? 1.5 + rnd() * 3 : 0.8 + rnd() * 2.2;
        st.gazeYaw = (rnd() - 0.5) * (looking ? 0.12 : 0.5);
        st.gazePitch = (rnd() - 0.6) * (looking ? 0.06 : 0.18);
      }
      wantYaw += st.gazeYaw;
      wantPitch += st.gazePitch;

      // the head turns most of the way, smoothly; the eyes do the rest, quickly
      st.headYaw = approach(st.headYaw, wantYaw * 0.7, 3.2, dt);
      st.headPitch = approach(st.headPitch, wantPitch * 0.55, 3.2, dt);
      st.eyeYaw = approach(st.eyeYaw, THREE.MathUtils.clamp(wantYaw - st.headYaw, -0.38, 0.38), 18, dt);
      st.eyePitch = approach(st.eyePitch, THREE.MathUtils.clamp(wantPitch - st.headPitch, -0.25, 0.22), 18, dt);

      // a nod: a small dip of the head and back up
      let nod = 0;
      if (st.nodT >= 0) {
        st.nodT += dt / 0.9;
        nod = Math.sin(Math.min(1, st.nodT) * Math.PI) * 0.16;
        if (st.nodT >= 1) st.nodT = -1;
      }
      st.brow = approach(st.brow, 0, 2.2, dt);
      st.smile = approach(st.smile, smile, 2.5, dt);

      // head and neck share the turn (on top of the idle/walk animation)
      const pitchAxis = _v.set(Math.cos(group.rotation.y), 0, -Math.sin(group.rotation.y));
      const yawTotal = st.headYaw;
      const pitchTotal = -st.headPitch + nod;
      if (bones.neck) {
        _q.setFromAxisAngle(UP, yawTotal * 0.4);
        _q2.setFromAxisAngle(pitchAxis, pitchTotal * 0.35);
        turnWorld(bones.neck, _q.multiply(_q2));
        bones.neck.updateWorldMatrix(false, false);
      }
      _q.setFromAxisAngle(UP, yawTotal * (bones.neck ? 0.6 : 1));
      _q2.setFromAxisAngle(pitchAxis, pitchTotal * (bones.neck ? 0.65 : 1));
      turnWorld(bones.head, _q.multiply(_q2));

      applyFace(blink, st.smile, st.brow * 0.8, st.eyeYaw, st.eyePitch);
    },

    /** Test helper: set a fixed expression (blink 0..1, smile 0..1, look at target). */
    pose(group, target, { blink = 0, smile = 0, look = true } = {}) {
      group.updateMatrixWorld(true);
      st.blinkT = 99;
      st.gazeT = 99;
      st.headYaw = 0;
      st.headPitch = 0;
      st.eyeYaw = 0;
      st.eyePitch = 0;
      st.smile = smile;
      const neckQ = bones.neck ? bones.neck.quaternion.clone() : null;
      const headQ = bones.head.quaternion.clone();
      for (let i = 0; i < 40; i += 1) {
        // start each step from the animated pose, as the mixer would
        if (neckQ) bones.neck.quaternion.copy(neckQ);
        bones.head.quaternion.copy(headQ);
        group.updateMatrixWorld(true);
        this.update(0.05, group, look ? target : null, smile);
      }
      applyFace(blink, smile, 0, st.eyeYaw, st.eyePitch);
      group.updateMatrixWorld(true);
    },
  };
}

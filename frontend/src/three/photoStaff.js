import * as THREE from 'three';

// A real person behind a stand's counter, from a cut-out photo (no background), the way
// vFairs shows booth staff. The photo always turns to face the visitor (within limits),
// so it reads as a person standing there rather than a flat sign.
//
// stall.staffPhoto: a data URL (uploaded in Host Studio), a full https:// link, or a path
//   inside the site such as "staff/anita.webp".
// stall.staffPhotoFraming: how much of the person the photo shows:
//   'waist' (head to waist, default), 'knees' (head to knees) or 'full' (whole body).

const HEAD_TOP = 1.72; // metres above the stand floor: an average person
export const STAFF_PHOTO_FRAMING = {
  waist: { label: 'Head to waist', height: 0.82 },
  knees: { label: 'Head to knees', height: 1.24 },
  full: { label: 'Whole body', height: HEAD_TOP },
};

// Where the person stands (stand-local: just behind the counter, facing the aisle)
const SPOT_X = -1.15;
const SPOT_Z = 0.22;
const MAX_TURN = 0.85; // radians either side of the stand's facing

export function resolvePhotoUrl(src) {
  if (!src) return '';
  if (/^(data:|blob:|https?:|\/)/i.test(src)) return src;
  return `${import.meta.env.BASE_URL}${src}`;
}

// Fade out the bottom edge of the photo (it is cut at the waist or knees) so no hard
// line shows if it peeks over the counter.
function addBottomFade(material, fade) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      diffuseColor *= smoothstep( 0.0, ${fade.toFixed(3)}, vMapUv.y ); // colours are premultiplied`
    );
  };
  material.customProgramCacheKey = () => `photo-fade-${fade.toFixed(3)}`;
}

export function createPhotoStaff(stall, floorY = 0.08) {
  const group = new THREE.Group();
  group.name = `staff-photo-${stall.id}`;
  const a = stall.facingAngle || 0;
  group.position.set(
    stall.position.x + SPOT_X * Math.cos(a) + SPOT_Z * Math.sin(a),
    floorY,
    stall.position.z - SPOT_X * Math.sin(a) + SPOT_Z * Math.cos(a)
  );
  group.rotation.y = a;

  const framing = STAFF_PHOTO_FRAMING[stall.staffPhotoFraming] || STAFF_PHOTO_FRAMING.waist;
  // premultiplied texture + matching blending: soft hair edges without dark or light fringes
  const material = new THREE.MeshBasicMaterial({
    transparent: true,
    alphaTest: 0.03,
    toneMapped: false, // show the photo's own colours
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    side: THREE.DoubleSide,
    color: new THREE.Color(0.96, 0.96, 0.96),
  });
  if (stall.staffPhotoFraming !== 'full') addBottomFade(material, 0.08);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  mesh.visible = false; // until the photo is in
  mesh.renderOrder = 2;
  group.add(mesh);

  let disposed = false;
  let texture = null;
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin('anonymous');
  loader.load(
    resolvePhotoUrl(stall.staffPhoto),
    (tex) => {
      if (disposed) {
        tex.dispose();
        return;
      }
      texture = tex;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.premultiplyAlpha = true;
      tex.anisotropy = 4;
      const img = tex.image;
      const aspect = img && img.height ? img.width / img.height : 0.6;
      const h = framing.height;
      const w = h * aspect;
      mesh.scale.set(w, h, 1);
      mesh.position.set(0, HEAD_TOP - h / 2, 0);
      material.map = tex;
      material.needsUpdate = true;
      mesh.visible = true;
    },
    undefined,
    () => {} // a broken link just leaves the counter empty
  );

  const facing = a;
  return {
    group,
    stallId: stall.id,
    role: 'photo',
    /** turn towards the visitor, like a person would */
    update(camPos) {
      let yaw = Math.atan2(camPos.x - group.position.x, camPos.z - group.position.z) - facing;
      while (yaw > Math.PI) yaw -= Math.PI * 2;
      while (yaw < -Math.PI) yaw += Math.PI * 2;
      group.rotation.y = facing + THREE.MathUtils.clamp(yaw, -MAX_TURN, MAX_TURN);
    },
    dispose() {
      disposed = true;
      texture?.dispose();
      material.dispose();
      mesh.geometry.dispose();
      group.removeFromParent();
    },
  };
}

import { buildPremiumBooth } from './premiumBooth';

// Every stall is the modern expo stand from premiumBooth.js, coloured, labelled and
// furnished from the stall's own data (name, colour, kind of products, offerings).
// Tapping any part of a stand visits it.
export function buildExhibitionStall(scene, stall, index, stallInteractiveObjects) {
  const booth = buildPremiumBooth(stall, index);
  booth.name = `stall-${stall.id || index}`;
  booth.userData.stall = stall;
  booth.position.set(stall.position.x, 0, stall.position.z);
  booth.rotation.y = stall.facingAngle || 0;
  booth.traverse((child) => {
    if (child.isMesh) stallInteractiveObjects.set(child, stall);
  });
  scene.add(booth);
  return booth;
}

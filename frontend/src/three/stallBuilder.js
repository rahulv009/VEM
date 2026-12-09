import * as THREE from 'three';
import {
  createBrushedMetalTexture,
  createWoodFloorTexture,
  createSignageTexture,
  createScreenTexture,
} from './textures';

function createRepresentativeFigure(shirtHex, trousersHex) {
  const person = new THREE.Group();

  const trousersMat = new THREE.MeshStandardMaterial({ color: trousersHex || '#1e293b', roughness: 0.78 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.45, metalness: 0.15 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex || '#f8fafc', roughness: 0.62 });
  const lapelMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#d4a17e', roughness: 0.62 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#27303f', roughness: 0.72 });

  [-0.11, 0.11].forEach((xOff) => {
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.072, 0.44, 14), trousersMat);
    thigh.position.set(xOff, 0.66, 0);
    thigh.castShadow = true;
    person.add(thigh);

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.056, 0.42, 14), trousersMat);
    calf.position.set(xOff, 0.25, 0);
    calf.castShadow = true;
    person.add(calf);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.22), shoeMat);
    shoe.position.set(xOff, 0.035, 0.04);
    shoe.castShadow = true;
    person.add(shoe);
  });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.165, 0.62, 16), shirtMat);
  torso.scale.set(1.12, 1, 0.76);
  torso.position.set(0, 1.18, 0);
  torso.castShadow = true;
  person.add(torso);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.022, 10, 18), lapelMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.48, 0.01);
  person.add(collar);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.065, 0.11, 12), skinMat);
  neck.position.set(0, 1.52, 0.01);
  person.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.128, 18, 18), skinMat);
  head.scale.set(0.94, 1.06, 1.0);
  head.position.set(0, 1.67, 0.02);
  head.castShadow = true;
  person.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.134, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    hairMat
  );
  hair.position.set(0, 1.69, 0.01);
  person.add(hair);

  [-0.25, 0.25].forEach((xOff, idx) => {
    const sign = idx === 0 ? -1 : 1;
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.3, 12), shirtMat);
    upperArm.position.set(xOff, 1.31, 0.01);
    upperArm.rotation.z = sign * 0.12;
    upperArm.rotation.x = -0.18;
    upperArm.castShadow = true;
    person.add(upperArm);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.038, 0.28, 12), skinMat);
    forearm.position.set(xOff * 0.94, 1.06, 0.08);
    forearm.rotation.x = -0.52;
    forearm.castShadow = true;
    person.add(forearm);
  });

  return person;
}

function createSportDisplayItem(sportType, accentMat, frameMat) {
  const displayGroup = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.45 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7 });

  if (sportType === 'football') {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 24), whiteMat);
    ball.position.set(0, 0.28, 0);
    ball.castShadow = true;
    displayGroup.add(ball);

    const band1 = new THREE.Mesh(new THREE.TorusGeometry(0.238, 0.016, 8, 24), accentMat);
    band1.position.set(0, 0.28, 0);
    displayGroup.add(band1);

    const band2 = new THREE.Mesh(new THREE.TorusGeometry(0.238, 0.016, 8, 24), darkMat);
    band2.rotation.y = Math.PI / 2;
    band2.position.set(0, 0.28, 0);
    displayGroup.add(band2);
  } else if (sportType === 'racquet') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.26, 12), darkMat);
    handle.position.set(-0.08, 0.16, 0);
    handle.rotation.z = -0.25;
    displayGroup.add(handle);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.26, 10), frameMat);
    shaft.position.set(-0.02, 0.39, 0);
    shaft.rotation.z = -0.25;
    displayGroup.add(shaft);

    const headFrame = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.014, 10, 24), accentMat);
    headFrame.scale.set(0.85, 1.2, 1);
    headFrame.position.set(0.06, 0.66, 0);
    headFrame.rotation.z = -0.25;
    headFrame.castShadow = true;
    displayGroup.add(headFrame);

    const shuttleSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.025, 0.11, 14, 1, true),
      whiteMat
    );
    shuttleSkirt.position.set(0.24, 0.11, 0.08);
    displayGroup.add(shuttleSkirt);

    const shuttleCork = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 12), accentMat);
    shuttleCork.position.set(0.24, 0.05, 0.08);
    displayGroup.add(shuttleCork);
  } else if (sportType === 'cycling') {
    [-0.26, 0.26].forEach((wx) => {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.024, 10, 24), rubberMat);
      tire.position.set(wx, 0.2, 0);
      tire.castShadow = true;
      displayGroup.add(tire);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.01, 8, 24), accentMat);
      rim.position.set(wx, 0.2, 0);
      displayGroup.add(rim);
    });

    const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 10), accentMat);
    topTube.rotation.z = Math.PI / 2;
    topTube.position.set(0, 0.37, 0);
    displayGroup.add(topTube);

    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.28, 10), frameMat);
    fork.position.set(0.21, 0.31, 0);
    fork.rotation.z = 0.28;
    displayGroup.add(fork);

    const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.28, 10), frameMat);
    seatPost.position.set(-0.14, 0.31, 0);
    seatPost.rotation.z = -0.22;
    displayGroup.add(seatPost);
  } else if (sportType === 'fitness') {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.44, 12), frameMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(-0.08, 0.14, 0.04);
    displayGroup.add(bar);

    [-0.24, 0.08].forEach((px) => {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.055, 18), accentMat);
      plate.rotation.z = Math.PI / 2;
      plate.position.set(px, 0.14, 0.04);
      plate.castShadow = true;
      displayGroup.add(plate);
    });

    const kettleBody = new THREE.Mesh(new THREE.SphereGeometry(0.12, 18, 18), darkMat);
    kettleBody.position.set(0.26, 0.14, -0.06);
    kettleBody.castShadow = true;
    displayGroup.add(kettleBody);

    const kettleHandle = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 8, 18, Math.PI), accentMat);
    kettleHandle.position.set(0.26, 0.25, -0.06);
    displayGroup.add(kettleHandle);
  } else if (sportType === 'golf') {
    const bag = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.46, 16), accentMat);
    bag.position.set(-0.12, 0.25, 0);
    bag.rotation.z = 0.14;
    bag.castShadow = true;
    displayGroup.add(bag);

    const clubShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.56, 8), frameMat);
    clubShaft.position.set(-0.06, 0.34, 0.03);
    clubShaft.rotation.z = -0.18;
    displayGroup.add(clubShaft);

    const clubHead = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.045, 0.045), darkMat);
    clubHead.position.set(-0.01, 0.61, 0.03);
    displayGroup.add(clubHead);

    const golfBall = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 16), whiteMat);
    golfBall.position.set(0.2, 0.09, 0.08);
    displayGroup.add(golfBall);
  } else {
    [-0.12, 0.12].forEach((sz, idx) => {
      const shoe = new THREE.Group();
      shoe.position.set(0, 0.05, sz);
      shoe.rotation.y = idx === 0 ? 0.18 : -0.12;

      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.055, 0.13), whiteMat);
      sole.position.set(0, 0.028, 0);
      sole.castShadow = true;
      shoe.add(sole);

      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.085, 0.115), accentMat);
      upper.position.set(-0.01, 0.09, 0);
      upper.castShadow = true;
      shoe.add(upper);

      const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 12), accentMat);
      toeCap.scale.set(1.3, 0.72, 0.98);
      toeCap.position.set(0.14, 0.078, 0);
      shoe.add(toeCap);

      displayGroup.add(shoe);
    });
  }

  return displayGroup;
}

export function buildExhibitionStall(scene, stall, index, stallInteractiveObjects) {
  const stallGroup = new THREE.Group();
  stallGroup.position.set(stall.position.x, 0, stall.position.z);
  stallGroup.rotation.y = stall.facingAngle;

  const boothWidth = 6.2;
  const boothDepth = 4.4;
  const wallHeight = 3.25;
  const boothStyle = stall.boothStyle || 'canopy';

  const accentMat = new THREE.MeshStandardMaterial({ color: stall.accentHex, roughness: 0.42, metalness: 0.22 });
  const secondaryMat = new THREE.MeshStandardMaterial({ color: stall.secondaryHex, roughness: 0.62, metalness: 0.08 });
  const frameMat = new THREE.MeshStandardMaterial({
    map: createBrushedMetalTexture('#2c3849'),
    roughness: 0.42,
    metalness: 0.75,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodFloorTexture(),
    roughness: 0.58,
    metalness: 0.06,
  });

  const platform = new THREE.Mesh(
    new THREE.BoxGeometry(boothWidth + 0.1, 0.045, boothDepth + 0.1),
    new THREE.MeshStandardMaterial({ color: '#3b4554', roughness: 0.82 })
  );
  platform.position.set(0, 0.0225, -0.4);
  platform.receiveShadow = true;
  stallGroup.add(platform);

  const signSubtitle =
    stall.status === 'available'
      ? `AVAILABLE • ₹${Number(stall.price || 5000).toLocaleString('en-IN')}`
      : stall.category;
  const signTex = createSignageTexture(stall.name, signSubtitle, stall.accentHex, stall.secondaryHex);
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.38, metalness: 0.12 });

  if (boothStyle === 'island') {
    // Open 4-post pavilion with floating overhead halo banner (no back wall)
    [
      [-2.7, -2.2],
      [2.7, -2.2],
      [-2.7, 1.4],
      [2.7, 1.4],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.8, 12), frameMat);
      post.position.set(px, 1.9, pz);
      post.castShadow = true;
      stallGroup.add(post);
    });

    const haloFrame = new THREE.Mesh(new THREE.BoxGeometry(boothWidth - 0.2, 0.85, 3.8), frameMat);
    haloFrame.position.set(0, 3.8, -0.4);
    haloFrame.castShadow = true;
    stallGroup.add(haloFrame);

    const haloFront = new THREE.Mesh(new THREE.PlaneGeometry(boothWidth - 0.5, 0.72), signMat);
    haloFront.position.set(0, 3.8, 1.52);
    stallGroup.add(haloFront);

    const haloBack = new THREE.Mesh(new THREE.PlaneGeometry(boothWidth - 0.5, 0.72), signMat);
    haloBack.rotation.y = Math.PI;
    haloBack.position.set(0, 3.8, -2.32);
    stallGroup.add(haloBack);
  } else if (boothStyle === 'tower') {
    // Extra-tall 4.7m central monolith tower with glowing side fins
    const towerCore = new THREE.Mesh(new THREE.BoxGeometry(2.8, 4.7, 0.55), secondaryMat);
    towerCore.position.set(0, 2.35, -2.15);
    towerCore.castShadow = true;
    stallGroup.add(towerCore);

    [-1.48, 1.48].forEach((fx) => {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.75, 0.75), accentMat);
      fin.position.set(fx, 2.37, -2.05);
      fin.castShadow = true;
      stallGroup.add(fin);
    });

    const towerBanner = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 0.78), signMat);
    towerBanner.position.set(0, 4.15, -1.86);
    stallGroup.add(towerBanner);

    const sideSign = new THREE.Mesh(new THREE.PlaneGeometry(boothWidth - 0.5, 0.74), signMat);
    sideSign.position.set(0, 3.25, -1.86);
    stallGroup.add(sideSign);
  } else if (boothStyle === 'kiosk') {
    // Sleek compact curved-edge kiosk with angled arch
    const backdrop = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.75, 0.24), secondaryMat);
    backdrop.position.set(0, 1.375, -2.15);
    backdrop.castShadow = true;
    stallGroup.add(backdrop);

    const accentArch = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.75, 0.34), accentMat);
    accentArch.position.set(0, 3.05, -2.1);
    accentArch.castShadow = true;
    stallGroup.add(accentArch);

    const kioskSign = new THREE.Mesh(new THREE.PlaneGeometry(3.85, 0.65), signMat);
    kioskSign.position.set(0, 3.05, -1.92);
    stallGroup.add(kioskSign);
  } else {
    // Classic Canopy Stall
    const leftBackPanel = new THREE.Mesh(new THREE.BoxGeometry(1.75, wallHeight, 0.22), secondaryMat);
    leftBackPanel.position.set(-2.22, wallHeight / 2, -2.3);
    leftBackPanel.castShadow = true;
    leftBackPanel.receiveShadow = true;
    stallGroup.add(leftBackPanel);

    const rightBackPanel = new THREE.Mesh(new THREE.BoxGeometry(1.75, wallHeight, 0.22), secondaryMat);
    rightBackPanel.position.set(2.22, wallHeight / 2, -2.3);
    rightBackPanel.castShadow = true;
    rightBackPanel.receiveShadow = true;
    stallGroup.add(rightBackPanel);

    const centerLowerPanel = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.88, 0.22), secondaryMat);
    centerLowerPanel.position.set(0, 0.44, -2.3);
    centerLowerPanel.receiveShadow = true;
    stallGroup.add(centerLowerPanel);

    const centerUpperPanel = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.65, 0.22), frameMat);
    centerUpperPanel.position.set(0, wallHeight - 0.325, -2.3);
    stallGroup.add(centerUpperPanel);

    [-1.34, 1.34].forEach((rx) => {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.12, wallHeight, 0.28), accentMat);
      rib.position.set(rx, wallHeight / 2, -2.28);
      rib.castShadow = true;
      stallGroup.add(rib);
    });

    const sideWallDepth = index % 2 === 0 ? 3.2 : 2.75;
    [-boothWidth / 2 + 0.1, boothWidth / 2 - 0.1].forEach((xSide) => {
      const wingLower = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, wallHeight * 0.78, sideWallDepth),
        index % 3 === 0 ? accentMat : secondaryMat
      );
      wingLower.position.set(xSide, (wallHeight * 0.78) / 2, -2.4 + sideWallDepth / 2);
      wingLower.castShadow = true;
      wingLower.receiveShadow = true;
      stallGroup.add(wingLower);

      const wingCap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, sideWallDepth + 0.04), woodMat);
      wingCap.position.set(xSide, wallHeight * 0.78 + 0.04, -2.4 + sideWallDepth / 2);
      wingCap.castShadow = true;
      stallGroup.add(wingCap);
    });

    const headerBeam = new THREE.Mesh(new THREE.BoxGeometry(boothWidth + 0.24, 0.84, 0.38), frameMat);
    headerBeam.position.set(0, wallHeight + 0.36, 1.35);
    stallGroup.add(headerBeam);

    const canopySoffit = new THREE.Mesh(new THREE.BoxGeometry(boothWidth, 0.08, 1.4), frameMat);
    canopySoffit.position.set(0, wallHeight - 0.04, 0.75);
    stallGroup.add(canopySoffit);

    [-boothWidth / 2 + 0.16, boothWidth / 2 - 0.16].forEach((xPillar) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.16, wallHeight + 0.78, 0.16), frameMat);
      pillar.position.set(xPillar, (wallHeight + 0.78) / 2, 1.35);
      pillar.castShadow = true;
      stallGroup.add(pillar);

      const footPlate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.28), accentMat);
      footPlate.position.set(xPillar, 0.06, 1.35);
      stallGroup.add(footPlate);
    });

    const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(boothWidth - 0.36, 0.74), signMat);
    frontSign.position.set(0, wallHeight + 0.36, 1.55);
    stallGroup.add(frontSign);

    const backSign = new THREE.Mesh(new THREE.PlaneGeometry(boothWidth - 0.36, 0.74), signMat);
    backSign.rotation.y = Math.PI;
    backSign.position.set(0, wallHeight + 0.36, 1.15);
    stallGroup.add(backSign);
  }

  const counterX = index % 2 === 0 ? -1.35 : 1.35;
  const counterZ = 0.35;
  const counterGroup = new THREE.Group();
  counterGroup.position.set(counterX, 0, counterZ);

  const kickplate = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.12, 0.62), frameMat);
  kickplate.position.set(0, 0.06, 0);
  counterGroup.add(kickplate);

  const counterBody = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.9, 0.66), accentMat);
  counterBody.position.set(0, 0.57, 0);
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  counterGroup.add(counterBody);

  [-1.04, 1.04].forEach((endX) => {
    const endCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.9, 16), accentMat);
    endCyl.position.set(endX, 0.57, 0);
    endCyl.castShadow = true;
    counterGroup.add(endCyl);
  });

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.065, 0.8), woodMat);
  counterTop.position.set(0, 1.05, 0);
  counterTop.castShadow = true;
  counterGroup.add(counterTop);
  stallGroup.add(counterGroup);

  const plinthX = index % 2 === 0 ? 1.55 : -1.55;
  const plinthZ = -0.45;
  const showcaseGroup = new THREE.Group();
  showcaseGroup.position.set(plinthX, 0, plinthZ);

  const plinthBase = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.86, 0.96), woodMat);
  plinthBase.position.set(0, 0.43, 0);
  plinthBase.castShadow = true;
  plinthBase.receiveShadow = true;
  showcaseGroup.add(plinthBase);

  const plinthTrim = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 1.0), frameMat);
  plinthTrim.position.set(0, 0.885, 0);
  showcaseGroup.add(plinthTrim);

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.14, 20), frameMat);
  pedestal.position.set(0, 0.98, 0);
  showcaseGroup.add(pedestal);

  const sportArtifact = createSportDisplayItem(stall.sportType, accentMat, frameMat);
  sportArtifact.position.set(0, 1.05, 0);
  showcaseGroup.add(sportArtifact);
  stallGroup.add(showcaseGroup);

  const screenTex = createScreenTexture(stall.name, stall.offerings[0], stall.offerings[1], stall.accentHex);
  const screenBezel = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.5, 0.12), frameMat);
  screenBezel.position.set(0, 1.76, -2.14);
  screenBezel.castShadow = true;
  stallGroup.add(screenBezel);

  const screenFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 1.34),
    new THREE.MeshStandardMaterial({
      map: screenTex,
      emissiveMap: screenTex,
      emissive: '#ffffff',
      emissiveIntensity: 0.28,
      roughness: 0.22,
    })
  );
  screenFace.position.set(0, 1.76, -2.075);
  stallGroup.add(screenFace);

  const chairMat = new THREE.MeshStandardMaterial({ color: '#3b4758', roughness: 0.75 });
  const legMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.6, roughness: 0.4 });
  [-0.62, 0.62].forEach((cx) => {
    const chair = new THREE.Group();
    chair.position.set(cx, 0, -1.25);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.56), chairMat);
    seat.position.set(0, 0.4, 0);
    seat.castShadow = true;
    chair.add(seat);

    const back = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.48, 0.11), chairMat);
    back.position.set(0, 0.68, -0.24);
    back.rotation.x = -0.14;
    back.castShadow = true;
    chair.add(back);

    [
      [-0.25, -0.22],
      [0.25, -0.22],
      [-0.25, 0.22],
      [0.25, 0.22],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.34, 8), legMat);
      leg.position.set(lx, 0.17, lz);
      chair.add(leg);
    });

    stallGroup.add(chair);
  });

  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 20), woodMat);
  tableTop.position.set(0, 0.42, -1.25);
  tableTop.castShadow = true;
  stallGroup.add(tableTop);

  const tablePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.18, 0.4, 12), legMat);
  tablePedestal.position.set(0, 0.2, -1.25);
  stallGroup.add(tablePedestal);

  // Sleek Digital Reception Tablet & Accent Totem on Counter (corporate trade-show look)
  const tabletStand = new THREE.Group();
  tabletStand.position.set(counterX, 1.08, counterZ);

  const standBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.22), frameMat);
  standBase.position.set(0, 0.015, 0);
  tabletStand.add(standBase);

  const standNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.24, 10), frameMat);
  standNeck.position.set(0, 0.14, -0.02);
  tabletStand.add(standNeck);

  const tabletBezel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.025), frameMat);
  tabletBezel.position.set(0, 0.28, 0.02);
  tabletBezel.rotation.x = -0.35;
  tabletStand.add(tabletBezel);

  const tabletScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.26),
    new THREE.MeshStandardMaterial({
      color: stall.accentHex,
      emissive: stall.accentHex,
      emissiveIntensity: 0.45,
      roughness: 0.2,
    })
  );
  tabletScreen.position.set(0, 0.28, 0.034);
  tabletScreen.rotation.x = -0.35;
  tabletStand.add(tabletScreen);
  stallGroup.add(tabletStand);

  const spot = new THREE.PointLight('#fffbeb', 0.98, 9.5, 1.4);
  spot.position.set(0, wallHeight - 0.15, 0.4);
  stallGroup.add(spot);

  const welcomeStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 0.18),
    new THREE.MeshStandardMaterial({
      color: stall.accentHex,
      emissive: stall.accentHex,
      emissiveIntensity: 0.22,
      roughness: 0.55,
    })
  );
  welcomeStrip.rotation.x = -Math.PI / 2;
  welcomeStrip.position.set(0, 0.012, 1.85);
  stallGroup.add(welcomeStrip);

  stallGroup.traverse((child) => {
    if (child.isMesh) {
      stallInteractiveObjects.set(child, stall);
    }
  });

  scene.add(stallGroup);
  return stallGroup;
}

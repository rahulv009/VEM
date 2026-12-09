import * as THREE from 'three';
import {
  createArchitecturalWallTexture,
  createCarpetTexture,
  createCarpetBumpTexture,
  createHaloRingTexture,
  createMarbleTileTexture,
  createSponsorWallTexture,
  createWallPanelTexture,
  createBrushedMetalTexture,
  createAisleMarkerTexture,
} from './textures';

export const HALL_WIDTH = 28;
export const HALL_LENGTH = 44;
export const HALL_HEIGHT = 8.4;

export function getHallSkyColor(hallTheme) {
  switch (hallTheme) {
    case 'convention':
      return '#dbeafe';
    case 'luxury-dark':
      return '#090d16';
    case 'outdoor':
      return '#bae6fd';
    default:
      return '#1e293b';
  }
}

export function buildConventionHall(scene, hallThemeObj = {}) {
  const theme = hallThemeObj.hallTheme || 'sports-dome';
  const layoutType = hallThemeObj.layoutType || 'aisle';
  const trackColor = hallThemeObj.trackColor || (theme === 'convention' ? '#334155' : '#1e3a5f');
  const hallTitle = (hallThemeObj.name || 'EXHIBITION HALL').toUpperCase();
  const stalls = Array.isArray(hallThemeObj.stalls) ? hallThemeObj.stalls : [];
  const stallCount = stalls.length || 6;

  const hallWidth = layoutType === 'ring' ? Math.max(36, stallCount * 3.6) : HALL_WIDTH;
  const hallLength =
    layoutType === 'ring'
      ? Math.max(36, stallCount * 3.6)
      : Math.max(HALL_LENGTH, Math.ceil(stallCount / 2) * 11 + 14);

  const isDark = theme === 'luxury-dark';
  const hemiSky = isDark ? '#cbd5e1' : '#ffffff';
  const hemiGround = isDark ? '#1e293b' : '#64748b';
  const hemiIntensity = isDark ? 0.78 : 1.18;

  const hemiLight = new THREE.HemisphereLight(hemiSky, hemiGround, hemiIntensity);
  hemiLight.position.set(0, HALL_HEIGHT + 4, 0);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight('#fffbeb', isDark ? 0.85 : 1.05);
  dirLight.position.set(8, HALL_HEIGHT + 4, 10);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 1024;
  dirLight.shadow.mapSize.height = 1024;
  dirLight.shadow.camera.near = 1;
  dirLight.shadow.camera.far = 55;
  const d = 22;
  dirLight.shadow.camera.left = -d;
  dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d;
  dirLight.shadow.camera.bottom = -d;
  dirLight.shadow.bias = -0.0005;
  scene.add(dirLight);

  const fillLight = new THREE.DirectionalLight('#e0f2fe', 0.48);
  fillLight.position.set(-8, HALL_HEIGHT, -12);
  scene.add(fillLight);

  // Polished Marble / Stone / Carpet Floor
  const carpetTex = createCarpetTexture();
  const carpetBump = createCarpetBumpTexture();
  const floorMap =
    theme === 'sports-dome'
      ? createMarbleTileTexture('#cbd5e1', '#94a3b8')
      : isDark
      ? createMarbleTileTexture('#0f172a', '#1e293b')
      : theme === 'outdoor'
      ? createMarbleTileTexture('#e2e8f0', '#94a3b8')
      : createMarbleTileTexture('#f1f5f9', '#cbd5e1');

  const floorMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: theme === 'sports-dome' && layoutType === 'aisle' ? floorMap : floorMap,
    bumpMap: carpetBump,
    bumpScale: 0.01,
    roughness: isDark ? 0.25 : 0.35,
    metalness: isDark ? 0.25 : 0.08,
  });
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(hallWidth, hallLength), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  // Center Walkway / Plaza
  const runnerMat = new THREE.MeshStandardMaterial({
    color: trackColor,
    map: carpetTex,
    bumpMap: carpetBump,
    bumpScale: 0.012,
    roughness: 0.85,
  });

  if (layoutType === 'ring') {
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(9.5, 48), runnerMat);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(0, 0.005, 0);
    plaza.receiveShadow = true;
    scene.add(plaza);

    const ringBorder = new THREE.Mesh(
      new THREE.RingGeometry(9.3, 9.6, 48),
      new THREE.MeshStandardMaterial({
        color: isDark ? '#38bdf8' : '#fbbf24',
        emissive: isDark ? '#0284c7' : '#f59e0b',
        emissiveIntensity: 0.45,
        roughness: 0.35,
      })
    );
    ringBorder.rotation.x = -Math.PI / 2;
    ringBorder.position.set(0, 0.008, 0);
    scene.add(ringBorder);
  } else if (layoutType === 'u-shape') {
    const plaza = new THREE.Mesh(new THREE.PlaneGeometry(11.5, hallLength - 10), runnerMat);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(0, 0.004, 0);
    plaza.receiveShadow = true;
    scene.add(plaza);
  } else {
    const centerTrack = new THREE.Mesh(new THREE.PlaneGeometry(4.6, hallLength - 4), runnerMat);
    centerTrack.rotation.x = -Math.PI / 2;
    centerTrack.position.set(0, 0.004, 0);
    centerTrack.receiveShadow = true;
    scene.add(centerTrack);

    const lineColor = isDark ? '#38bdf8' : '#f8fafc';
    const laneLineMat = new THREE.MeshStandardMaterial({
      color: lineColor,
      emissive: isDark ? '#0ea5e9' : '#000000',
      emissiveIntensity: 0.4,
      roughness: 0.5,
    });
    [-2.25, 2.25].forEach((xLane) => {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.01, hallLength - 5), laneLineMat);
      line.position.set(xLane, 0.007, 0);
      line.receiveShadow = true;
      scene.add(line);
    });
  }

  // Architectural Perimeter Walls
  const wallTex = createWallPanelTexture();
  const wallMap = isDark
    ? createArchitecturalWallTexture('#0f172a', 'rgba(56, 189, 248, 0.14)')
    : theme === 'sports-dome'
    ? wallTex
    : createArchitecturalWallTexture('#f8fafc', 'rgba(30, 41, 59, 0.08)');

  const wallMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: wallMap,
    roughness: 0.72,
    metalness: 0.06,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    map: createBrushedMetalTexture('#334155'),
    roughness: 0.4,
    metalness: 0.75,
  });

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(hallWidth, HALL_HEIGHT, 0.5), wallMat);
  backWall.position.set(0, HALL_HEIGHT / 2, -hallLength / 2);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(hallWidth, HALL_HEIGHT, 0.5), wallMat);
  frontWall.position.set(0, HALL_HEIGHT / 2, hallLength / 2);
  scene.add(frontWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, HALL_HEIGHT, hallLength), wallMat);
  leftWall.position.set(-hallWidth / 2, HALL_HEIGHT / 2, 0);
  leftWall.receiveShadow = true;
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, HALL_HEIGHT, hallLength), wallMat);
  rightWall.position.set(hallWidth / 2, HALL_HEIGHT / 2, 0);
  rightWall.receiveShadow = true;
  scene.add(rightWall);

  // 2nd-Level Mezzanine Balcony Ledge + Glass Railing (like reference images)
  const balconyY = 4.35;
  const glassRailMat = new THREE.MeshStandardMaterial({
    color: '#93c5fd',
    transparent: true,
    opacity: 0.32,
    roughness: 0.15,
    metalness: 0.2,
  });

  // Left & Right Mezzanine walkways + glass rails
  [-hallWidth / 2 + 1.1, hallWidth / 2 - 1.1].forEach((bx, idx) => {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.22, hallLength - 2), trimMat);
    deck.position.set(bx, balconyY, 0);
    scene.add(deck);

    const railX = idx === 0 ? bx + 0.85 : bx - 0.85;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, hallLength - 2), glassRailMat);
    glass.position.set(railX, balconyY + 0.55, 0);
    scene.add(glass);

    const handrail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, hallLength - 2), trimMat);
    handrail.position.set(railX, balconyY + 1.02, 0);
    scene.add(handrail);
  });

  // Back Mezzanine walkway + glass rail
  const backDeck = new THREE.Mesh(new THREE.BoxGeometry(hallWidth - 2, 0.22, 1.8), trimMat);
  backDeck.position.set(0, balconyY, -hallLength / 2 + 1.1);
  scene.add(backDeck);

  const backGlass = new THREE.Mesh(new THREE.BoxGeometry(hallWidth - 2, 0.9, 0.05), glassRailMat);
  backGlass.position.set(0, balconyY + 0.55, -hallLength / 2 + 1.95);
  scene.add(backGlass);

  // Geodesic Glass Skylight Dome Ceiling
  const domeRadius = Math.max(hallWidth, hallLength) * 0.68;
  const skyDomeMat = new THREE.MeshBasicMaterial({
    color: isDark ? '#0f172a' : '#bae6fd',
    side: THREE.BackSide,
  });
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(domeRadius, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
    skyDomeMat
  );
  skyDome.position.set(0, HALL_HEIGHT - 1.5, 0);
  scene.add(skyDome);

  const geodesicGrid = new THREE.Mesh(
    new THREE.IcosahedronGeometry(domeRadius - 0.35, 3),
    new THREE.MeshBasicMaterial({
      color: isDark ? '#1e293b' : '#475569',
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    })
  );
  geodesicGrid.position.set(0, HALL_HEIGHT - 1.5, 0);
  scene.add(geodesicGrid);

  // Center Suspended 360° Branded Halo Ring (like "NETWORKING" in reference image 3!)
  const haloTex = createHaloRingTexture(hallTitle, 'VIRTUAL EXHIBITION HALL');
  const haloMat = new THREE.MeshStandardMaterial({
    map: haloTex,
    emissiveMap: haloTex,
    emissive: '#ffffff',
    emissiveIntensity: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.3,
  });
  const haloRing = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 1.25, 48, 1, true), haloMat);
  haloRing.position.set(0, 6.2, layoutType === 'ring' ? 0 : 2);
  scene.add(haloRing);

  const haloCap = new THREE.Mesh(
    new THREE.RingGeometry(4.3, 4.65, 48),
    new THREE.MeshStandardMaterial({ color: '#0f172a', side: THREE.DoubleSide })
  );
  haloCap.rotation.x = Math.PI / 2;
  haloCap.position.set(0, 6.82, layoutType === 'ring' ? 0 : 2);
  scene.add(haloCap);

  // Sponsor & Exhibitor Brand Logo Wall on Far Back Wall (like reference image 3!)
  if (stalls.length > 0) {
    const sponsorTex = createSponsorWallTexture(stalls, `${hallTitle} • EXHIBITORS`);
    const sponsorFrame = new THREE.Mesh(new THREE.BoxGeometry(8.6, 4.3, 0.16), trimMat);
    sponsorFrame.position.set(0, 2.55, -hallLength / 2 + 0.35);
    scene.add(sponsorFrame);

    const sponsorBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(8.2, 4.0),
      new THREE.MeshStandardMaterial({
        map: sponsorTex,
        emissiveMap: sponsorTex,
        emissive: '#ffffff',
        emissiveIntensity: 0.25,
        roughness: 0.3,
      })
    );
    sponsorBoard.position.set(0, 2.55, -hallLength / 2 + 0.45);
    scene.add(sponsorBoard);
  }

  // Hanging Overhead Branded Banners
  const bannerTex = createAisleMarkerTexture(`${hallTitle} • WELCOME`);
  const bannerBoard = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 1.05, 0.12),
    new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.35 })
  );
  bannerBoard.position.set(0, 4.7, Math.min(18, hallLength / 2 - 2.5));
  scene.add(bannerBoard);

  [-2.0, 2.0].forEach((ox) => {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.6, 8), trimMat);
    rod.position.set(ox, 6.4, Math.min(18, hallLength / 2 - 2.5));
    scene.add(rod);
  });

  // =========================================================================
  // INTERIOR DETAILS: Central Info Desk, Lounge Clusters, Planters & Screens
  // =========================================================================
  const infoZ = layoutType === 'ring' ? 0 : -Math.min(15.5, hallLength / 2 - 5.5);
  const infoGroup = new THREE.Group();
  infoGroup.position.set(0, 0, infoZ);

  const infoBaseMat = new THREE.MeshStandardMaterial({
    color: isDark ? '#1e293b' : '#f8fafc',
    roughness: 0.35,
    metalness: 0.15,
  });
  const infoGlowMat = new THREE.MeshStandardMaterial({
    color: isDark ? '#38bdf8' : '#2563eb',
    emissive: isDark ? '#0ea5e9' : '#3b82f6',
    emissiveIntensity: 0.55,
  });

  // Circular Reception Desk with glowing LED plinth ring
  const deskRing = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.2, 0.12, 36), infoGlowMat);
  deskRing.position.set(0, 0.06, 0);
  infoGroup.add(deskRing);

  const deskCounter = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.95, 0.92, 36, 1, true), infoBaseMat);
  deskCounter.position.set(0, 0.52, 0);
  infoGroup.add(deskCounter);

  const deskTop = new THREE.Mesh(new THREE.RingGeometry(1.25, 2.0, 36), trimMat);
  deskTop.rotation.x = -Math.PI / 2;
  deskTop.position.set(0, 0.99, 0);
  infoGroup.add(deskTop);

  // Center Digital Info Board rising from the desk
  const infoLabelTex = createAisleMarkerTexture('INFORMATION • EVENT GUIDE');
  const infoBoard = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 1.35, 0.12),
    new THREE.MeshStandardMaterial({
      map: infoLabelTex,
      emissiveMap: infoLabelTex,
      emissive: '#ffffff',
      emissiveIntensity: 0.25,
      roughness: 0.3,
    })
  );
  infoBoard.position.set(0, 1.75, 0);
  infoGroup.add(infoBoard);
  scene.add(infoGroup);

  // Networking Lounge Seating Clusters (sofas + coffee tables)
  const sofaMat = new THREE.MeshStandardMaterial({ color: isDark ? '#334155' : '#475569', roughness: 0.7 });
  const tableMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.3, metalness: 0.2 });
  const loungeZ = layoutType === 'ring' ? 5.2 : 16.5;

  [-5.8, 5.8].forEach((lx) => {
    const lounge = new THREE.Group();
    lounge.position.set(lx, 0, loungeZ);

    const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 20), tableMat);
    tableTop.position.set(0, 0.45, 0);
    tableTop.castShadow = true;
    lounge.add(tableTop);

    const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.22, 0.44, 12), trimMat);
    tableLeg.position.set(0, 0.22, 0);
    lounge.add(tableLeg);

    [-1.1, 1.1].forEach((sx) => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.36, 1.35), sofaMat);
      seat.position.set(sx, 0.22, 0);
      seat.castShadow = true;
      lounge.add(seat);

      const back = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 1.35), sofaMat);
      back.position.set(sx + (sx < 0 ? -0.26 : 0.26), 0.52, 0);
      back.castShadow = true;
      lounge.add(back);
    });

    scene.add(lounge);
  });

  // Architectural Planter Boxes with Layered Foliage
  const planterBoxMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.72 });
  const foliageMat1 = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.75 });
  const foliageMat2 = new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.78 });

  [
    [-11.8, 17.5],
    [11.8, 17.5],
    [-11.8, -17.5],
    [11.8, -17.5],
  ].forEach(([px, pz]) => {
    const planter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 0.9), planterBoxMat);
    planter.position.set(px, 0.275, pz);
    planter.castShadow = true;
    scene.add(planter);

    [-0.55, 0, 0.55].forEach((ox, i) => {
      const bush = new THREE.Mesh(
        new THREE.DodecahedronGeometry(i === 1 ? 0.48 : 0.36, 1),
        i % 2 === 0 ? foliageMat1 : foliageMat2
      );
      bush.position.set(px + ox, 0.8 + (i === 1 ? 0.14 : 0), pz);
      bush.castShadow = true;
      scene.add(bush);
    });
  });

  // Hanging Digital Event Billboards (Agenda & Live Highlights)
  [
    { text: 'LIVE AGENDA • KEYNOTE & BRAND DEMOS', x: -5.2, z: 6.5 },
    { text: 'WELCOME TO THE 3D EXHIBITION HALL', x: 5.2, z: 6.5 },
  ].forEach((scr) => {
    const scrTex = createAisleMarkerTexture(scr.text);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.05, 0.1), trimMat);
    frame.position.set(scr.x, 5.15, scr.z);
    scene.add(frame);

    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 0.9),
      new THREE.MeshStandardMaterial({
        map: scrTex,
        emissiveMap: scrTex,
        emissive: '#ffffff',
        emissiveIntensity: 0.28,
      })
    );
    face.position.set(scr.x, 5.15, scr.z + 0.06);
    scene.add(face);
  });
}

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { buildConventionHall, getHallSkyColor, HALL_LENGTH, HALL_WIDTH } from '../three/hallBuilder';
import { buildExhibitionStall } from '../three/stallBuilder';

const EYE_HEIGHT = 1.65;

function normalizeAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export const ExhibitionCanvas = forwardRef(function ExhibitionCanvas(
  { activeHall, stalls, shellRef, freeLook = false, onLoadProgress, onLocationChange, onArriveAtStall, onArriveCenter, onTapStall },
  ref
) {
  const canvasRef = useRef(null);
  const stallsRef = useRef(stalls);
  stallsRef.current = stalls;
  const activeHallRef = useRef(activeHall);
  activeHallRef.current = activeHall;
  const freeLookRef = useRef(freeLook);
  freeLookRef.current = freeLook;
  const sceneRef = useRef(null);
  const worldGroupRef = useRef(null);
  const interactiveRef = useRef({ map: new Map(), meshes: [] });

  const callbacksRef = useRef({
    onLoadProgress,
    onLocationChange,
    onArriveAtStall,
    onArriveCenter,
    onTapStall,
  });
  callbacksRef.current = {
    onLoadProgress,
    onLocationChange,
    onArriveAtStall,
    onArriveCenter,
    onTapStall,
  };

  const simRef = useRef({
    mode: 'DOME_ENTRY',
    position: new THREE.Vector3(0, EYE_HEIGHT, 20.4),
    yaw: 0,
    pitch: 0,
    domeEntryProgress: 0,
    walkCurve: null,
    walkProgress: 0,
    walkDuration: 2.2,
    walkStartYaw: 0,
    walkTargetYaw: 0,
    walkBobPhase: 0,
    visitingStall: null,
    isPointerDragging: false,
    pointerMovedDistance: 0,
    lastPointerX: 0,
    lastPointerY: 0,
  });

  useImperativeHandle(ref, () => ({
    walkToStall(index) {
      const list = stallsRef.current;
      const safeIndex = ((index % list.length) + list.length) % list.length;
      const stall = list[safeIndex];
      if (!stall) return;

      const sim = simRef.current;
      const start = new THREE.Vector3(sim.position.x, EYE_HEIGHT, sim.position.z);
      const end = new THREE.Vector3(stall.viewPoint.x, EYE_HEIGHT, stall.viewPoint.z);
      const points = [start];

      const sameSide = (start.x < -1.5 && end.x < -1.5) || (start.x > 1.5 && end.x > 1.5);
      const dist = start.distanceTo(end);

      if (sameSide && dist > 1.0) {
        const midZ = (start.z + end.z) * 0.5;
        const aislePull = start.x < 0 ? -2.1 : 2.1;
        points.push(new THREE.Vector3(aislePull, EYE_HEIGHT, midZ));
      } else if (!sameSide && dist > 2.5) {
        const midZ1 = start.z + (end.z - start.z) * 0.35;
        const midZ2 = start.z + (end.z - start.z) * 0.65;
        points.push(new THREE.Vector3(start.x * 0.25, EYE_HEIGHT, midZ1));
        points.push(new THREE.Vector3(end.x * 0.25, EYE_HEIGHT, midZ2));
      }

      points.push(end);
      const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.45);
      const length = curve.getLength();

      sim.visitingStall = stall;
      sim.walkCurve = curve;
      sim.walkDuration = Math.max(1.35, Math.min(3.4, length / 4.2));
      sim.walkProgress = 0;
      sim.walkStartYaw = sim.yaw;

      const dx = stall.viewPoint.lookX - stall.viewPoint.x;
      const dz = stall.viewPoint.lookZ - stall.viewPoint.z;
      sim.walkTargetYaw = Math.atan2(-dx, -dz);
      sim.mode = 'WALK_TO_STALL';
      callbacksRef.current.onLocationChange?.(`Going to ${stall.name}...`);
    },

    walkToHallCenter() {
      const sim = simRef.current;
      const layout = activeHallRef.current?.layoutType || 'aisle';
      const targetZ = layout === 'ring' ? 0 : layout === 'u-shape' ? 6 : 12.5;
      const start = new THREE.Vector3(sim.position.x, EYE_HEIGHT, sim.position.z);
      const end = new THREE.Vector3(0, EYE_HEIGHT, targetZ);
      const points = [start];

      if (start.distanceTo(end) > 3 && Math.abs(start.x) > 1.5) {
        points.push(new THREE.Vector3(start.x * 0.3, EYE_HEIGHT, (start.z + end.z) * 0.5));
      }
      points.push(end);

      const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.45);
      const length = curve.getLength();

      sim.visitingStall = null;
      sim.walkCurve = curve;
      sim.walkDuration = Math.max(1.2, Math.min(3.0, length / 4.2));
      sim.walkProgress = 0;
      sim.walkStartYaw = sim.yaw;
      sim.walkTargetYaw = 0;
      sim.mode = 'WALK_TO_STALL';
      callbacksRef.current.onLocationChange?.('Going to the hall entrance...');
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const skyHex = getHallSkyColor(activeHallRef.current?.hallTheme);
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(skyHex);
    scene.fog = new THREE.Fog(skyHex, 26, 58);

    const camera = new THREE.PerspectiveCamera(
      58,
      Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight),
      0.1,
      90
    );
    camera.position.copy(simRef.current.position);
    camera.rotation.order = 'YXZ';

    let renderer = null;
    let isWebGLReady = false;
    let lastViewportW = 0;
    let lastViewportH = 0;

    function getShellDimensions() {
      const shellEl = shellRef?.current;
      const rect = shellEl ? shellEl.getBoundingClientRect() : null;
      // Use the real size (no minimums) so phones in landscape are never stretched
      const w = Math.max(
        1,
        Math.floor((rect && rect.width) || (shellEl && shellEl.clientWidth) || window.innerWidth || 1024)
      );
      const h = Math.max(
        1,
        Math.floor((rect && rect.height) || (shellEl && shellEl.clientHeight) || window.innerHeight || 768)
      );
      return { shellEl, w, h };
    }

    // Phones (iOS/Android) get a lighter render: fewer pixels and no soft shadows
    const isTouchDevice =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);

    function getPixelRatio(w) {
      const dpr = window.devicePixelRatio || 1;
      if (isTouchDevice || w < 640) return Math.min(dpr, 1.5);
      return Math.min(dpr, 2);
    }

    // Keep roughly the same sideways view on every screen shape:
    // portrait phones get a wider lens, wide desktops keep the normal one.
    function getVerticalFov(aspect) {
      const targetHorizontalFov = (62 * Math.PI) / 180;
      const vFov = (2 * Math.atan(Math.tan(targetHorizontalFov / 2) / aspect) * 180) / Math.PI;
      return Math.max(50, Math.min(80, vFov));
    }

    function renderFallbackFloorplan() {
      const ctx2d = canvas.getContext('2d');
      if (!ctx2d) return;

      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width || window.innerWidth));
      const h = Math.max(1, Math.floor(rect.height || window.innerHeight));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      ctx2d.fillStyle = '#1e293b';
      ctx2d.fillRect(0, 0, w, h);

      const padX = Math.min(48, w * 0.08);
      const padY = Math.min(110, h * 0.16);
      const mapW = Math.max(120, w - padX * 2);
      const mapH = Math.max(160, h - padY * 2);

      ctx2d.fillStyle = '#2d3540';
      ctx2d.fillRect(padX, padY, mapW, mapH);
      ctx2d.strokeStyle = '#64748b';
      ctx2d.lineWidth = 2;
      ctx2d.strokeRect(padX, padY, mapW, mapH);

      ctx2d.fillStyle = 'rgba(148, 163, 184, 0.12)';
      ctx2d.fillRect(padX + mapW * 0.36, padY, mapW * 0.28, mapH);

      stallsRef.current.forEach((stall) => {
        const nx = (stall.position.x + HALL_WIDTH / 2) / HALL_WIDTH;
        const nz = (stall.position.z + HALL_LENGTH / 2) / HALL_LENGTH;
        const bx = padX + nx * mapW - 36;
        const by = padY + nz * mapH - 22;

        ctx2d.fillStyle = stall.accentHex;
        ctx2d.fillRect(bx, by, 72, 44);
        ctx2d.fillStyle = '#ffffff';
        ctx2d.font = 'bold 11px Inter, sans-serif';
        ctx2d.fillText(stall.name, bx + 6, by + 18);
      });

      const sim = simRef.current;
      const vx = padX + ((sim.position.x + HALL_WIDTH / 2) / HALL_WIDTH) * mapW;
      const vz = padY + ((sim.position.z + HALL_LENGTH / 2) / HALL_LENGTH) * mapH;
      ctx2d.fillStyle = '#fbbf24';
      ctx2d.beginPath();
      ctx2d.arc(vx, vz, 8, 0, Math.PI * 2);
      ctx2d.fill();
    }

    function syncDynamicLayout() {
      const { shellEl, w, h } = getShellDimensions();
      // short = phone held sideways; compact = phone held upright (or Phone Preview frame)
      const isShort = h < 520 && w > h;
      const isCompact = w < 640 && !isShort;

      if (shellEl) {
        shellEl.classList.toggle('is-compact-ui', isCompact);
        shellEl.classList.toggle('is-short-ui', isShort);
      }

      const aspect = w / Math.max(1, h);
      camera.fov = getVerticalFov(aspect);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();

      if (w !== lastViewportW || h !== lastViewportH) {
        lastViewportW = w;
        lastViewportH = h;
        if (renderer && isWebGLReady) {
          renderer.setPixelRatio(getPixelRatio(w));
          renderer.setSize(w, h, false);
        } else {
          renderFallbackFloorplan();
        }
      }
    }

    try {
      const { w, h } = getShellDimensions();
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
      });
      renderer.setPixelRatio(getPixelRatio(w));
      renderer.setSize(w, h, false);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = isTouchDevice ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      isWebGLReady = true;
      lastViewportW = w;
      lastViewportH = h;
    } catch {
      isWebGLReady = false;
    }

    const worldGroup = new THREE.Group();
    worldGroupRef.current = worldGroup;
    scene.add(worldGroup);

    callbacksRef.current.onLoadProgress?.(25, 'Building exhibition hall...');
    buildConventionHall(worldGroup, activeHallRef.current);

    const stallInteractiveObjects = new Map();
    callbacksRef.current.onLoadProgress?.(65, 'Constructing exhibition stalls...');
    stallsRef.current.forEach((stall, idx) => {
      buildExhibitionStall(worldGroup, stall, idx, stallInteractiveObjects);
    });
    interactiveRef.current = {
      map: stallInteractiveObjects,
      meshes: Array.from(stallInteractiveObjects.keys()),
    };

    let shellObserver = null;
    if (typeof ResizeObserver !== 'undefined' && shellRef?.current) {
      shellObserver = new ResizeObserver(syncDynamicLayout);
      shellObserver.observe(shellRef.current);
    }
    syncDynamicLayout();

    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2();

    function onPointerDown(e) {
      const sim = simRef.current;
      if (sim.mode === 'DOME_ENTRY') return;
      sim.isPointerDragging = true;
      sim.lastPointerX = e.clientX;
      sim.lastPointerY = e.clientY;
      sim.pointerMovedDistance = 0;
    }

    function hitStallAt(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObjects(interactiveRef.current.meshes, false);
      return hits.length > 0 ? interactiveRef.current.map.get(hits[0].object) : null;
    }

    let lastHoverCheck = 0;
    function onPointerMove(e) {
      const sim = simRef.current;
      if (!sim.isPointerDragging) {
        // Show a hand cursor over stalls so it is obvious they can be clicked
        if (e.pointerType === 'mouse' && isWebGLReady && e.target === canvas && sim.mode !== 'DOME_ENTRY') {
          const t = performance.now();
          if (t - lastHoverCheck > 60) {
            lastHoverCheck = t;
            canvas.style.cursor = hitStallAt(e.clientX, e.clientY) ? 'pointer' : 'default';
          }
        }
        return;
      }
      const dx = e.clientX - sim.lastPointerX;
      const dy = e.clientY - sim.lastPointerY;
      sim.lastPointerX = e.clientX;
      sim.lastPointerY = e.clientY;
      sim.pointerMovedDistance += Math.hypot(dx, dy);

      if (freeLookRef.current && (sim.mode === 'IDLE' || sim.mode === 'VISITING')) {
        sim.yaw -= dx * 0.0042;
        sim.pitch = Math.max(-0.28, Math.min(0.28, sim.pitch - dy * 0.0025));
      }
    }

    function onPointerUp(e) {
      const sim = simRef.current;
      if (!sim.isPointerDragging) return;
      sim.isPointerDragging = false;

      // Without free look, any short press counts as a tap, so shaky hands still work.
      // Fingers wobble more than a mouse, so touch gets a little more room.
      const tapLimit = freeLookRef.current ? (e.pointerType === 'touch' ? 14 : 8) : 30;
      if (sim.pointerMovedDistance < tapLimit && isWebGLReady && sim.mode !== 'DOME_ENTRY') {
        const hitStall = hitStallAt(e.clientX, e.clientY);
        if (hitStall) {
          const idx = stallsRef.current.findIndex((s) => s.id === hitStall.id);
          if (idx !== -1) callbacksRef.current.onTapStall?.(idx);
        }
      }
    }

    // Android/iOS cancel a touch when the browser takes over a gesture: end the drag cleanly
    function onPointerCancel() {
      simRef.current.isPointerDragging = false;
    }

    // iOS reports the new size a moment after rotating, so re-measure after a short delay too
    let orientationTimer = 0;
    function onOrientationChange() {
      syncDynamicLayout();
      clearTimeout(orientationTimer);
      orientationTimer = setTimeout(syncDynamicLayout, 350);
    }

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('resize', syncDynamicLayout);
    window.addEventListener('orientationchange', onOrientationChange);
    window.visualViewport?.addEventListener('resize', syncDynamicLayout);

    callbacksRef.current.onLoadProgress?.(100, 'Ready to explore.');

    let rafId = 0;
    let lastTime = performance.now();

    function animate(now) {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const sim = simRef.current;

      if (sim.mode === 'DOME_ENTRY') {
        sim.domeEntryProgress = Math.min(1, sim.domeEntryProgress + dt * 0.48);
        const t = sim.domeEntryProgress;
        const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

        const startZ = 20.4;
        const endZ = 14.5;
        sim.position.x = 0;
        sim.position.z = startZ + (endZ - startZ) * ease;
        sim.yaw = Math.sin(ease * Math.PI) * 0.12;
        sim.pitch = Math.sin(ease * Math.PI) * 0.05;
        sim.walkBobPhase += dt * 6.5;

        const bobOffset = Math.sin(sim.walkBobPhase) * 0.015;
        camera.position.set(sim.position.x, EYE_HEIGHT + bobOffset, sim.position.z);
        camera.rotation.y = sim.yaw;
        camera.rotation.x = sim.pitch;
        camera.rotation.z = 0;

        if (sim.domeEntryProgress >= 1) {
          sim.position.set(0, EYE_HEIGHT, endZ);
          sim.yaw = 0;
          sim.pitch = 0;
          sim.mode = 'IDLE';
          camera.position.copy(sim.position);
          camera.rotation.set(0, 0, 0);
          callbacksRef.current.onLocationChange?.('Tap any stall to visit it');
        }
      } else if (sim.mode === 'WALK_TO_STALL' && sim.walkCurve) {
        sim.walkProgress = Math.min(1, sim.walkProgress + dt / sim.walkDuration);
        const t = sim.walkProgress;
        const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

        const pos = sim.walkCurve.getPointAt(ease);
        const tangent = sim.walkCurve.getTangentAt(Math.min(0.999, ease));
        sim.position.copy(pos);

        const pathYaw = Math.atan2(-tangent.x, -tangent.z);
        let desiredYaw = pathYaw;
        if (ease < 0.25) {
          const blend = ease / 0.25;
          const smoothBlend = blend * blend * (3 - 2 * blend);
          desiredYaw = sim.walkStartYaw + normalizeAngle(pathYaw - sim.walkStartYaw) * smoothBlend;
        } else if (ease > 0.62) {
          const blend = (ease - 0.62) / 0.38;
          const smoothBlend = blend * blend * (3 - 2 * blend);
          desiredYaw = pathYaw + normalizeAngle(sim.walkTargetYaw - pathYaw) * smoothBlend;
        }

        sim.yaw = desiredYaw;
        sim.pitch *= 1 - Math.min(1, dt * 6);
        sim.walkBobPhase += dt * 7.5;
        const bobEnvelope = Math.sin(Math.PI * ease);
        const bobOffset = Math.sin(sim.walkBobPhase) * 0.012 * bobEnvelope;

        camera.position.set(sim.position.x, EYE_HEIGHT + bobOffset, sim.position.z);
        camera.rotation.y = sim.yaw;
        camera.rotation.x = sim.pitch;
        camera.rotation.z = 0;

        if (sim.walkProgress >= 1) {
          sim.yaw = sim.walkTargetYaw;
          sim.pitch = 0;
          camera.position.set(sim.position.x, EYE_HEIGHT, sim.position.z);
          camera.rotation.set(0, sim.yaw, 0);

          if (sim.visitingStall) {
            sim.mode = 'VISITING';
            callbacksRef.current.onArriveAtStall?.(sim.visitingStall);
          } else {
            sim.mode = 'IDLE';
            callbacksRef.current.onArriveCenter?.();
          }
        }
      } else if (sim.mode === 'VISITING') {
        const gentleSway = sim.isPointerDragging ? 0 : Math.sin(now * 0.0012) * 0.012;
        camera.rotation.y = sim.yaw + gentleSway;
        camera.rotation.x = sim.pitch;
        camera.rotation.z = 0;
      } else {
        camera.rotation.y = sim.yaw;
        camera.rotation.x = sim.pitch;
        camera.rotation.z = 0;
      }

      if (renderer && isWebGLReady) {
        renderer.render(scene, camera);
      } else {
        renderFallbackFloorplan();
      }
    }

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      shellObserver?.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      window.removeEventListener('resize', syncDynamicLayout);
      window.removeEventListener('orientationchange', onOrientationChange);
      window.visualViewport?.removeEventListener('resize', syncDynamicLayout);
      clearTimeout(orientationTimer);
      renderer?.dispose();
    };
  }, [shellRef]);

  // Live rebuild when hall switches, custom shops are added, or exhibitor customizes a shop
  useEffect(() => {
    const worldGroup = worldGroupRef.current;
    const scene = sceneRef.current;
    if (!worldGroup) return;

    if (scene) {
      const skyHex = getHallSkyColor(activeHall?.hallTheme);
      scene.background = new THREE.Color(skyHex);
      scene.fog = new THREE.Fog(skyHex, 26, 58);
    }

    while (worldGroup.children.length > 0) {
      worldGroup.remove(worldGroup.children[0]);
    }

    buildConventionHall(worldGroup, activeHall);
    const nextMap = new Map();
    stalls.forEach((stall, idx) => {
      buildExhibitionStall(worldGroup, stall, idx, nextMap);
    });
    interactiveRef.current = {
      map: nextMap,
      meshes: Array.from(nextMap.keys()),
    };
  }, [activeHall, stalls]);

  return <canvas id="exhibition-canvas" ref={canvasRef} aria-label="3D Virtual Exhibition Dome" />;
});

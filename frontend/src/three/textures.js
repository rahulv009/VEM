import * as THREE from 'three';

export function createCarpetTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2d3540';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 18000; i++) {
    const x = (i * 97 + (i % 13) * 19) % 512;
    const y = (i * 211 + Math.floor(i / 512) * 37) % 512;
    const tone = i % 3;
    if (tone === 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.032)';
      ctx.fillRect(x, y, 2, 1);
    } else if (tone === 1) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.055)';
      ctx.fillRect(x, y, 1, 2);
    } else {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.024)';
      ctx.fillRect(x, y, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 28);
  tex.anisotropy = 4;
  return tex;
}

export function createCarpetBumpTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 8000; i++) {
    const x = (i * 61) % 256;
    const y = (i * 139) % 256;
    ctx.fillStyle = i % 2 === 0 ? '#9c9c9c' : '#646464';
    ctx.fillRect(x, y, 2, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 34);
  return tex;
}

export function createWallPanelTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#cfd5dd';
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = 'rgba(51, 65, 85, 0.14)';
  ctx.fillRect(126, 0, 2, 512);
  ctx.fillRect(255, 0, 2, 512);
  ctx.fillRect(384, 0, 2, 512);

  ctx.fillStyle = 'rgba(30, 41, 59, 0.18)';
  ctx.fillRect(0, 340, 512, 3);

  for (let i = 0; i < 6500; i++) {
    const x = (i * 89) % 512;
    const y = (i * 173) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(30,41,59,0.04)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 2);
  return tex;
}

export function createWoodFloorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#9c7347';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 8) {
    const wave = Math.sin(y * 0.045) * 8;
    ctx.fillStyle = y % 16 === 0 ? 'rgba(58, 36, 16, 0.16)' : 'rgba(245, 222, 179, 0.07)';
    ctx.fillRect(0, y, 512, 4);
    ctx.strokeStyle = 'rgba(69, 43, 18, 0.12)';
    ctx.beginPath();
    ctx.moveTo(0, y + 2);
    ctx.bezierCurveTo(170, y + wave, 340, y - wave, 512, y + 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

export function createBrushedMetalTexture(baseHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex || '#334155';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)';
    ctx.fillRect(0, y, 256, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createSignageTexture(companyName, categoryText, accentHex, secondaryHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 1024, 256);
  grad.addColorStop(0, secondaryHex || '#16202e');
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 26, 256);
  ctx.fillRect(26, 232, 998, 24);

  const isLightBg =
    secondaryHex === '#f1f5f9' || secondaryHex === '#fefce8' || secondaryHex === '#f8fafc';
  ctx.fillStyle = isLightBg ? '#0f172a' : '#ffffff';
  ctx.font = 'bold 78px Inter, system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(companyName, 64, 98);

  ctx.fillStyle = isLightBg ? '#334155' : '#cbd5e1';
  ctx.font = '600 32px Inter, system-ui, sans-serif';
  ctx.fillText(categoryText, 66, 174);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

export function createScreenTexture(companyName, itemOne, itemTwo, accentHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 460;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 768, 460);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 768, 14);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 44px Inter, system-ui, sans-serif';
  ctx.fillText(companyName, 44, 78);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '500 28px Inter, system-ui, sans-serif';
  ctx.fillText(`• ${itemOne}`, 48, 165);
  ctx.fillText(`• ${itemTwo}`, 48, 225);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 22px Inter, system-ui, sans-serif';
  ctx.fillText('FEATURED EXHIBITOR • VIRTUAL BOOTH', 48, 392);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

export function createAisleMarkerTexture(labelText) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 220;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 1024, 220);

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 1004, 200);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 38px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labelText, 512, 112);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

export function createMarbleTileTexture(baseHex = '#e2e8f0', groutHex = '#cbd5e1') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle architectural stone variation per tile
  const tileSize = 128;
  for (let gx = 0; gx < 512; gx += tileSize) {
    for (let gy = 0; gy < 512; gy += tileSize) {
      const shade = ((gx + gy) / tileSize) % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.035)';
      ctx.fillStyle = shade;
      ctx.fillRect(gx, gy, tileSize, tileSize);
    }
  }

  // Crisp grout lines
  ctx.fillStyle = groutHex;
  for (let i = 0; i <= 512; i += tileSize) {
    ctx.fillRect(i, 0, 2, 512);
    ctx.fillRect(0, i, 512, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 14);
  tex.anisotropy = 4;
  return tex;
}

export function createArchitecturalWallTexture(baseHex = '#f1f5f9', slatHex = 'rgba(15, 23, 42, 0.08)') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Vertical architectural acoustic slats
  ctx.fillStyle = slatHex;
  for (let x = 0; x < 512; x += 32) {
    ctx.fillRect(x, 0, 3, 512);
  }

  // Horizontal dado rail seam
  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.fillRect(0, 360, 512, 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 1);
  tex.anisotropy = 4;
  return tex;
}

export function createHaloRingTexture(title = 'VIRTUAL EXHIBITION', subtitle = 'LIVE 3D EXPO HALL') {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 2048, 0);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.5, '#1e3a5f');
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 2048, 256);

  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, 0, 2048, 10);
  ctx.fillRect(0, 246, 2048, 10);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${title}   •   ${subtitle}`, 1024, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.anisotropy = 4;
  return tex;
}

export function createSponsorWallTexture(stalls = [], hallTitle = 'FEATURED BRANDS') {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 1024, 512);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(hallTitle, 512, 54);

  const items = stalls.slice(0, 6);
  const cols = 3;
  const cardW = 280;
  const cardH = 140;
  const gapX = 36;
  const gapY = 32;
  const startX = (1024 - (cols * cardW + (cols - 1) * gapX)) / 2;
  const startY = 100;

  items.forEach((s, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = startX + col * (cardW + gapX);
    const y = startY + row * (cardH + gapY);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, cardW, cardH);

    ctx.fillStyle = s.accentHex || '#2563eb';
    ctx.fillRect(x, y, 16, cardH);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 28px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText((s.name || 'Brand').slice(0, 14), x + 32, y + 62);

    ctx.fillStyle = '#475569';
    ctx.font = '600 18px Inter, system-ui, sans-serif';
    ctx.fillText((s.category || 'Exhibitor').slice(0, 22), x + 32, y + 102);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

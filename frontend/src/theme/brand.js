// Event branding (vFairs-style): logo, banner and two brand colours set by the host.
// Everything is applied through CSS variables on #app-shell, so every screen follows it.

export const DEFAULT_BRAND = {
  primaryColor: '#1d4ed8',
  accentColor: '#f59e0b',
  logoUrl: '',
  bannerUrl: '',
};

export const BRAND_PRESETS = [
  { label: 'Royal', primaryColor: '#1d4ed8', accentColor: '#f59e0b' },
  { label: 'Emerald', primaryColor: '#047857', accentColor: '#facc15' },
  { label: 'Crimson', primaryColor: '#b91c1c', accentColor: '#fbbf24' },
  { label: 'Violet', primaryColor: '#6d28d9', accentColor: '#22d3ee' },
  { label: 'Midnight', primaryColor: '#0f172a', accentColor: '#38bdf8' },
  { label: 'Sunset', primaryColor: '#c2410c', accentColor: '#0ea5e9' },
];

function normalizeHex(hex, fallback) {
  if (typeof hex !== 'string') return fallback;
  const v = hex.trim();
  if (/^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(v)) {
    return `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`.toLowerCase();
  }
  return fallback;
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex([r, g, b]) {
  return `#${[r, g, b].map((c) => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, '0')).join('')}`;
}

// amount > 0 mixes towards white, amount < 0 towards black
export function mixHex(hex, amount) {
  const rgb = hexToRgb(hex);
  const target = amount >= 0 ? 255 : 0;
  const t = Math.abs(amount);
  return rgbToHex(rgb.map((c) => c + (target - c) * t));
}

function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Pick dark or white text, whichever reads better on the colour
export function readableTextOn(hex) {
  const l = relativeLuminance(hex);
  const contrastWhite = 1.05 / (l + 0.05);
  const contrastDark = (l + 0.05) / 0.0496; // #0f172a
  return contrastDark >= contrastWhite ? '#0f172a' : '#ffffff';
}

export function resolveBrand(eventConfig) {
  return {
    primaryColor: normalizeHex(eventConfig?.primaryColor, DEFAULT_BRAND.primaryColor),
    accentColor: normalizeHex(eventConfig?.accentColor, DEFAULT_BRAND.accentColor),
    logoUrl: eventConfig?.logoUrl || '',
    bannerUrl: eventConfig?.bannerUrl || '',
  };
}

export function brandStyleVars(eventConfig) {
  const { primaryColor, accentColor } = resolveBrand(eventConfig);
  return {
    '--brand-primary': primaryColor,
    '--brand-primary-dark': mixHex(primaryColor, -0.35),
    '--brand-primary-tint': mixHex(primaryColor, 0.88),
    '--brand-on-primary': readableTextOn(primaryColor),
    '--brand-accent': accentColor,
    '--brand-accent-tint': mixHex(accentColor, 0.82),
    '--brand-on-accent': readableTextOn(accentColor),
  };
}

export function getInitials(name) {
  const words = String(name || 'Event')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
  return (words[0]?.[0] || 'E').toUpperCase() + (words[1]?.[0] || '').toUpperCase();
}

// Shrink an uploaded image so it stays small enough to save (localStorage / API body)
export function readImageFile(file, { maxWidth, maxHeight, type = 'image/jpeg', quality = 0.85 }) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please choose an image file (PNG, JPG, WEBP or SVG).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that image.'));
    reader.onload = () => {
      const src = reader.result;
      if (file.type === 'image/svg+xml') {
        resolve(src);
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Could not read that image.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width, maxHeight / img.height);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL(type, quality));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

import { useRef, useState } from 'react';
import { STAFF_PHOTO_FRAMING, resolvePhotoUrl } from '../three/photoStaff';

// Host Studio / My Booth → "Booth staff photo": a photo of a real person who then stands
// behind the stand's counter in 3D (instead of the 3D staff member), like vFairs booths.

const MAX_SIDE = 900; // pixels: sharp enough for any screen, small enough to save

function loadImage(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please choose a photo (PNG, JPG or WEBP).'));
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read that photo.'));
    };
    img.src = url;
  });
}

// Remove a plain background (a wall or backdrop): start from the photo's edges and take
// away everything that has about the same colour as the edges. Returns how much was removed.
function removePlainBackground(data, w, h) {
  const n = w * h;
  const px = (i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
  // colour of the background: the middle value of the edge pixels
  const edge = [];
  for (let x = 0; x < w; x += 2) edge.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y += 2) edge.push(y * w, y * w + w - 1);
  const chan = [0, 1, 2].map((c) => edge.map((i) => data[i * 4 + c]).sort((p, q) => p - q));
  const ref = chan.map((list) => list[Math.floor(list.length / 2)]);
  // how much the background colour varies along the edges (lighting on the wall)
  let spread = 0;
  edge.forEach((i) => {
    const [r, g, b] = px(i);
    spread += Math.hypot(r - ref[0], g - ref[1], b - ref[2]);
  });
  spread /= edge.length;
  const tol = Math.min(80, Math.max(34, spread * 2.4 + 22));
  const near = (i) => {
    const o = i * 4;
    return Math.hypot(data[o] - ref[0], data[o + 1] - ref[1], data[o + 2] - ref[2]) < tol;
  };

  const bg = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0;
  let tail = 0;
  edge.forEach((i) => {
    if (!bg[i] && near(i)) {
      bg[i] = 1;
      queue[tail++] = i;
    }
  });
  while (head < tail) {
    const i = queue[head++];
    const x = i % w;
    const y = (i - x) / w;
    const visit = (j) => {
      if (!bg[j] && near(j)) {
        bg[j] = 1;
        queue[tail++] = j;
      }
    };
    if (x > 0) visit(i - 1);
    if (x < w - 1) visit(i + 1);
    if (y > 0) visit(i - w);
    if (y < h - 1) visit(i + w);
  }

  // soft 1-2 pixel edge so hair and shoulders are not cut with a hard line
  for (let i = 0; i < n; i += 1) {
    if (bg[i]) {
      data[i * 4 + 3] = 0;
      continue;
    }
    const x = i % w;
    const y = (i - x) / w;
    let around = 0;
    let count = 0;
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        const xx = x + dx;
        const yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        count += 1;
        around += bg[yy * w + xx];
      }
    }
    if (around) data[i * 4 + 3] = Math.round(data[i * 4 + 3] * (1 - (around / count) * 0.75));
  }
  return tail / n;
}

/**
 * Prepare an uploaded staff photo: remove a plain background if it has one, trim the
 * empty space around the person, shrink it, and guess how much of the body it shows.
 */
export async function processStaffPhoto(file) {
  const img = await loadImage(file);
  const scale = Math.min(1, 1400 / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const image = ctx.getImageData(0, 0, w, h);
  const { data } = image;

  // already a cut-out (transparent background)?
  let clear = 0;
  for (let i = 3; i < data.length; i += 4 * 7) if (data[i] < 200) clear += 1;
  const isCutout = clear / (data.length / (4 * 7)) > 0.03;

  let warning = '';
  if (!isCutout) {
    const removed = removePlainBackground(data, w, h);
    if (removed < 0.12 || removed > 0.92) {
      warning =
        'The background could not be removed well. For the best look, use a photo in front of a plain wall, or a cut-out PNG (for example made with remove.bg).';
    }
  }
  ctx.putImageData(image, 0, 0);

  // trim to the person
  let x0 = w;
  let y0 = h;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (data[(y * w + x) * 4 + 3] > 24) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) throw new Error('No person was found in that photo. Please try another photo.');
  const cw = x1 - x0 + 1;
  const ch = y1 - y0 + 1;
  const outScale = Math.min(1, MAX_SIDE / Math.max(cw, ch));
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(cw * outScale));
  out.height = Math.max(1, Math.round(ch * outScale));
  out.getContext('2d').drawImage(canvas, x0, y0, cw, ch, 0, 0, out.width, out.height);

  let dataUrl = out.toDataURL('image/webp', 0.86);
  if (!dataUrl.startsWith('data:image/webp')) dataUrl = out.toDataURL('image/png');

  // a standing person is about 0.3x as wide as tall, head-to-waist about 0.75x
  const aspect = cw / ch;
  const framing = aspect < 0.42 ? 'full' : aspect < 0.62 ? 'knees' : 'waist';
  return { dataUrl, framing, warning };
}

export function StaffPhotoPicker({ value, framing, onChange, onFramingChange }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  async function pick(file) {
    setBusy(true);
    setNote('');
    try {
      const result = await processStaffPhoto(file);
      onChange(result.dataUrl);
      onFramingChange(result.framing);
      setNote(result.warning || 'Photo ready. Press "Save & Update 3D" to put this person behind the counter.');
    } catch (err) {
      setNote(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4 space-y-3">
      <div>
        <span className="block text-xs font-bold uppercase text-slate-500">Booth staff photo</span>
        <p className="text-sm text-slate-600 mt-0.5">
          A real person stands behind your counter in 3D, instead of the 3D staff member. Use a photo of one person
          facing the camera. A plain wall behind them is removed automatically.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div
          className="shrink-0 w-24 h-32 rounded-xl border border-slate-300 overflow-hidden flex items-end justify-center"
          style={{
            backgroundColor: '#fff',
            backgroundImage:
              'linear-gradient(45deg,#e2e8f0 25%,transparent 25%,transparent 75%,#e2e8f0 75%),linear-gradient(45deg,#e2e8f0 25%,transparent 25%,transparent 75%,#e2e8f0 75%)',
            backgroundSize: '14px 14px',
            backgroundPosition: '0 0,7px 7px',
          }}
        >
          {value ? (
            <img src={resolvePhotoUrl(value)} alt="Booth staff" className="max-w-full max-h-full object-contain" draggable={false} />
          ) : (
            <span className="text-xs text-slate-400 px-2 pb-12 text-center">3D staff</span>
          )}
        </div>
        <div className="flex flex-col gap-2 min-w-0 flex-1">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
              className="min-h-[44px] px-4 rounded-xl brand-bg text-sm font-semibold cursor-pointer"
            >
              {busy ? 'Preparing photo...' : value ? 'Change photo' : 'Upload photo'}
            </button>
            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setNote('Photo removed. Press "Save & Update 3D" to bring back the 3D staff member.');
                }}
                className="min-h-[44px] px-4 rounded-xl bg-white border border-slate-300 text-slate-700 text-sm font-semibold cursor-pointer"
              >
                Remove
              </button>
            )}
          </div>
          {value && (
            <label className="block">
              <span className="block text-xs font-bold uppercase text-slate-500 mb-1">The photo shows</span>
              <select
                value={framing || 'waist'}
                onChange={(e) => onFramingChange(e.target.value)}
                className="w-full max-w-[220px] h-10 rounded-xl border border-slate-300 px-2 text-sm bg-white"
              >
                {Object.entries(STAFF_PHOTO_FRAMING).map(([id, f]) => (
                  <option key={id} value={id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) pick(file);
          }}
        />
      </div>
      {note && (
        <p className="text-sm text-slate-700" role="status">
          {note}
        </p>
      )}
    </div>
  );
}

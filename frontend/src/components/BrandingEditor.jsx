import { useRef, useState } from 'react';
import { BRAND_PRESETS, brandStyleVars, readImageFile } from '../theme/brand';
import { BrandMark } from './BrandMark';

// Host Studio → Fair Setup → Branding: logo, banner and brand colours, with a live preview.

function ImagePicker({ label, hint, value, onPick, onClear, onLinkChange, previewClass, imgClass }) {
  const inputRef = useRef(null);
  const isDataUrl = value.startsWith('data:');

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
        <span className="block text-xs font-bold uppercase text-slate-500">{label}</span>
        <span className="text-xs text-slate-400">{hint}</span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className={`shrink-0 rounded-xl border border-dashed border-slate-300 bg-slate-50 overflow-hidden flex items-center justify-center ${previewClass}`}>
          {value ? (
            <img src={value} alt="" className={imgClass} draggable={false} />
          ) : (
            <span className="text-xs text-slate-400 px-2 text-center">No image</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="min-h-[44px] px-4 rounded-xl brand-bg text-sm font-semibold cursor-pointer"
          >
            {value ? 'Change' : 'Upload'}
          </button>
          {value && (
            <button
              type="button"
              onClick={onClear}
              className="min-h-[44px] px-4 rounded-xl bg-white border border-slate-300 text-slate-700 text-sm font-semibold cursor-pointer"
            >
              Remove
            </button>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) onPick(file);
          }}
        />
      </div>

      <input
        type="url"
        inputMode="url"
        value={isDataUrl ? '' : value}
        onChange={(e) => onLinkChange(e.target.value)}
        placeholder={isDataUrl ? 'Uploaded image in use (or paste a link to replace it)' : 'or paste an image link (https://...)'}
        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
      />
    </div>
  );
}

function ColorField({ label, value, onChange }) {
  const [text, setText] = useState(value);
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    setText(value);
  }

  return (
    <label className="block min-w-0">
      <span className="block text-xs font-bold uppercase text-slate-500 mb-1">{label}</span>
      <span className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-2 py-1.5">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-10 h-9 shrink-0 rounded-lg border-0 bg-transparent cursor-pointer p-0"
          aria-label={`${label} picker`}
        />
        <input
          type="text"
          value={text}
          maxLength={7}
          onChange={(e) => {
            const v = e.target.value.trim();
            setText(v);
            if (/^#[0-9a-f]{6}$/i.test(v)) onChange(v.toLowerCase());
          }}
          className="flex-1 min-w-0 border-0 bg-transparent px-1 text-sm font-mono uppercase focus:outline-none"
          aria-label={`${label} hex code`}
        />
      </span>
    </label>
  );
}

export function BrandingEditor({ eventName, tagline, value, onChange, onError }) {
  const [busy, setBusy] = useState('');
  const previewVars = brandStyleVars(value);

  async function pick(kind, file) {
    setBusy(kind);
    try {
      const dataUrl =
        kind === 'logo'
          ? await readImageFile(file, { maxWidth: 480, maxHeight: 240, type: 'image/png' })
          : await readImageFile(file, { maxWidth: 1920, maxHeight: 800, type: 'image/jpeg', quality: 0.82 });
      onChange(kind === 'logo' ? { logoUrl: dataUrl } : { bannerUrl: dataUrl });
    } catch (err) {
      onError?.(err.message);
    } finally {
      setBusy('');
    }
  }

  return (
    <fieldset className="min-w-0 rounded-2xl border border-slate-200 p-3.5 sm:p-4 space-y-4">
      <legend className="px-1.5 text-sm font-bold text-slate-900">Branding</legend>

      {/* Live preview */}
      <div style={previewVars} className="rounded-xl overflow-hidden border border-slate-200 shadow-sm" aria-label="Branding preview">
        <div className="flex items-center gap-2 px-3 py-2 bg-white border-b border-slate-200">
          <BrandMark eventConfig={{ name: eventName, logoUrl: value.logoUrl }} size={28} />
          <span className="min-w-0 text-sm font-bold text-slate-900 truncate">{eventName || 'Your event'}</span>
          <span className="ml-auto brand-bg text-xs font-semibold px-2.5 py-1 rounded-lg shrink-0">Host Studio</span>
        </div>
        <div className="relative brand-hero h-32 sm:h-36 flex items-end">
          {value.bannerUrl && (
            <>
              <img src={value.bannerUrl} alt="" className="absolute inset-0 w-full h-full object-cover" draggable={false} />
              <div className="absolute inset-0 brand-hero-shade" />
            </>
          )}
          <div className="relative p-3 space-y-1.5 min-w-0">
            <div className="text-white font-bold text-lg leading-tight truncate">{eventName || 'Your event'}</div>
            {tagline && <div className="text-white/80 text-xs truncate">{tagline}</div>}
            <span className="inline-block brand-accent-bg text-xs font-bold px-3 py-1.5 rounded-lg">▶ Start the Guided Tour</span>
          </div>
        </div>
      </div>

      <ImagePicker
        label={busy === 'logo' ? 'Event logo (processing…)' : 'Event logo'}
        hint="PNG with transparent background works best"
        value={value.logoUrl}
        onPick={(file) => pick('logo', file)}
        onClear={() => onChange({ logoUrl: '' })}
        onLinkChange={(v) => onChange({ logoUrl: v })}
        previewClass="w-20 h-14"
        imgClass="max-w-full max-h-full object-contain"
      />

      <ImagePicker
        label={busy === 'banner' ? 'Lobby banner (processing…)' : 'Lobby banner'}
        hint="Wide image, about 1600 × 600"
        value={value.bannerUrl}
        onPick={(file) => pick('banner', file)}
        onClear={() => onChange({ bannerUrl: '' })}
        onLinkChange={(v) => onChange({ bannerUrl: v })}
        previewClass="w-28 h-14"
        imgClass="w-full h-full object-cover"
      />

      <div className="space-y-2">
        <span className="block text-xs font-bold uppercase text-slate-500">Colour themes</span>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {BRAND_PRESETS.map((p) => {
            const active = p.primaryColor === value.primaryColor && p.accentColor === value.accentColor;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => onChange({ primaryColor: p.primaryColor, accentColor: p.accentColor })}
                className={`min-h-[44px] flex flex-col items-center gap-1 rounded-xl border p-2 cursor-pointer ${
                  active ? 'border-slate-900 ring-2 ring-slate-900/10' : 'border-slate-200 hover:border-slate-400'
                }`}
                aria-pressed={active}
              >
                <span className="flex">
                  <span className="w-5 h-5 rounded-full border-2 border-white shadow" style={{ backgroundColor: p.primaryColor }} />
                  <span className="w-5 h-5 -ml-1.5 rounded-full border-2 border-white shadow" style={{ backgroundColor: p.accentColor }} />
                </span>
                <span className="text-xs font-semibold text-slate-700">{p.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3">
        <ColorField label="Main colour" value={value.primaryColor} onChange={(v) => onChange({ primaryColor: v })} />
        <ColorField label="Highlight colour" value={value.accentColor} onChange={(v) => onChange({ accentColor: v })} />
      </div>
    </fieldset>
  );
}

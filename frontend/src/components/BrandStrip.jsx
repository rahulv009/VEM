import { useEffect, useRef } from 'react';

export function BrandStrip({ stalls, currentStallIndex, onSelectCenter, onSelectStall }) {
  const activeRef = useRef(null);

  useEffect(() => {
    if (activeRef.current) {
      activeRef.current.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [currentStallIndex]);

  return (
    <div
      id="brand-strip"
      className="brand-strip-scroll flex items-center sm:justify-center gap-2 overflow-x-auto pb-0.5"
      role="group"
      aria-label="Select a Brand Stall"
    >
      <button
        type="button"
        ref={currentStallIndex < 0 ? activeRef : null}
        onClick={onSelectCenter}
        className={`brand-pill shrink-0 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-semibold text-lg border border-slate-300 cursor-pointer ${
          currentStallIndex < 0 ? 'is-active' : ''
        }`}
      >
        Whole Hall
      </button>

      {stalls.map((stall, index) => {
        const isActive = index === currentStallIndex;
        return (
          <button
            key={stall.id}
            type="button"
            ref={isActive ? activeRef : null}
            onClick={() => onSelectStall(index)}
            className={`brand-pill shrink-0 flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-semibold text-lg border border-slate-300 cursor-pointer ${
              isActive ? 'is-active' : ''
            }`}
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white/70"
              style={{ backgroundColor: stall.accentHex || '#94a3b8' }}
              aria-hidden="true"
            />
            {stall.name}
          </button>
        );
      })}
    </div>
  );
}

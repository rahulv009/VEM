// Aerial "See all stalls" view: a simple top-down plan with big, tappable stall labels.
// On narrow screens it becomes a plain two-column list, which is easier to tap.

function getBounds(stalls) {
  const xs = stalls.map((s) => s.position?.x ?? 0);
  const zs = stalls.map((s) => s.position?.z ?? 0);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minZ = Math.min(...zs);
  const maxZ = Math.max(...zs);
  return { minX, maxX, minZ, maxZ, spanX: Math.max(1, maxX - minX), spanZ: Math.max(1, maxZ - minZ) };
}

function StallTile({ stall, isCurrent, onSelect, style, className = '' }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(stall)}
      style={style}
      className={`walk-btn rounded-2xl border-4 bg-white hover:bg-amber-50 text-slate-900 shadow-lg px-3 py-2 text-left cursor-pointer ${
        isCurrent ? 'ring-4 ring-amber-400' : ''
      } ${className}`}
    >
      <span className="flex items-center gap-2">
        <span className="w-5 h-5 rounded-full shrink-0" style={{ backgroundColor: stall.accentHex || '#2563eb' }} aria-hidden="true" />
        <span className="font-bold text-lg sm:text-xl leading-tight">{stall.name}</span>
      </span>
      {stall.category && <span className="block text-base text-slate-600 leading-snug mt-0.5">{stall.category}</span>}
    </button>
  );
}

export function HallMap({ isOpen, halls, hallId, currentStallId, onSelectHall, onSelectStall, onClose }) {
  if (!isOpen) return null;
  const hall = halls.find((h) => h.id === hallId) || halls[0];
  const stalls = hall?.stalls || [];
  const b = stalls.length > 0 ? getBounds(stalls) : null;

  return (
    <div
      className="fixed-in-shell fixed inset-0 z-40 flex flex-col bg-slate-950/80 backdrop-blur-sm p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hall-map-title"
    >
      <div className="bg-white text-slate-900 rounded-3xl w-full max-w-5xl mx-auto flex-1 min-h-0 flex flex-col shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b-2 border-slate-200 bg-emerald-50">
          <div className="min-w-0">
            <h2 id="hall-map-title" className="text-2xl sm:text-3xl font-bold text-slate-900 truncate">
              Map of {hall?.name || 'the Hall'}
            </h2>
            <p className="text-lg text-slate-700">Tap a stall to go straight there.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="walk-btn bg-slate-900 hover:bg-slate-800 text-white font-bold text-lg px-6 py-2 rounded-2xl cursor-pointer shrink-0"
          >
            Close
          </button>
        </div>

        {halls.length > 1 && (
          <div className="flex flex-wrap gap-2 px-5 pt-4" role="group" aria-label="Choose a hall">
            {halls.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => onSelectHall(h.id)}
                className={`walk-btn px-5 py-2 rounded-2xl text-lg font-bold border-2 cursor-pointer ${
                  h.id === hall?.id ? 'bg-amber-400 border-amber-500 text-slate-950' : 'bg-white border-slate-300 text-slate-800'
                }`}
              >
                {h.name}
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto calm-scroll p-4 sm:p-6">
          {stalls.length === 0 && <p className="text-xl text-slate-700 text-center py-10">This hall has no stalls yet.</p>}

          {/* Small screens: simple list */}
          {stalls.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:hidden">
              {stalls.map((stall) => (
                <StallTile
                  key={stall.id}
                  stall={stall}
                  isCurrent={stall.id === currentStallId}
                  onSelect={onSelectStall}
                  style={{ borderColor: stall.accentHex || '#cbd5e1' }}
                />
              ))}
            </div>
          )}

          {/* Larger screens: top-down floor plan */}
          {stalls.length > 0 && b && (
            <div className="hidden md:block relative w-full h-full min-h-[480px] rounded-3xl bg-slate-200 border-4 border-slate-300">
              <div
                className="absolute top-3 bottom-3 left-1/2 -translate-x-1/2 w-[22%] rounded-2xl bg-slate-100/80 border-2 border-dashed border-slate-400"
                aria-hidden="true"
              />
              {stalls.map((stall) => {
                const nx = (stall.position.x - b.minX) / b.spanX;
                const nz = (stall.position.z - b.minZ) / b.spanZ;
                return (
                  <StallTile
                    key={stall.id}
                    stall={stall}
                    isCurrent={stall.id === currentStallId}
                    onSelect={onSelectStall}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-[26%]"
                    style={{
                      left: `${12 + nx * 76}%`,
                      top: `${10 + nz * 72}%`,
                      borderColor: stall.accentHex || '#cbd5e1',
                    }}
                  />
                );
              })}
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-amber-400 text-slate-950 font-bold text-lg px-5 py-1.5 rounded-full shadow">
                Entrance
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

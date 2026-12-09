import { BrandMark } from './BrandMark';

// vFairs-style event bar: event logo on the left, "Back to Lobby" and where-am-I next
// to it, and only Map and Help on the right. Host/exhibitor tools stay out of a visitor's way.
// The ids are used by index.css to re-arrange this bar on phones (portrait and landscape).

export function TopBar({
  eventConfig,
  hallName,
  locationLabel,
  user,
  onOpenLobby,
  onOpenMap,
  onOpenRolePanel,
  onOpenHelp,
}) {
  const isHost = user && (user.role === 'host' || user.role === 'admin');
  const isExhibitor = user && user.role === 'exhibitor';
  const canManage = isHost || isExhibitor;

  return (
    <header
      id="top-bar"
      className="fixed-in-shell fixed top-0 inset-x-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm py-2.5"
    >
      <div id="top-bar-inner" className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        <div id="top-left-group" className="flex items-center gap-2.5 min-w-0 flex-1">
          <div id="top-brand" className="flex items-center gap-2.5 shrink-0 min-w-0">
            <BrandMark eventConfig={eventConfig} size={40} />
            <div className="hidden xl:block min-w-0 max-w-[220px] leading-tight">
              <div className="text-sm font-semibold text-slate-500 truncate">{eventConfig?.name || 'Virtual Expo'}</div>
              <div className="text-base font-bold text-slate-900 truncate">{hallName || 'Exhibit Hall'}</div>
            </div>
          </div>

          <span className="hidden xl:block w-px h-8 bg-slate-200 shrink-0" aria-hidden="true" />

          <button
            id="btn-lobby"
            type="button"
            onClick={onOpenLobby}
            className="walk-btn top-btn shrink-0 flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-lg px-4 rounded-xl border border-slate-300 cursor-pointer"
          >
            <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.6" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            <span>Lobby</span>
          </button>

          <div id="location-pill" className="brand-tint-bg flex items-center gap-2.5 px-4 py-2 rounded-full min-w-0">
            <span className="relative flex w-3 h-3 shrink-0" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-60 animate-ping" />
              <span className="relative inline-flex w-3 h-3 rounded-full bg-emerald-600" />
            </span>
            <div id="location-label" className="text-lg font-semibold truncate" aria-live="polite">
              {locationLabel}
            </div>
          </div>
        </div>

        <div id="top-actions" className="flex items-center gap-2 shrink-0">
          {canManage && (
            <button
              id="btn-role-panel"
              type="button"
              onClick={onOpenRolePanel}
              className="walk-btn top-btn brand-bg font-semibold text-lg px-4 rounded-xl cursor-pointer"
            >
              <span className="full-label">{isHost ? 'Host Studio' : 'My Booth'}</span>
              <span className="short-label">{isHost ? 'Studio' : 'Booth'}</span>
            </button>
          )}

          <button
            id="btn-map"
            type="button"
            onClick={onOpenMap}
            className="walk-btn top-btn flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-lg px-4 rounded-xl border border-slate-300 cursor-pointer"
          >
            <svg className="w-5 h-5 shrink-0 brand-text" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />
            </svg>
            <span>Map</span>
          </button>

          <button
            id="btn-help"
            type="button"
            onClick={onOpenHelp}
            className="walk-btn top-btn brand-accent-bg flex items-center gap-1.5 font-semibold text-lg px-4 rounded-xl cursor-pointer"
          >
            <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24" aria-hidden="true">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span>Help</span>
          </button>
        </div>
      </div>
    </header>
  );
}

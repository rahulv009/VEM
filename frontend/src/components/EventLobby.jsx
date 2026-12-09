import { BrandMark } from './BrandMark';
import { getInitials } from '../theme/brand';
import { DEFAULT_EVENT } from '../data/fallbackHalls';

// vFairs-style lobby: branded nav bar, a big event banner (host's own image or brand
// gradient), clean "Explore" cards for each area, and a wall of exhibitors.
// Logo, colours and banner come from Host Studio → Fair Setup → Branding.

function AreaIcon({ kind }) {
  const common = 'w-7 h-7 sm:w-8 sm:h-8';
  if (kind === 'hall') {
    return (
      <svg className={common} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 21h18M4 21V10l8-6 8 6v11M9 21v-6h6v6" />
      </svg>
    );
  }
  if (kind === 'map') {
    return (
      <svg className={common} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />
      </svg>
    );
  }
  return (
    <svg className={common} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" aria-hidden="true">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
}

function AreaCard({ kind, title, subtitle, cta, bandColor, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group text-left bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all overflow-hidden cursor-pointer flex flex-col"
    >
      <span
        className="h-20 sm:h-24 flex items-center px-5 text-white"
        style={{
          background: bandColor
            ? `linear-gradient(135deg, ${bandColor} 0%, var(--brand-primary-dark) 100%)`
            : 'linear-gradient(135deg, var(--brand-primary) 0%, var(--brand-primary-dark) 100%)',
        }}
      >
        <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center">
          <AreaIcon kind={kind} />
        </span>
      </span>
      <span className="p-4 sm:p-5 flex-1 flex flex-col gap-1">
        <span className="block text-xl sm:text-2xl font-bold text-slate-900 leading-tight">{title}</span>
        {subtitle && <span className="block text-base sm:text-lg text-slate-500">{subtitle}</span>}
        <span className="brand-text mt-auto pt-2 text-base sm:text-lg font-semibold flex items-center gap-1">
          {cta}
          <span className="transition-transform group-hover:translate-x-1" aria-hidden="true">
            →
          </span>
        </span>
      </span>
    </button>
  );
}

export function EventLobby({
  eventConfig,
  halls,
  user,
  onEnterHall,
  onStartAutoTour,
  onVisitStall,
  onOpenMap,
  onOpenHelp,
  onOpenRolePanel,
  onOpenAuth,
}) {
  const isHost = user?.role === 'host' || user?.role === 'admin';
  const isExhibitor = user?.role === 'exhibitor';
  const firstHall = halls[0];
  const allStalls = halls.flatMap((h) => h.stalls);
  const totalStalls = allStalls.length;
  const visitorName = user && !user.isGuest ? user.name.split(' ')[0] : '';
  const eventName = eventConfig?.name || DEFAULT_EVENT.name;
  const organizer = eventConfig?.organizer || DEFAULT_EVENT.organizer;
  const welcomeText = eventConfig?.welcomeMessage || 'Sit back. We will take you to every stall, one by one.';
  const bannerUrl = eventConfig?.bannerUrl || '';
  const featured = allStalls.filter((s) => s.status !== 'available').slice(0, 12);
  const exhibitorWall = featured.length > 0 ? featured : allStalls.slice(0, 12);

  return (
    <div className="fixed-in-shell fixed inset-0 z-30 flex flex-col bg-slate-50 text-slate-900 overflow-y-auto overscroll-contain calm-scroll">
      {/* Nav bar */}
      <header className="sticky top-0 z-10 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm pt-[env(safe-area-inset-top,0px)]">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3 px-4 sm:px-6 py-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <BrandMark eventConfig={eventConfig} size={44} />
            <div className="min-w-0 leading-tight">
              <div className="text-sm font-semibold brand-text truncate">{organizer}</div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 truncate">{eventName}</h1>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Event areas">
            <span className="nav-link is-active px-3 py-2 text-lg font-semibold text-slate-900">Lobby</span>
            {firstHall && (
              <button
                type="button"
                onClick={() => onEnterHall(firstHall.id)}
                className="nav-link px-3 py-2 text-lg font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Exhibit Hall
              </button>
            )}
            {totalStalls > 0 && (
              <button
                type="button"
                onClick={() => onOpenMap(firstHall?.id)}
                className="nav-link px-3 py-2 text-lg font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Floor Map
              </button>
            )}
            <button
              type="button"
              onClick={onOpenHelp}
              className="nav-link px-3 py-2 text-lg font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Help Desk
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {(isHost || isExhibitor) && (
              <button
                type="button"
                onClick={onOpenRolePanel}
                className="walk-btn brand-bg !min-h-[44px] px-4 rounded-xl font-semibold text-base sm:text-lg cursor-pointer"
              >
                {isHost ? 'Host Studio' : 'My Booth'}
              </button>
            )}
            {visitorName ? (
              <button
                type="button"
                onClick={onOpenAuth}
                className="brand-tint-bg w-11 h-11 rounded-full font-bold text-base flex items-center justify-center cursor-pointer shrink-0"
                aria-label={`Account: ${user.name}`}
                title={user.name}
              >
                {getInitials(user.name)}
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="walk-btn !min-h-[44px] px-4 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-semibold text-base sm:text-lg border border-slate-300 cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 py-3 sm:py-8 space-y-8 sm:space-y-12">
        {/* Banner */}
        <section
          className="relative overflow-hidden rounded-2xl sm:rounded-3xl shadow-xl brand-hero min-h-[340px] sm:min-h-[400px] lg:min-h-[440px] flex"
          aria-label="Event banner"
        >
          {bannerUrl ? (
            <>
              <img src={bannerUrl} alt="" className="absolute inset-0 w-full h-full object-cover" draggable={false} />
              <div className="absolute inset-0 brand-hero-shade" aria-hidden="true" />
            </>
          ) : (
            <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
              <div className="absolute -top-24 -right-20 w-80 h-80 rounded-full bg-white/10" />
              <div className="absolute -bottom-32 -left-16 w-96 h-96 rounded-full bg-white/5" />
              <div
                className="absolute top-10 right-1/4 w-40 h-40 rounded-full opacity-30 blur-2xl"
                style={{ background: 'var(--brand-accent)' }}
              />
            </div>
          )}

          <div className="relative z-[1] w-full flex flex-col justify-end gap-3 sm:gap-4 p-5 sm:p-10 lg:p-12">
            {(eventConfig?.dates || eventConfig?.entryType) && (
              <div className="flex flex-wrap gap-2">
                {eventConfig?.dates && (
                  <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur text-white text-base font-semibold">
                    {eventConfig.dates}
                  </span>
                )}
                {eventConfig?.entryType && (
                  <span className="brand-accent-bg px-3 py-1 rounded-full text-base font-semibold">{eventConfig.entryType}</span>
                )}
              </div>
            )}

            <div className="space-y-2 max-w-3xl">
              <p className="text-lg sm:text-xl font-medium text-white/85">
                Welcome{visitorName ? `, ${visitorName}` : ''}!
              </p>
              <h2 className="text-3xl sm:text-5xl lg:text-6xl font-bold leading-[1.1] text-white drop-shadow-sm">{eventName}</h2>
              <p className="text-lg sm:text-2xl text-white/85">
                {eventConfig?.tagline || 'Explore global brands in an interactive 3D exhibition'}
              </p>
            </div>

            {firstHall && firstHall.stalls.length > 0 && (
              <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onStartAutoTour(firstHall.id)}
                  className="walk-btn brand-accent-bg inline-flex items-center justify-center gap-2 font-bold text-xl sm:text-2xl px-6 sm:px-8 py-3 rounded-xl shadow-lg cursor-pointer"
                >
                  <svg className="w-6 h-6 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  Start the Guided Tour
                </button>
                <button
                  type="button"
                  onClick={() => onEnterHall(firstHall.id)}
                  className="walk-btn inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 backdrop-blur text-white font-semibold text-lg sm:text-xl px-6 py-3 rounded-xl border border-white/40 cursor-pointer"
                >
                  Walk in on my own
                </button>
              </div>
            )}
            <p className="text-base sm:text-lg text-white/70">{welcomeText}</p>
          </div>
        </section>

        {/* Explore */}
        <section className="space-y-4" aria-labelledby="explore-title">
          <div className="flex items-end justify-between gap-3">
            <h3 id="explore-title" className="text-2xl sm:text-3xl font-bold text-slate-900">
              Explore the event
            </h3>
            <span className="hidden sm:block text-lg text-slate-500">
              {halls.length} {halls.length === 1 ? 'hall' : 'halls'} • {totalStalls} {totalStalls === 1 ? 'stall' : 'stalls'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
            {halls.map((hall) => (
              <AreaCard
                key={hall.id}
                kind="hall"
                bandColor={hall.trackColor}
                title={halls.length > 1 ? hall.name : 'Exhibit Hall'}
                subtitle={`${hall.stalls.length} ${hall.stalls.length === 1 ? 'stall' : 'stalls'} to visit`}
                cta="Enter hall"
                onClick={() => onEnterHall(hall.id)}
              />
            ))}

            {totalStalls > 0 && (
              <AreaCard
                kind="map"
                title="Floor Map"
                subtitle={`See all ${totalStalls} stalls and go straight to one`}
                cta="Open map"
                onClick={() => onOpenMap(firstHall?.id)}
              />
            )}

            <AreaCard kind="help" title="Help Desk" subtitle="How to use this exhibition" cta="Get help" onClick={onOpenHelp} />
          </div>
        </section>

        {/* Exhibitor wall */}
        {exhibitorWall.length > 0 && (
          <section className="space-y-4" aria-labelledby="exhibitors-title">
            <h3 id="exhibitors-title" className="text-2xl sm:text-3xl font-bold text-slate-900">
              Our exhibitors
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {exhibitorWall.map((stall) => (
                <button
                  key={stall.id}
                  type="button"
                  onClick={() => onVisitStall?.(stall)}
                  className="group bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow p-3 sm:p-4 flex items-center gap-3 text-left cursor-pointer min-w-0"
                >
                  <span
                    className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center text-white font-bold text-base shrink-0"
                    style={{ backgroundColor: stall.accentHex || 'var(--brand-primary)' }}
                    aria-hidden="true"
                  >
                    {getInitials(stall.name)}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-base sm:text-lg text-slate-900 truncate">{stall.name}</span>
                    {stall.category && <span className="block text-sm text-slate-500 truncate">{stall.category}</span>}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom,0px)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-base text-slate-500">
          <span>
            Organised by <strong className="text-slate-700">{organizer}</strong>
          </span>
          <span>{eventName}</span>
        </div>
      </footer>
    </div>
  );
}

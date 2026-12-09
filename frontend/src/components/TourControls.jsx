export function TourControls({ autoTourActive, onPrev, onToggleAutoTour, onNext }) {
  return (
    <div id="tour-action-row" className="grid grid-cols-3 gap-2 sm:gap-3">
      <button
        id="btn-prev-stall"
        type="button"
        onClick={onPrev}
        className="walk-btn flex items-center justify-center gap-1 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-lg sm:text-xl px-2.5 py-3 rounded-xl border border-slate-300 cursor-pointer whitespace-nowrap"
        aria-label="Back to previous stall"
      >
        <svg className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.6" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        <span>Back</span>
      </button>

      <button
        id="btn-auto-tour"
        type="button"
        onClick={onToggleAutoTour}
        aria-pressed={autoTourActive}
        aria-label="Start or pause the guided tour"
        className={`walk-btn flex items-center justify-center gap-1.5 font-semibold text-lg sm:text-xl px-2.5 py-3 rounded-xl shadow-md cursor-pointer whitespace-nowrap ${
          autoTourActive ? 'bg-rose-600 hover:bg-rose-500 text-white' : 'brand-bg'
        }`}
      >
        {autoTourActive ? (
          <svg className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 fill-current" viewBox="0 0 24 24">
            <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
          </svg>
        ) : (
          <svg className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 fill-current" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}
        <span>{autoTourActive ? 'Pause' : 'Guided Tour'}</span>
      </button>

      <button
        id="btn-next-stall"
        type="button"
        onClick={onNext}
        className="walk-btn brand-accent-bg flex items-center justify-center gap-1 font-semibold text-lg sm:text-xl px-2.5 py-3 rounded-xl shadow-md cursor-pointer whitespace-nowrap"
        aria-label="Next Stall"
      >
        <span>Next</span>
        <svg className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.6" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </button>
    </div>
  );
}

const STEPS = [
  {
    title: 'Tap any stall',
    body: 'Tap a stall in the hall, or its name at the bottom of the screen. We will walk you there and show its details.',
  },
  {
    title: 'Look around',
    body: 'Drag on the hall (with your finger or mouse) to turn and look around.',
  },
  {
    title: 'Guided Tour',
    body: 'Tap Guided Tour and sit back. We visit every stall for you, one by one. Tap Pause at any time.',
  },
  {
    title: 'Next and Back',
    body: 'Tap Next or Back to move to the next or previous stall at your own pace.',
  },
  {
    title: 'Other halls',
    body: 'You can visit every hall. Pick a hall from the menu at the bottom left, or simply keep tapping Next.',
  },
  {
    title: 'Map',
    body: 'Tap Map at the top to see all stalls at once, then tap one to go there.',
  },
  {
    title: 'Listen',
    body: 'At a stall, tap Listen to hear its details read aloud.',
  },
  {
    title: 'Lobby',
    body: 'Tap Lobby at the top left to go back to the start at any time.',
  },
];

export function HelpModal({ isOpen, onClose, freeLook, onToggleFreeLook }) {
  if (!isOpen) return null;

  return (
    <div
      id="help-modal"
      className="fixed-in-shell fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-title"
    >
      <div className="bg-white text-slate-900 rounded-2xl sm:rounded-3xl max-w-2xl w-full max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-3 min-w-0">
            <span className="brand-accent-bg w-10 h-10 rounded-xl flex items-center justify-center shrink-0" aria-hidden="true">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </span>
            <h2 id="help-title" className="text-2xl sm:text-3xl font-bold text-slate-900 truncate">
              Help Desk
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="walk-btn brand-bg font-semibold text-lg px-6 py-2 rounded-xl cursor-pointer shrink-0"
          >
            Got It
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto overscroll-contain calm-scroll space-y-4 sm:space-y-5 text-lg sm:text-xl leading-relaxed text-slate-700">
          {STEPS.map((step, i) => (
            <div key={step.title} className="flex gap-3 sm:gap-4 items-start">
              <span className="brand-tint-bg w-9 h-9 sm:w-10 sm:h-10 rounded-full text-lg sm:text-xl font-bold flex items-center justify-center shrink-0">
                {i + 1}
              </span>
              <div>
                <strong className="text-slate-900">{step.title}:</strong> {step.body}
              </div>
            </div>
          ))}

          {onToggleFreeLook && (
            <div className="mt-2 pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-bold text-slate-900">Look around by dragging</div>
                <div className="text-base text-slate-500">Switch off if the view moves by accident when you tap.</div>
              </div>
              <button
                type="button"
                onClick={onToggleFreeLook}
                aria-pressed={freeLook}
                className={`walk-btn px-6 py-2 rounded-xl font-semibold text-lg border cursor-pointer ${
                  freeLook ? 'brand-bg border-transparent' : 'bg-white border-slate-300 text-slate-700'
                }`}
              >
                {freeLook ? 'On' : 'Off'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

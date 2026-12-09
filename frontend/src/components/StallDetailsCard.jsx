import { useState } from 'react';
import { submitInquiryApi } from '../services/api';

export function StallDetailsCard({
  stall,
  visitorName,
  isOpen,
  speechSupported,
  isSpeaking,
  onToggleListen,
  onClose,
  onReopen,
}) {
  const [showInquiry, setShowInquiry] = useState(false);
  const [inquiryText, setInquiryText] = useState('');
  const [sentNotice, setSentNotice] = useState('');

  if (!stall) return null;

  async function handleSendInquiry(e) {
    e.preventDefault();
    if (!inquiryText.trim()) return;
    await submitInquiryApi({
      stallId: stall.id,
      stallName: stall.name,
      visitorName,
      message: inquiryText,
    });
    setInquiryText('');
    setShowInquiry(false);
    setSentNotice('Thank you! Your question was sent.');
    setTimeout(() => setSentNotice(''), 3000);
  }

  return (
    <>
      {isOpen && (
        <section
          id="stall-visit-panel"
          className="fixed-in-shell fixed left-1/2 -translate-x-1/2 z-30 w-[94%] max-w-xl lg:left-auto lg:right-5 lg:translate-x-0 lg:w-[440px] overflow-y-auto overscroll-contain calm-scroll bg-white/95 backdrop-blur-md text-slate-900 rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 border-t-[6px] p-3.5 sm:p-5"
          style={{ borderTopColor: stall.accentHex || 'var(--brand-primary)' }}
          role="dialog"
          aria-modal="false"
          aria-labelledby="visit-company-title"
        >
          <div className="flex items-center justify-between gap-2.5 border-b border-slate-200 pb-2.5 mb-2.5">
            <div className="min-w-0">
              <span className="brand-tint-bg inline-block text-base font-semibold px-3 py-0.5 rounded-full mb-1">
                {stall.category}
              </span>
              <h2 id="visit-company-title" className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight truncate">
                {stall.name}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {speechSupported && (
                <button
                  id="btn-listen"
                  type="button"
                  onClick={() => onToggleListen(stall)}
                  className={`walk-btn flex items-center gap-1.5 font-semibold text-lg px-4 py-2 rounded-xl cursor-pointer ${
                    isSpeaking ? 'bg-rose-600 hover:bg-rose-700 text-white' : 'brand-bg'
                  }`}
                  aria-label="Listen to stall details"
                >
                  <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"
                    />
                  </svg>
                  <span>{isSpeaking ? 'Stop' : 'Listen'}</span>
                </button>
              )}

              <button
                id="btn-close-card"
                type="button"
                onClick={onClose}
                className="walk-btn flex items-center justify-center bg-white hover:bg-slate-100 text-slate-600 font-bold text-lg w-12 rounded-xl border border-slate-300 cursor-pointer"
                aria-label="Hide details to see 3D stall"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="space-y-3 text-lg sm:text-xl leading-relaxed text-slate-800">
            <p id="visit-overview" className="text-slate-800 font-medium">
              {stall.overview}
            </p>

            <ul id="visit-offerings" className="grid grid-cols-1 gap-2 text-lg">
              {stall.offerings.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2 bg-slate-50 rounded-xl px-3 py-2 text-slate-700"
                >
                  <span className="brand-text font-bold">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="border-l-4 rounded-r-xl bg-slate-50 px-3 py-2.5" style={{ borderLeftColor: 'var(--brand-accent)' }}>
              <p className="text-lg text-slate-700 italic">{stall.repNote}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowInquiry((v) => !v)}
                className="walk-btn brand-bg px-5 py-2 rounded-xl text-lg font-semibold cursor-pointer"
              >
                {showInquiry ? 'Cancel' : 'Ask a Question'}
              </button>

              {stall.brochureUrl && (
                <a
                  href={stall.brochureUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="walk-btn inline-flex items-center px-5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 text-lg font-semibold border border-slate-300"
                >
                  View Brochure
                </a>
              )}

              {sentNotice && <span className="text-lg font-semibold text-emerald-700">{sentNotice}</span>}
            </div>

            {showInquiry && (
              <form onSubmit={handleSendInquiry} className="flex gap-2 pt-1">
                <input
                  type="text"
                  required
                  value={inquiryText}
                  onChange={(e) => setInquiryText(e.target.value)}
                  placeholder={`Ask ${stall.name} a question...`}
                  className="flex-1 min-w-0 rounded-xl border border-slate-300 px-4 py-3 text-lg bg-white"
                />
                <button
                  type="submit"
                  className="walk-btn brand-accent-bg px-6 py-2 rounded-xl text-lg font-semibold cursor-pointer"
                >
                  Send
                </button>
              </form>
            )}
          </div>
        </section>
      )}

      {!isOpen && (
        <button
          id="btn-show-details"
          type="button"
          onClick={onReopen}
          className="fixed-in-shell fixed left-1/2 -translate-x-1/2 z-20 walk-btn flex items-center gap-2 bg-white/95 hover:bg-white text-slate-900 font-semibold text-lg px-6 py-3 rounded-full shadow-xl border-2 brand-border cursor-pointer whitespace-nowrap"
          aria-label="Show stall details"
        >
          <svg className="w-4 h-4 brand-text shrink-0" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="truncate">Show {stall.name} details</span>
        </button>
      )}
    </>
  );
}

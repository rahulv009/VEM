import { BrandMark } from './BrandMark';

export function LoadingOverlay({ progress, status, visible, eventConfig }) {
  if (!visible) return null;

  return (
    <div
      className={`fixed-in-shell fixed inset-0 z-50 flex flex-col items-center justify-center bg-white text-slate-900 px-6 transition-opacity duration-300 ${
        progress >= 100 ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="max-w-md w-full text-center space-y-4 flex flex-col items-center">
        <BrandMark eventConfig={eventConfig} size={64} />
        <div className="text-xs font-semibold uppercase tracking-widest brand-text">
          {eventConfig?.organizer || 'Virtual Expo'}
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{eventConfig?.name || 'Virtual Exhibition'}</h1>
        <p className="text-base sm:text-lg text-slate-500">{status}</p>
        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full transition-all duration-300 rounded-full" style={{ width: `${progress}%`, background: 'var(--brand-primary)' }} />
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { BrandMark } from './BrandMark';

const ROLE_OPTIONS = [
  { id: 'visitor', label: 'Visitor', desc: 'Explore 3D halls & booths' },
  { id: 'exhibitor', label: 'Exhibitor', desc: 'Customize my brand shop' },
  { id: 'host', label: 'Event Host', desc: 'Create halls & assign stalls' },
];

export function AuthModal({ isOpen, stalls, eventConfig, canClose, onClose }) {
  const { user, signIn, signUp, continueAsGuest, signOut } = useAuth();
  const [mode, setMode] = useState('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('visitor');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await signIn({ email, password });
      } else {
        if (!name.trim()) throw new Error('Please enter your full name.');
        await signUp({ name, email, password, role });
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed-in-shell fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="bg-white text-slate-900 rounded-2xl sm:rounded-3xl max-w-lg w-full max-h-[90dvh] overscroll-contain overflow-y-auto calm-scroll shadow-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            {/* General sign-in: not tied to one exhibition. Shows a logo only if the host uploaded one. */}
            {eventConfig?.logoUrl && <BrandMark eventConfig={eventConfig} size={48} />}
            <div className="min-w-0">
              <h2 id="auth-modal-title" className="text-xl sm:text-2xl font-bold text-slate-900">
                {user && !user.isGuest ? 'Account' : 'Welcome'}
              </h2>
              <p className="text-base sm:text-lg text-slate-500">Visit every hall and stall, from anywhere.</p>
            </div>
          </div>
          {(user || canClose) && (
            <button
              type="button"
              onClick={onClose}
              className="w-11 h-11 shrink-0 flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
              aria-label="Close"
            >
              ✕
            </button>
          )}
        </div>

        {user && !user.isGuest ? (
          <div className="space-y-4">
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-blue-700">
                {user.role === 'host' || user.role === 'admin' ? 'Event Host' : user.role}
              </div>
              <div className="text-lg font-bold text-slate-900">{user.name}</div>
              <div className="text-sm text-slate-600">{user.email}</div>
            </div>

            <button
              type="button"
              onClick={signOut}
              className="w-full walk-btn bg-rose-600 hover:bg-rose-700 text-white font-bold text-base py-3 rounded-2xl cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => {
                continueAsGuest();
                onClose();
              }}
              className="w-full walk-btn brand-bg font-bold text-xl sm:text-2xl py-4 sm:py-5 rounded-xl shadow-lg cursor-pointer"
            >
              Enter the Exhibition
            </button>
            <p className="text-center text-lg text-slate-600 mt-2">No sign-in needed to visit.</p>

            <div className="mt-5 mb-4 pt-4 border-t-2 border-slate-200 text-center text-lg font-semibold text-slate-700">
              Exhibitors and organisers, sign in below
            </div>

            <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-2xl mb-4">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError('');
                }}
                className={`py-3 rounded-xl font-bold text-lg cursor-pointer ${
                  mode === 'signin' ? 'bg-white text-slate-900 shadow' : 'text-slate-600'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError('');
                }}
                className={`py-3 rounded-xl font-bold text-lg cursor-pointer ${
                  mode === 'signup' ? 'bg-white text-slate-900 shadow' : 'text-slate-600'
                }`}
              >
                Sign Up
              </button>
            </div>

            {error && (
              <div className="mb-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium px-3.5 py-2.5">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'signup' && (
                <>
                  <div>
                    <label className="block text-lg font-semibold text-slate-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Rahul Vyas"
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 text-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-lg font-semibold text-slate-700 mb-1.5">I am joining as</label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {ROLE_OPTIONS.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setRole(item.id)}
                          className={`p-2.5 rounded-xl border text-left sm:text-center cursor-pointer ${
                            role === item.id
                              ? 'brand-bg border-transparent'
                              : 'bg-slate-50 text-slate-700 border-slate-300'
                          }`}
                        >
                          <div className="text-xs sm:text-sm font-bold">{item.label}</div>
                          <div className={`text-[10px] leading-tight mt-0.5 ${role === item.id ? 'opacity-85' : 'text-slate-500'}`}>
                            {item.desc}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {role === 'exhibitor' && (
                    <div className="rounded-xl bg-blue-50 border border-blue-200 px-3 py-2 text-xs text-blue-900">
                      After signing up, you can pick an available stall, pay the booth fee, and customize your 3D shop.
                    </div>
                  )}
                </>
              )}

              <div>
                <label className="block text-lg font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-lg font-semibold text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full walk-btn bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-semibold text-xl py-4 rounded-xl shadow cursor-pointer"
              >
                {submitting ? 'Please wait...' : mode === 'signin' ? 'Sign In' : 'Create Account'}
              </button>
            </form>

          </>
        )}
      </div>
    </div>
  );
}

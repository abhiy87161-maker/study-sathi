import React, { useState } from 'react';
import { ArrowRight, Mail, ShieldCheck, Smartphone } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { Persona } from '../types/models';
import { PWAInstallButton } from './PWAInstallButton';

export function AuthScreen() {
  const {
    user,
    needsOnboarding,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    completeOnboarding,
    resendVerificationEmail,
    logout,
  } = useStudy();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [persona, setPersona] = useState<Persona>('abhishek');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
      } else {
        if (!name.trim()) {
          setError('Please enter your name.');
          setLoading(false);
          return;
        }
        await signUpWithEmail(email, password, name.trim(), persona);
        setNotice('Account created. If Email Verification is enabled, verify your email link before saving records.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('operation-not-allowed')) {
        setError('Email/Password sign-in is not enabled yet in Firebase Console. Use Google Sign-In below, or enable Email/Password under Firebase Console → Authentication → Sign-in method.');
      } else if (msg.includes('invalid-credential') || msg.includes('wrong-password') || msg.includes('user-not-found')) {
        setError('Invalid email or password. Please try again.');
      } else if (msg.includes('email-already-in-use')) {
        setError('This email is already registered. Switch to Sign In.');
      } else if (msg.includes('weak-password')) {
        setError('Password must be at least 6 characters.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('popup-closed-by-user')) {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const finalName = name.trim() || (persona === 'abhishek' ? 'Abhishek' : persona === 'amrisha' ? 'Amrisha' : user?.displayName || 'Student');
      await completeOnboarding(finalName, persona);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  // Email verification prompt for email/password signups
  if (user && !user.emailVerified) {
    return (
      <div className="min-h-screen bg-[#F8F9FC] flex items-center justify-center p-5">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 p-7 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-[#EAF1FF] flex items-center justify-center text-[#1D4ED8] mb-5">
            <Mail className="w-6 h-6" />
          </div>
          <h1 className="font-display text-xl font-bold text-[#172554]">Verify your email</h1>
          <p className="mt-2 text-sm text-[#788195] leading-relaxed">
            A verification link was sent to <span className="font-medium text-[#172033]">{user.email}</span>. Verify your email so your Study Sathi cloud records remain securely protected.
          </p>
          {notice && <p className="mt-3 text-xs text-emerald-700 bg-emerald-50 rounded-xl px-3 py-2">{notice}</p>}
          <div className="mt-6 space-y-2.5">
            <button
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] rounded-xl bg-[#172554] text-white text-sm font-medium hover:bg-[#1e316e] transition-colors"
            >
              I have verified — Continue
            </button>
            <button
              onClick={async () => {
                await resendVerificationEmail();
                setNotice('Verification email sent again.');
              }}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 text-[#172554] text-sm font-medium hover:bg-slate-50 transition-colors"
            >
              Resend email
            </button>
            <button
              onClick={() => void logout()}
              className="w-full min-h-[44px] text-xs font-medium text-[#788195] hover:text-[#172033]"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // First-time profile setup (Abhishek or Amrisha)
  if (user && needsOnboarding) {
    return (
      <div className="min-h-screen bg-[#F8F9FC] flex items-center justify-center p-5">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 p-7 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <img src="/pwa-192x192.png" alt="Study Sathi" className="w-11 h-11 rounded-xl" />
            <div>
              <h1 className="font-display text-lg font-bold text-[#172554]">Welcome to Study Sathi</h1>
              <p className="text-xs text-[#788195]">Set up your personal study space</p>
            </div>
          </div>

          <form onSubmit={handleOnboarding} className="space-y-5">
            <div>
              <label className="block text-xs font-medium text-[#788195] mb-2">Choose your profile theme</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setPersona('abhishek');
                    if (!name) setName('Abhishek');
                  }}
                  className={`p-4 rounded-2xl border text-left transition-colors min-h-[84px] ${
                    persona === 'abhishek'
                      ? 'bg-[#EAF1FF] border-[#356AE6] text-[#172554]'
                      : 'bg-white border-slate-200 text-[#172033] hover:bg-slate-50'
                  }`}
                >
                  <div className="font-display font-semibold text-sm">Abhishek</div>
                  <div className="text-xs text-[#1D4ED8] mt-1">Soft Blue theme</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPersona('amrisha');
                    if (!name) setName('Amrisha');
                  }}
                  className={`p-4 rounded-2xl border text-left transition-colors min-h-[84px] ${
                    persona === 'amrisha'
                      ? 'bg-[#FCEBF2] border-[#DB2777] text-[#172554]'
                      : 'bg-white border-slate-200 text-[#172033] hover:bg-slate-50'
                  }`}
                >
                  <div className="font-display font-semibold text-sm">Amrisha</div>
                  <div className="text-xs text-[#BE185D] mt-1">Soft Pink theme</div>
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="onboard-name" className="block text-xs font-medium text-[#788195] mb-1.5">
                Display Name
              </label>
              <input
                id="onboard-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={persona === 'abhishek' ? 'Abhishek' : 'Amrisha'}
                maxLength={60}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#172033] focus:outline-none focus:border-[#356AE6]"
              />
            </div>

            {error && <p className="text-xs text-red-700 bg-red-50 rounded-xl px-3 py-2">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] rounded-xl bg-[#172554] text-white text-sm font-medium hover:bg-[#1e316e] disabled:opacity-60 flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? 'Creating workspace...' : 'Enter Study Sathi'}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="w-full min-h-[40px] text-xs font-medium text-[#788195] hover:text-[#172033]"
            >
              Use another account
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FC] flex flex-col lg:flex-row">
      {/* Left editorial brand column on desktop */}
      <div className="lg:w-1/2 bg-[#172554] text-white p-8 lg:p-14 flex flex-col justify-between">
        <div className="flex items-center gap-3">
          <img
            src="/pwa-192x192.png"
            alt="Study Sathi logo"
            className="w-11 h-11 rounded-xl border border-white/15"
          />
          <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">Study Sathi</span>
        </div>

        <div className="my-10 lg:my-0 max-w-md">
          <h1 className="font-display text-3xl lg:text-4xl font-bold tracking-tight leading-tight text-balance">
            Together We Study, Together We Grow.
          </h1>
          <p className="mt-4 text-sm lg:text-base text-slate-300 leading-relaxed">
            A calm, private workspace built for Abhishek and Amrisha. Independent accounts, timestamp-accurate study tracking, manual mock analysis, PDF library, and real-time cloud sync.
          </p>

          <div className="mt-8 space-y-3 text-sm text-slate-200">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-4 h-4 text-[#93C5FD] shrink-0" />
              <span>Owner-only edit rules enforced in cloud security</span>
            </div>
            <div className="flex items-center gap-3">
              <Smartphone className="w-4 h-4 text-[#F9A8D4] shrink-0" />
              <span>Installable on Android with offline sync & caching</span>
            </div>
          </div>
        </div>

        <div className="hidden lg:flex items-center gap-4 text-xs text-slate-400">
          <span>Zero fake stats</span>
          <span aria-hidden="true">·</span>
          <span>Live partner status</span>
          <span aria-hidden="true">·</span>
          <span>Private chat</span>
        </div>
      </div>

      {/* Right auth card */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 p-7 shadow-sm">
          <h2 className="font-display text-xl font-bold text-[#172554]">
            {mode === 'signin' ? 'Sign in to your account' : 'Create your account'}
          </h2>
          <p className="mt-1 text-xs text-[#788195]">
            Separate logins for Abhishek and Amrisha. Records stay strictly separated.
          </p>

          <button
            onClick={() => void handleGoogle()}
            disabled={loading}
            className="mt-6 w-full min-h-[46px] rounded-xl bg-[#172554] text-white text-sm font-medium hover:bg-[#1e316e] disabled:opacity-60 flex items-center justify-center gap-2.5 transition-colors"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#FFFFFF"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="my-5 flex items-center gap-3 text-xs text-[#788195]">
            <div className="h-px flex-1 bg-slate-200" />
            <span>or email</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F8F9FC] rounded-xl mb-4">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError('');
              }}
              className={`flex-1 min-h-[38px] text-xs font-medium rounded-lg transition-colors ${
                mode === 'signin' ? 'bg-white text-[#172554] shadow-xs' : 'text-[#788195]'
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
              className={`flex-1 min-h-[38px] text-xs font-medium rounded-lg transition-colors ${
                mode === 'signup' ? 'bg-white text-[#172554] shadow-xs' : 'text-[#788195]'
              }`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name (e.g. Abhishek or Amrisha)"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:outline-none focus:border-[#356AE6]"
                  required
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPersona('abhishek')}
                    className={`min-h-[40px] rounded-xl text-xs font-medium border transition-colors ${
                      persona === 'abhishek'
                        ? 'bg-[#EAF1FF] border-[#356AE6] text-[#1D4ED8]'
                        : 'border-slate-200 text-[#788195]'
                    }`}
                  >
                    Abhishek · Blue
                  </button>
                  <button
                    type="button"
                    onClick={() => setPersona('amrisha')}
                    className={`min-h-[40px] rounded-xl text-xs font-medium border transition-colors ${
                      persona === 'amrisha'
                        ? 'bg-[#FCEBF2] border-[#DB2777] text-[#BE185D]'
                        : 'border-slate-200 text-[#788195]'
                    }`}
                  >
                    Amrisha · Pink
                  </button>
                </div>
              </>
            )}

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:outline-none focus:border-[#356AE6]"
              required
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:outline-none focus:border-[#356AE6]"
              required
            />

            {error && <p className="text-xs text-red-700 bg-red-50 rounded-xl px-3 py-2 leading-relaxed">{error}</p>}
            {notice && <p className="text-xs text-emerald-700 bg-emerald-50 rounded-xl px-3 py-2 leading-relaxed">{notice}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white text-[#172554] text-sm font-medium hover:bg-slate-50 disabled:opacity-60 transition-colors"
            >
              {mode === 'signin' ? 'Sign in with Email' : 'Create Email Account'}
            </button>
          </form>

          <div className="mt-5">
            <PWAInstallButton />
          </div>
        </div>
      </div>
    </div>
  );
}

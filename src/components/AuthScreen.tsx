import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { Disc3, Eye, EyeOff, ArrowRight, AlertCircle } from 'lucide-react';
import { auth, firebaseProjectId } from '../lib/firebase';
import { STUDIO_BACKDROP_IMAGE } from '../data/demoData';

interface AuthScreenProps {
  onEnterDemo: () => void;
  onOpenPrivacy: () => void;
}

export function AuthScreen({ onEnterDemo, onOpenPrivacy }: AuthScreenProps) {
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [needsEmailProviderSetup, setNeedsEmailProviderSetup] = useState(false);

  function mapAuthError(err: unknown): string {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code: unknown }).code)
        : '';
    if (code === 'auth/operation-not-allowed') {
      setNeedsEmailProviderSetup(true);
      return 'Email/Password sign-in is not yet enabled in this Firebase project.';
    }
    if (code === 'auth/invalid-email') return 'Please enter a valid email address.';
    if (code === 'auth/weak-password') return 'Password must be at least 6 characters.';
    if (code === 'auth/email-already-in-use') {
      return 'An account already exists with this email. Switch to Sign In.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Incorrect email or password. Please check your details and try again.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Sign-in window was closed before completing.';
    }
    return err instanceof Error ? err.message : 'Unable to authenticate right now.';
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setNeedsEmailProviderSetup(false);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage('Enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await createUserWithEmailAndPassword(auth, trimmedEmail, password);
      } else {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
      }
    } catch (err) {
      setErrorMessage(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleSignIn() {
    setErrorMessage(null);
    setNeedsEmailProviderSetup(false);
    setSubmitting(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (err) {
      setErrorMessage(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0B0B10] text-[#F4F4F6] flex flex-col">
      {/* Clean 3-zone top bar */}
      <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-4 flex items-center justify-between gap-8 border-b border-[#1E1E2B]">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <Disc3 className="w-5 h-5 text-[#A78BFA]" aria-hidden="true" />
          <span className="text-lg font-bold tracking-tight text-white">CueSheet</span>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm text-[#A1A1B5]">
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Privacy Policy
          </button>
        </nav>

        <button
          type="button"
          onClick={onEnterDemo}
          className="px-4 py-2 text-sm font-medium text-white bg-[#1C1C27] hover:bg-[#272736] border border-[#323246] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
        >
          Try the demo
        </button>
      </header>

      {/* Main 2-column studio split */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        {/* Left column: Studio hero & demo anchor */}
        <section className="lg:col-span-7 flex flex-col justify-between bg-[#13131B] border border-[#242434] rounded-2xl overflow-hidden">
          <div className="relative h-56 sm:h-72 lg:h-80 w-full overflow-hidden bg-[#181824]">
            <img
              src={STUDIO_BACKDROP_IMAGE}
              alt="Recording studio mixing console with purple channel lights"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#13131B] via-[#13131B]/45 to-transparent" />
          </div>

          <div className="p-6 sm:p-8 space-y-6 flex-1 flex flex-col justify-between">
            <div className="space-y-3">
              <p className="text-xs font-medium text-[#A78BFA] tracking-wide">
                Independent Release Workspace
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
                Get every single, EP, and album out on schedule.
              </h1>
              <p className="text-[15px] text-[#A1A1B5] leading-relaxed max-w-xl">
                Track production stages from writing through mastering, keep artwork and upload
                deadlines on time, and monitor every dollar of your CAD release budget in one
                private workspace.
              </p>
            </div>

            <div className="pt-4 border-t border-[#242434] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-sm text-[#A1A1B5]">
                Want to explore first? Open a sample 4-track EP with no sign-in required.
              </div>
              <button
                type="button"
                onClick={onEnterDemo}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
              >
                Try the demo
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* Right column: Email sign-in / registration */}
        <section className="lg:col-span-5 bg-[#13131B] border border-[#242434] rounded-2xl p-6 sm:p-8 flex flex-col justify-center">
          <div className="space-y-6">
            <div className="space-y-1.5">
              <h2 className="text-2xl font-bold text-white">
                {mode === 'signin' ? 'Sign in to your studio' : 'Create artist account'}
              </h2>
              <p className="text-sm text-[#A1A1B5]">
                Your releases, tracks, and budgets are private to your account.
              </p>
            </div>

            {/* Segmented control: Sign In | Create Account */}
            <div
              className="grid grid-cols-2 gap-1 p-1 bg-[#0B0B10] border border-[#242434] rounded-xl"
              role="tablist"
              aria-label="Authentication mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                onClick={() => {
                  setMode('signin');
                  setErrorMessage(null);
                }}
                className={`py-2.5 px-3 text-sm font-medium rounded-lg transition-colors min-h-[44px] whitespace-nowrap ${
                  mode === 'signin'
                    ? 'bg-[#1C1C27] text-white'
                    : 'text-[#A1A1B5] hover:text-white'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => {
                  setMode('register');
                  setErrorMessage(null);
                }}
                className={`py-2.5 px-3 text-sm font-medium rounded-lg transition-colors min-h-[44px] whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-[#1C1C27] text-white'
                    : 'text-[#A1A1B5] hover:text-white'
                }`}
              >
                Register
              </button>
            </div>

            {errorMessage && (
              <div
                className="p-3.5 rounded-xl bg-[#DC2626]/10 border border-[#DC2626]/40 text-sm text-[#FCA5A5] space-y-2"
                role="alert"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-[#F87171] shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
                {needsEmailProviderSetup && (
                  <p className="text-xs text-[#FCA5A5]/90 pl-6 leading-relaxed">
                    To enable email/password sign-in: open the Firebase Console for project{' '}
                    <span className="font-mono text-white">{firebaseProjectId}</span>, go to
                    Authentication &rarr; Sign-in method, enable Email/Password, and save. You can
                    also use Continue with Google below right away.
                  </p>
                )}
              </div>
            )}

            <form onSubmit={handleEmailSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="auth-email" className="block text-sm font-medium text-[#D4D4E0]">
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="artist@studio.ca"
                  className="w-full px-3.5 py-2.5 bg-[#0B0B10] border border-[#2C2C3E] focus:border-[#8B5CF6] rounded-lg text-sm text-white placeholder-[#6B6B80] min-h-[44px]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="auth-password" className="block text-sm font-medium text-[#D4D4E0]">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter your password'}
                    className="w-full pl-3.5 pr-12 py-2.5 bg-[#0B0B10] border border-[#2C2C3E] focus:border-[#8B5CF6] rounded-lg text-sm text-white placeholder-[#6B6B80] min-h-[44px]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center text-[#A1A1B5] hover:text-white rounded-md"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors min-h-[44px]"
              >
                {submitting
                  ? 'Please wait...'
                  : mode === 'signin'
                    ? 'Sign in with email'
                    : 'Create account'}
              </button>
            </form>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[#242434]" />
              <span className="shrink mx-3 text-xs text-[#7E7E96]">or</span>
              <div className="flex-grow border-t border-[#242434]" />
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={submitting}
              className="w-full py-2.5 px-4 bg-[#1C1C27] hover:bg-[#272736] border border-[#323246] disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors min-h-[44px]"
            >
              Continue with Google
            </button>

            <div className="pt-2 flex items-center justify-between text-xs text-[#7E7E96]">
              <span>Each account is private.</span>
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="text-[#A78BFA] hover:underline py-2"
              >
                Privacy Policy
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

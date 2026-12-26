import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Sparkles,
  User,
} from 'lucide-react';
import type { AuthScreen } from '../../types';
import { isGoogleAuthEnabled, isSupabaseConfigured, supabase } from '../../lib/supabase';
import { useApp } from '../../context/AppContext';
import { KitchenLogo } from '../ui/Logo';
import { Button } from '../ui/Shared';

export function AuthView({ onDone }: { onDone: () => void }) {
  const { enterLocalMode, notify, setUser } = useApp();
  const [screen, setScreen] = useState<AuthScreen>('welcome');
  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [legalDialog, setLegalDialog] = useState<'terms' | 'privacy' | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const clearFeedback = () => {
    setError('');
    setInfo('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (!email.includes('@') || password.length < 6) {
      setError('Enter a valid email and password (at least 6 characters).');
      return;
    }
    if (!supabase) {
      setError(
        'Supabase Auth is not configured in this build. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable real account login, or continue in Local Kitchen Mode below.',
      );
      return;
    }
    setLoading(true);
    const { data, error: authErr } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (authErr) {
      setError(authErr.message);
      return;
    }
    if (data.user) {
      setUser({
        id: data.user.id,
        email: data.user.email || email,
        mobileNumber: (data.user.user_metadata?.mobile_number as string) || undefined,
        fullName: (data.user.user_metadata?.full_name as string) || email.split('@')[0],
        role: 'user',
        planTier: 'free',
        isLocalSession: false,
        onboardingCompleted: true,
        createdAt: data.user.created_at,
      });
      if (!rememberMe) {
        sessionStorage.setItem('kitchen_ai_ephemeral', '1');
      }
      notify('Welcome back to Kitchen AI!', 'success');
      onDone();
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (!fullName.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!acceptTerms) {
      setError('Please accept the Terms & Conditions and Privacy Policy to continue.');
      return;
    }
    if (!supabase) {
      setError(
        'Supabase Auth is not configured. Add your Supabase project credentials in .env to create cloud accounts, or continue in Local Kitchen Mode.',
      );
      return;
    }
    setLoading(true);
    const { error: authErr } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName.trim(), mobile_number: mobileNumber.trim() || undefined } },
    });
    setLoading(false);
    if (authErr) {
      setError(authErr.message);
      return;
    }
    setScreen('verify-email');
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (!email.includes('@')) {
      setError('Enter the email associated with your account.');
      return;
    }
    if (!supabase) {
      setError('Password reset requires a configured Supabase project.');
      return;
    }
    setLoading(true);
    const { error: authErr } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (authErr) setError(authErr.message);
    else setInfo('Reset instructions have been sent if this email exists.');
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (password.length < 8 || password !== confirmPassword) {
      setError('Passwords must match and be at least 8 characters.');
      return;
    }
    if (!supabase) {
      setError('Supabase Auth is not configured.');
      return;
    }
    setLoading(true);
    const { error: authErr } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (authErr) setError(authErr.message);
    else {
      setInfo('Password updated successfully.');
      setScreen('login');
    }
  };

  const handleGoogle = async () => {
    if (!supabase || !isGoogleAuthEnabled) {
      setError('Google sign-in is disabled until configured in Supabase Auth.');
      return;
    }
    await supabase.auth.signInWithOAuth({ provider: 'google' });
  };

  return (
    <div className="min-h-screen bg-cream-100 dark:bg-forest-950 grid lg:grid-cols-2">
      {/* Left Hero Visual */}
      <div className="relative hidden overflow-hidden bg-forest-900 lg:flex flex-col justify-between p-12 text-cream-50">
        <img
          src="/images/hero-ingredients.jpg"
          alt="Fresh culinary ingredients"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-950 via-forest-900/75 to-forest-900/50" />
        <div className="relative">
          <KitchenLogo size={42} showText light />
        </div>
        <div className="relative max-w-md space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-saffron-400 backdrop-blur">
            <Sparkles size={13} /> Commercial-Grade Culinary Platform
          </div>
          <h1 className="font-display text-4xl font-bold leading-tight">
            Cook smarter with what’s already in your kitchen.
          </h1>
          <p className="text-sm leading-relaxed text-forest-200">
            Scan ingredients with AI vision, explore Indian & global recipes, manage expiry dates,
            plan weekly meals, and follow hands-free step-by-step cooking guides.
          </p>
        </div>
        <div className="relative flex items-center gap-6 text-xs text-forest-200">
          <span>English · हिन्दी · অসমীয়া</span>
          <span>Offline-Friendly Pantry</span>
          <span>Supabase RLS Ready</span>
        </div>
      </div>

      {/* Right Auth Panel */}
      <div className="flex flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="mb-6 flex justify-center lg:hidden">
            <KitchenLogo size={44} showText />
          </div>

          {!isSupabaseConfigured && (
            <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-amber-300/70 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-700/50 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" />
              <div>
                <div className="font-semibold">Supabase Auth Not Configured</div>
                <p className="mt-0.5 leading-relaxed opacity-90">
                  We never fake login. You can enter <strong>Local Kitchen Mode</strong> to use the
                  entire app offline on this device, or add Supabase keys in <code>.env</code> for
                  cloud accounts.
                </p>
              </div>
            </div>
          )}

          <div className="kitchen-card p-6 sm:p-8">
            {screen === 'welcome' && (
              <div className="space-y-5 text-center">
                <div>
                  <h2 className="font-display text-3xl font-bold text-forest-950 dark:text-cream-50">
                    Welcome to Kitchen AI
                  </h2>
                  <p className="mt-2 text-sm text-forest-700/80 dark:text-cream-200/75">
                    Your Smart AI Kitchen Assistant — scan, cook, plan, and waste less.
                  </p>
                </div>

                <div className="overflow-hidden rounded-2xl h-40 lg:hidden">
                  <img
                    src="/images/hero-ingredients.jpg"
                    alt="Kitchen ingredients"
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="space-y-2.5">
                  <Button
                    className="w-full"
                    size="lg"
                    onClick={() => {
                      enterLocalMode(fullName || 'Home Chef');
                      onDone();
                    }}
                  >
                    Get Started (Local Mode) <ArrowRight size={18} />
                  </Button>
                  <div className="grid grid-cols-2 gap-2.5">
                    <Button variant="secondary" onClick={() => { clearFeedback(); setScreen('login'); }}>
                      Login
                    </Button>
                    <Button variant="outline" onClick={() => { clearFeedback(); setScreen('signup'); }}>
                      Sign Up
                    </Button>
                  </div>
                </div>

                <p className="text-[11px] text-forest-600/70 dark:text-forest-300/70">
                  By continuing you agree to our{' '}
                  <button type="button" onClick={() => setLegalDialog('terms')} className="font-semibold underline hover:text-forest-900 dark:hover:text-cream-50">
                    Terms
                  </button>{' '}
                  and{' '}
                  <button type="button" onClick={() => setLegalDialog('privacy')} className="font-semibold underline hover:text-forest-900 dark:hover:text-cream-50">
                    Privacy Policy
                  </button>
                  .
                </p>
              </div>
            )}

            {screen === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50">Sign In</h2>
                  <p className="text-xs text-forest-600/75 dark:text-cream-200/70">
                    Access your synced Kitchen AI account.
                  </p>
                </div>
                {error && <div className="rounded-xl bg-red-50 p-3 text-xs text-red-700 dark:bg-red-950/50 dark:text-red-300">{error}</div>}
                {info && <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">{info}</div>}

                <InputField icon={<Mail size={16} />} type="email" placeholder="you@example.com" value={email} onChange={setEmail} label="Email" />
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-forest-800 dark:text-cream-200">Password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-forest-500/70" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border border-cream-300 bg-cream-50 py-2.5 pl-10 pr-10 text-sm focus:border-forest-500 focus:outline-none dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-forest-500"
                    >
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex items-center gap-2 text-forest-700 dark:text-cream-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded accent-forest-700"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => { clearFeedback(); setScreen('forgot-password'); }}
                    className="font-semibold text-forest-600 hover:underline dark:text-saffron-400"
                  >
                    Forgot password?
                  </button>
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Signing in...' : 'Sign In'}
                </Button>

                {isGoogleAuthEnabled && (
                  <Button type="button" variant="outline" className="w-full" onClick={handleGoogle}>
                    Continue with Google
                  </Button>
                )}

                <div className="flex items-center justify-between pt-2 text-xs text-forest-600 dark:text-forest-300">
                  <button type="button" onClick={() => setScreen('welcome')} className="hover:underline">
                    ← Back
                  </button>
                  <button type="button" onClick={() => { clearFeedback(); setScreen('signup'); }} className="font-semibold text-forest-700 dark:text-saffron-400 hover:underline">
                    Need an account? Sign Up
                  </button>
                </div>
              </form>
            )}

            {screen === 'signup' && (
              <form onSubmit={handleSignup} className="space-y-3.5">
                <div>
                  <h2 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50">Create Account</h2>
                  <p className="text-xs text-forest-600/75 dark:text-cream-200/70">
                    Sync recipes, meal plans, and pantry across devices.
                  </p>
                </div>
                {error && <div className="rounded-xl bg-red-50 p-3 text-xs text-red-700 dark:bg-red-950/50 dark:text-red-300">{error}</div>}
                <InputField icon={<User size={16} />} type="text" placeholder="Full Name" value={fullName} onChange={setFullName} label="Full Name" />
                <InputField icon={<Mail size={16} />} type="email" placeholder="you@example.com" value={email} onChange={setEmail} label="Email" />
                <InputField icon={<User size={16} />} type="tel" placeholder="+91 98765 43210 (optional)" value={mobileNumber} onChange={setMobileNumber} label="Mobile Number (optional)" />
                <InputField icon={<Lock size={16} />} type="password" placeholder="At least 8 characters" value={password} onChange={setPassword} label="Password" />
                <InputField icon={<Lock size={16} />} type="password" placeholder="Confirm password" value={confirmPassword} onChange={setConfirmPassword} label="Confirm Password" />

                <label className="flex items-start gap-2 text-xs text-forest-700 dark:text-cream-200 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={acceptTerms}
                    onChange={(e) => setAcceptTerms(e.target.checked)}
                    className="mt-0.5 rounded accent-forest-700"
                  />
                  <span>
                    I accept the{' '}
                    <button type="button" onClick={() => setLegalDialog('terms')} className="font-semibold underline">
                      Terms & Conditions
                    </button>{' '}
                    and{' '}
                    <button type="button" onClick={() => setLegalDialog('privacy')} className="font-semibold underline">
                      Privacy Policy
                    </button>.
                  </span>
                </label>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Creating account...' : 'Create Account'}
                </Button>
                <div className="flex items-center justify-between pt-1 text-xs text-forest-600 dark:text-forest-300">
                  <button type="button" onClick={() => setScreen('welcome')} className="hover:underline">
                    ← Back
                  </button>
                  <button type="button" onClick={() => { clearFeedback(); setScreen('login'); }} className="font-semibold text-forest-700 dark:text-saffron-400 hover:underline">
                    Already have an account?
                  </button>
                </div>
              </form>
            )}

            {legalDialog && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
                <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-elevated dark:bg-[#10261C] space-y-4">
                  <h3 className="font-display text-xl font-bold">
                    {legalDialog === 'terms' ? 'Terms & Conditions' : 'Privacy Policy'}
                  </h3>
                  <p className="text-xs leading-relaxed text-forest-700 dark:text-cream-200">
                    {legalDialog === 'terms'
                      ? 'Kitchen AI provides recipe inspiration, pantry tracking, and estimated nutrition information. Values are estimates only and not medical advice. Always verify labels for food allergies.'
                      : 'Private kitchen records belong solely to your account and are protected by Supabase Row Level Security (RLS) when connected. AI API keys remain strictly server-side.'}
                  </p>
                  <Button className="w-full" size="sm" onClick={() => setLegalDialog(null)}>Close</Button>
                </div>
              </div>
            )}

            {screen === 'verify-email' && (
              <div className="space-y-4 text-center py-4">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                  <CheckCircle2 size={28} />
                </div>
                <h2 className="font-display text-2xl font-bold">Check Your Email</h2>
                <p className="text-sm text-forest-700/80 dark:text-cream-200/75">
                  We sent a verification link to <strong>{email}</strong>. Click the link to activate
                  your account, then sign in.
                </p>
                <Button className="w-full" onClick={() => setScreen('login')}>
                  Back to Sign In
                </Button>
              </div>
            )}

            {screen === 'forgot-password' && (
              <form onSubmit={handleForgot} className="space-y-4">
                <h2 className="font-display text-2xl font-bold">Forgot Password</h2>
                <p className="text-xs text-forest-600/80 dark:text-cream-200/70">
                  Enter your email to receive a password reset link.
                </p>
                {error && <div className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</div>}
                {info && <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-700">{info}</div>}
                <InputField icon={<Mail size={16} />} type="email" placeholder="you@example.com" value={email} onChange={setEmail} label="Email" />
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Sending...' : 'Send Reset Link'}
                </Button>
                <div className="flex justify-between text-xs">
                  <button type="button" onClick={() => setScreen('login')} className="hover:underline">← Back to Sign In</button>
                  <button type="button" onClick={() => setScreen('reset-password')} className="text-forest-600 hover:underline">Have reset session?</button>
                </div>
              </form>
            )}

            {screen === 'reset-password' && (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <h2 className="font-display text-2xl font-bold">Reset Password</h2>
                {error && <div className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</div>}
                {info && <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-700">{info}</div>}
                <InputField icon={<Lock size={16} />} type="password" placeholder="New password (8+ chars)" value={password} onChange={setPassword} label="New Password" />
                <InputField icon={<Lock size={16} />} type="password" placeholder="Confirm new password" value={confirmPassword} onChange={setConfirmPassword} label="Confirm Password" />
                <Button type="submit" className="w-full" disabled={loading}>
                  Update Password
                </Button>
                <button type="button" onClick={() => setScreen('login')} className="text-xs hover:underline">
                  ← Back to Sign In
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function InputField({
  label,
  icon,
  type,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  icon: React.ReactNode;
  type: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const inputId = `field-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return (
    <div className="space-y-1">
      <label htmlFor={inputId} className="text-xs font-semibold text-forest-800 dark:text-cream-200">{label}</label>
      <div className="relative">
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-forest-500/70">{icon}</span>
        <input
          id={inputId}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-cream-300 bg-cream-50 py-2.5 pl-10 pr-4 text-sm text-forest-950 focus:border-forest-500 focus:outline-none focus:ring-2 focus:ring-forest-500/20 dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
        />
      </div>
    </div>
  );
}

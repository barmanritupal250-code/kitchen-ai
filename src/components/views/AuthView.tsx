import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
  Sparkles,
  User,
} from 'lucide-react';
import type { AuthScreen } from '../../types';
import {
  getOAuthRedirectUrl,
  isFacebookAuthEnabled,
  isGoogleAuthEnabled,
  isPhoneAuthEnabled,
  isSupabaseConfigured,
  supabase,
} from '../../lib/supabase';
import { useApp } from '../../context/AppContext';
import { KitchenLogo } from '../ui/Logo';
import { Button } from '../ui/Shared';

const COUNTRY_CODES = [
  { code: '+91', label: 'IN +91' },
  { code: '+1', label: 'US +1' },
  { code: '+44', label: 'UK +44' },
  { code: '+971', label: 'UAE +971' },
  { code: '+880', label: 'BD +880' },
  { code: '+977', label: 'NP +977' },
];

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
  const [showCloudSetup, setShowCloudSetup] = useState(false);
  const [legalDialog, setLegalDialog] = useState<'terms' | 'privacy' | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Phone OTP Login state
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneInput, setPhoneInput] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [resendSeconds, setResendSeconds] = useState(0);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const t = setTimeout(() => setResendSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendSeconds]);

  const clearFeedback = () => {
    setError('');
    setInfo('');
  };

  const fullPhone = `${countryCode}${phoneInput.replace(/\D/g, '')}`;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (!email.includes('@') || password.length < 6) {
      setError('Enter a valid email and password (at least 6 characters).');
      return;
    }
    if (!supabase) {
      setError(
        'Supabase Auth is not configured in this APK build yet. Add VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY to enable real login, or tap "Get Started (Local Mode)".',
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
        mobileNumber: (data.user.user_metadata?.mobile_number as string) || data.user.phone || undefined,
        fullName: (data.user.user_metadata?.full_name as string) || email.split('@')[0],
        role: 'user',
        planTier: 'free',
        isLocalSession: false,
        onboardingCompleted: true,
        createdAt: data.user.created_at,
      });
      if (!rememberMe) sessionStorage.setItem('kitchen_ai_ephemeral', '1');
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
        'Supabase Auth is not configured in this build. Add Supabase project credentials in .env / GitHub Secrets to create cloud accounts, or use Local Kitchen Mode.',
      );
      return;
    }
    setLoading(true);
    const { error: authErr } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName.trim(), mobile_number: mobileNumber.trim() || undefined },
        emailRedirectTo: getOAuthRedirectUrl(),
      },
    });
    setLoading(false);
    if (authErr) {
      setError(authErr.message);
      return;
    }
    setScreen('verify-email');
  };

  const handleGoogle = async () => {
    clearFeedback();
    if (!supabase || !isGoogleAuthEnabled) {
      setError(
        'Google Login setup required: Add VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY & VITE_ENABLE_GOOGLE_AUTH=true, and enable Google OAuth provider inside your Supabase Dashboard (Authentication → Providers → Google).',
      );
      return;
    }
    setLoading(true);
    const { error: authErr } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: getOAuthRedirectUrl() },
    });
    setLoading(false);
    if (authErr) setError(authErr.message);
  };

  const handleFacebook = async () => {
    clearFeedback();
    if (!supabase || !isFacebookAuthEnabled) {
      setError(
        'Facebook Login setup required: Add VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY & VITE_ENABLE_FACEBOOK_AUTH=true, and add your Meta App ID & Secret inside Supabase Dashboard (Authentication → Providers → Facebook).',
      );
      return;
    }
    setLoading(true);
    const { error: authErr } = await supabase.auth.signInWithOAuth({
      provider: 'facebook',
      options: { redirectTo: getOAuthRedirectUrl() },
    });
    setLoading(false);
    if (authErr) setError(authErr.message);
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    const digits = phoneInput.replace(/\D/g, '');
    if (digits.length < 8 || digits.length > 13) {
      setError('Enter a valid mobile number (e.g. 9876543210).');
      return;
    }
    if (!supabase || !isPhoneAuthEnabled) {
      setError(
        'Mobile OTP Login setup required: Connect Supabase Auth (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_ENABLE_PHONE_AUTH=true) and configure an SMS provider (Twilio / MessageBird / Vonage) in Supabase Dashboard → Authentication → Providers → Phone. No fake OTPs are generated.',
      );
      return;
    }
    setLoading(true);
    const { error: otpErr } = await supabase.auth.signInWithOtp({ phone: fullPhone });
    setLoading(false);
    if (otpErr) {
      setError(otpErr.message);
      return;
    }
    setOtpSent(true);
    setResendSeconds(30);
    setInfo(`6-digit OTP sent to ${fullPhone}.`);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (otpCode.trim().length < 4) {
      setError('Enter the SMS OTP code you received.');
      return;
    }
    if (!supabase) {
      setError('Supabase Auth is not configured.');
      return;
    }
    setLoading(true);
    const { data, error: verifyErr } = await supabase.auth.verifyOtp({
      phone: fullPhone,
      token: otpCode.trim(),
      type: 'sms',
    });
    setLoading(false);
    if (verifyErr) {
      setError(verifyErr.message);
      return;
    }
    if (data.user) {
      setUser({
        id: data.user.id,
        email: data.user.email || `${fullPhone}@phone.kitchenai`,
        mobileNumber: data.user.phone || fullPhone,
        fullName: (data.user.user_metadata?.full_name as string) || 'Home Chef',
        role: 'user',
        planTier: 'free',
        isLocalSession: false,
        onboardingCompleted: true,
        createdAt: data.user.created_at,
      });
      notify('Logged in with Mobile OTP!', 'success');
      onDone();
    }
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
      redirectTo: `${getOAuthRedirectUrl()}/reset-password`,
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

  const hasAnySocialAuth = isGoogleAuthEnabled || isFacebookAuthEnabled || isPhoneAuthEnabled;

  const socialButtons = hasAnySocialAuth ? (
    <div className="space-y-2.5">
      <div className="relative my-1 flex items-center justify-center">
        <div className="w-full border-t border-cream-300 dark:border-forest-800" />
        <span className="absolute bg-white px-3 text-[11px] font-semibold uppercase tracking-wider text-forest-500/80 dark:bg-[#10261C] dark:text-forest-300">
          or continue with
        </span>
      </div>

      {(isGoogleAuthEnabled || isFacebookAuthEnabled) && (
        <div className={`grid gap-2.5 ${isGoogleAuthEnabled && isFacebookAuthEnabled ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {isGoogleAuthEnabled && (
            <button
              type="button"
              onClick={handleGoogle}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-cream-300 bg-white px-3 py-2.5 text-xs font-semibold text-forest-950 shadow-sm transition hover:bg-cream-50 disabled:opacity-50 dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100 dark:hover:bg-forest-800"
            >
              <GoogleIcon />
              Google
            </button>
          )}

          {isFacebookAuthEnabled && (
            <button
              type="button"
              onClick={handleFacebook}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#1877F2]/30 bg-[#1877F2] px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#166FE5] disabled:opacity-50"
            >
              <FacebookIcon />
              Facebook
            </button>
          )}
        </div>
      )}

      {isPhoneAuthEnabled && (
        <button
          type="button"
          onClick={() => {
            clearFeedback();
            setOtpSent(false);
            setOtpCode('');
            setScreen('phone-login');
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-forest-300 bg-forest-50/70 px-3 py-2.5 text-xs font-semibold text-forest-900 transition hover:bg-forest-100 dark:border-forest-700 dark:bg-forest-900/70 dark:text-cream-100 dark:hover:bg-forest-800"
        >
          <Smartphone size={15} className="text-forest-700 dark:text-saffron-400" />
          Continue with Mobile Number (OTP)
        </button>
      )}
    </div>
  ) : null;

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
            <Sparkles size={13} /> Smart AI Cooking Assistant
          </div>
          <h1 className="font-display text-4xl font-bold leading-tight">
            Cook smarter with what’s already in your kitchen.
          </h1>
          <p className="text-sm leading-relaxed text-forest-200">
            Scan ingredients, discover dishes &amp; cooking videos, manage expiry dates,
            plan weekly meals, and follow hands-free step-by-step guides.
          </p>
        </div>
        <div className="relative flex items-center gap-6 text-xs text-forest-200">
          <span>English · हिन्दी · অসমীয়া</span>
          <span>Offline-Friendly Pantry</span>
          <span>No Login Required</span>
        </div>
      </div>

      {/* Right Auth Panel */}
      <div className="flex flex-col items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-md">
          <div className="mb-5 flex justify-center lg:hidden">
            <KitchenLogo size={44} showText />
          </div>

          <div className="kitchen-card p-6 sm:p-8">
            {screen === 'welcome' && (
              <div className="space-y-4 text-center">
                <div>
                  <h2 className="font-display text-3xl font-bold text-forest-950 dark:text-cream-50">
                    Welcome to Kitchen AI
                  </h2>
                  <p className="mt-1.5 text-sm text-forest-700/80 dark:text-cream-200/75">
                    Your Smart AI Kitchen Assistant — scan, cook, plan, and watch recipes.
                  </p>
                </div>

                {error && <div className="rounded-xl bg-red-50 p-3 text-left text-xs leading-relaxed text-red-700 dark:bg-red-950/50 dark:text-red-300">{error}</div>}

                <div className="overflow-hidden rounded-2xl h-40 lg:hidden">
                  <img src="/images/hero-ingredients.jpg" alt="Kitchen ingredients" className="h-full w-full object-cover" />
                </div>

                {!isSupabaseConfigured ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      enterLocalMode(fullName.trim() || 'Home Chef');
                      onDone();
                    }}
                    className="space-y-3 text-left"
                  >
                    <InputField
                      icon={<User size={16} />}
                      type="text"
                      placeholder="Your name (optional, e.g. Ritupal)"
                      value={fullName}
                      onChange={setFullName}
                      label="What should we call you?"
                    />
                    <Button type="submit" className="w-full" size="lg">
                      Start Cooking <ArrowRight size={18} />
                    </Button>
                    <div className="flex items-start gap-2 rounded-xl bg-forest-50 p-3 text-[11px] leading-relaxed text-forest-800 dark:bg-forest-900/60 dark:text-forest-200">
                      <ShieldCheck size={15} className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>
                        <strong>No login needed!</strong> All recipes, cooking videos, kitchen inventory, meal plans, and shopping lists work right away and save safely on your phone.
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowCloudSetup((v) => !v)}
                      className="flex w-full items-center justify-center gap-1 pt-1 text-[11px] font-semibold text-forest-600/80 hover:text-forest-900 dark:text-forest-300/80 dark:hover:text-cream-50"
                    >
                      Optional: Cloud Sync Login (Email / Google / Facebook / OTP)
                      <ChevronDown size={13} className={`transition-transform ${showCloudSetup ? 'rotate-180' : ''}`} />
                    </button>

                    {showCloudSetup && (
                      <div className="rounded-xl border border-cream-200 bg-cream-50 p-3 text-[11px] leading-relaxed text-forest-700 dark:border-forest-800 dark:bg-forest-950/60 dark:text-cream-200/80 space-y-1.5">
                        <div className="font-semibold text-forest-950 dark:text-cream-50">
                          Developer Setup for Real Cloud Accounts
                        </div>
                        <p>
                          Cloud sign-in is disabled in this APK because no backend auth project is connected yet (we never simulate login or OTPs).
                        </p>
                        <p>
                          To enable Email, Google, Facebook &amp; SMS OTP, configure a free Supabase project and add <code>VITE_SUPABASE_URL</code>, <code>VITE_SUPABASE_ANON_KEY</code>, and provider flags before building.
                        </p>
                      </div>
                    )}
                  </form>
                ) : (
                  <>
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
                        Email Login
                      </Button>
                      <Button variant="outline" onClick={() => { clearFeedback(); setScreen('signup'); }}>
                        Sign Up
                      </Button>
                    </div>

                    {socialButtons}
                  </>
                )}

                <p className="pt-1 text-[11px] text-forest-600/70 dark:text-forest-300/70">
                  By continuing you agree to our{' '}
                  <button type="button" onClick={() => setLegalDialog('terms')} className="font-semibold underline hover:text-forest-900 dark:hover:text-cream-50">
                    Terms
                  </button>{' '}
                  and{' '}
                  <button type="button" onClick={() => setLegalDialog('privacy')} className="font-semibold underline hover:text-forest-900 dark:hover:text-cream-50">
                    Privacy Policy
                  </button>.
                </p>
              </div>
            )}

            {screen === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50">Sign In</h2>
                  <p className="text-xs text-forest-600/75 dark:text-cream-200/70">
                    Sign in with Email, Google, Facebook, or Mobile OTP.
                  </p>
                </div>
                {error && <div className="rounded-xl bg-red-50 p-3 text-xs leading-relaxed text-red-700 dark:bg-red-950/50 dark:text-red-300">{error}</div>}
                {info && <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">{info}</div>}

                <InputField icon={<Mail size={16} />} type="email" placeholder="you@example.com" value={email} onChange={setEmail} label="Email" />
                <div className="space-y-1">
                  <label htmlFor="field-login-password" className="text-xs font-semibold text-forest-800 dark:text-cream-200">Password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-forest-500/70" />
                    <input
                      id="field-login-password"
                      type={showPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border border-cream-300 bg-cream-50 py-2.5 pl-10 pr-10 text-sm focus:border-forest-500 focus:outline-none dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
                    />
                    <button type="button" onClick={() => setShowPass((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-forest-500" aria-label="Toggle password">
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex items-center gap-2 text-forest-700 dark:text-cream-200 cursor-pointer">
                    <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="rounded accent-forest-700" />
                    Remember me
                  </label>
                  <button type="button" onClick={() => { clearFeedback(); setScreen('forgot-password'); }} className="font-semibold text-forest-600 hover:underline dark:text-saffron-400">
                    Forgot password?
                  </button>
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Signing in...' : 'Sign In'}
                </Button>

                {socialButtons}

                <div className="flex items-center justify-between pt-1 text-xs text-forest-600 dark:text-forest-300">
                  <button type="button" onClick={() => { clearFeedback(); setScreen('welcome'); }} className="hover:underline">
                    ← Back
                  </button>
                  <button type="button" onClick={() => { clearFeedback(); setScreen('signup'); }} className="font-semibold text-forest-700 dark:text-saffron-400 hover:underline">
                    Need an account? Sign Up
                  </button>
                </div>
              </form>
            )}

            {screen === 'phone-login' && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50">
                    Mobile OTP Login
                  </h2>
                  <p className="text-xs text-forest-600/75 dark:text-cream-200/70">
                    Sign in securely using an SMS one-time password.
                  </p>
                </div>
                {error && <div className="rounded-xl bg-red-50 p-3 text-xs leading-relaxed text-red-700 dark:bg-red-950/50 dark:text-red-300">{error}</div>}
                {info && <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">{info}</div>}

                {!otpSent ? (
                  <form onSubmit={handleSendOtp} className="space-y-4">
                    <div className="space-y-1">
                      <label htmlFor="field-mobile-otp" className="text-xs font-semibold text-forest-800 dark:text-cream-200">
                        Mobile Number
                      </label>
                      <div className="flex gap-2">
                        <select
                          aria-label="Country code"
                          value={countryCode}
                          onChange={(e) => setCountryCode(e.target.value)}
                          className="rounded-xl border border-cream-300 bg-cream-50 px-2.5 py-2.5 text-xs font-semibold dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
                        >
                          {COUNTRY_CODES.map((c) => (
                            <option key={c.code} value={c.code}>{c.label}</option>
                          ))}
                        </select>
                        <input
                          id="field-mobile-otp"
                          type="tel"
                          inputMode="tel"
                          value={phoneInput}
                          onChange={(e) => setPhoneInput(e.target.value)}
                          placeholder="98765 43210"
                          className="min-w-0 flex-1 rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2.5 text-sm focus:border-forest-500 focus:outline-none dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
                        />
                      </div>
                    </div>
                    <Button type="submit" className="w-full" disabled={loading}>
                      <Smartphone size={16} /> {loading ? 'Sending OTP...' : 'Send OTP Code'}
                    </Button>
                    {!isPhoneAuthEnabled && (
                      <Button
                        type="button"
                        variant="secondary"
                        className="w-full"
                        onClick={() => {
                          enterLocalMode('Home Chef');
                          onDone();
                        }}
                      >
                        Use App in Local Mode Instead
                      </Button>
                    )}
                  </form>
                ) : (
                  <form onSubmit={handleVerifyOtp} className="space-y-4">
                    <div className="space-y-1">
                      <label htmlFor="field-otp-code" className="text-xs font-semibold text-forest-800 dark:text-cream-200">
                        Enter 6-digit OTP sent to {fullPhone}
                      </label>
                      <input
                        id="field-otp-code"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                        placeholder="••••••"
                        className="w-full rounded-xl border border-cream-300 bg-cream-50 px-4 py-3 text-center text-xl font-bold tracking-[0.4em] focus:border-forest-500 focus:outline-none dark:border-forest-700 dark:bg-forest-900 dark:text-cream-100"
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={loading}>
                      {loading ? 'Verifying...' : 'Verify & Login'}
                    </Button>
                    <div className="flex items-center justify-between text-xs">
                      <button type="button" onClick={() => setOtpSent(false)} className="hover:underline">
                        Change number
                      </button>
                      <button
                        type="button"
                        disabled={resendSeconds > 0 || loading}
                        onClick={handleSendOtp}
                        className="font-semibold text-forest-700 disabled:opacity-50 dark:text-saffron-400"
                      >
                        {resendSeconds > 0 ? `Resend in ${resendSeconds}s` : 'Resend OTP'}
                      </button>
                    </div>
                  </form>
                )}

                <div className="flex items-center justify-between pt-1 text-xs text-forest-600 dark:text-forest-300">
                  <button type="button" onClick={() => { clearFeedback(); setScreen('login'); }} className="hover:underline">
                    ← Email Login
                  </button>
                  <button type="button" onClick={() => { clearFeedback(); setScreen('welcome'); }} className="hover:underline">
                    All Options
                  </button>
                </div>
              </div>
            )}

            {screen === 'signup' && (
              <form onSubmit={handleSignup} className="space-y-3.5">
                <div>
                  <h2 className="font-display text-2xl font-bold text-forest-950 dark:text-cream-50">Create Account</h2>
                  <p className="text-xs text-forest-600/75 dark:text-cream-200/70">
                    Sync recipes, meal plans, and pantry across devices.
                  </p>
                </div>
                {error && <div className="rounded-xl bg-red-50 p-3 text-xs leading-relaxed text-red-700 dark:bg-red-950/50 dark:text-red-300">{error}</div>}
                <InputField icon={<User size={16} />} type="text" placeholder="Full Name" value={fullName} onChange={setFullName} label="Full Name" />
                <InputField icon={<Mail size={16} />} type="email" placeholder="you@example.com" value={email} onChange={setEmail} label="Email" />
                <InputField icon={<Smartphone size={16} />} type="tel" placeholder="+91 98765 43210 (optional)" value={mobileNumber} onChange={setMobileNumber} label="Mobile Number (optional)" />
                <InputField icon={<Lock size={16} />} type="password" placeholder="At least 8 characters" value={password} onChange={setPassword} label="Password" />
                <InputField icon={<Lock size={16} />} type="password" placeholder="Confirm password" value={confirmPassword} onChange={setConfirmPassword} label="Confirm Password" />

                <label className="flex items-start gap-2 text-xs text-forest-700 dark:text-cream-200 cursor-pointer pt-1">
                  <input type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} className="mt-0.5 rounded accent-forest-700" />
                  <span>
                    I accept the{' '}
                    <button type="button" onClick={() => setLegalDialog('terms')} className="font-semibold underline">Terms &amp; Conditions</button>{' '}
                    and{' '}
                    <button type="button" onClick={() => setLegalDialog('privacy')} className="font-semibold underline">Privacy Policy</button>.
                  </span>
                </label>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Creating account...' : 'Create Account'}
                </Button>

                {socialButtons}

                <div className="flex items-center justify-between pt-1 text-xs text-forest-600 dark:text-forest-300">
                  <button type="button" onClick={() => { clearFeedback(); setScreen('welcome'); }} className="hover:underline">
                    ← Back
                  </button>
                  <button type="button" onClick={() => { clearFeedback(); setScreen('login'); }} className="font-semibold text-forest-700 dark:text-saffron-400 hover:underline">
                    Already have an account?
                  </button>
                </div>
              </form>
            )}

            {screen === 'verify-email' && (
              <div className="space-y-4 text-center py-4">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                  <CheckCircle2 size={28} />
                </div>
                <h2 className="font-display text-2xl font-bold">Check Your Email</h2>
                <p className="text-sm text-forest-700/80 dark:text-cream-200/75">
                  We sent a verification link to <strong>{email}</strong>. Click the link to activate your account, then sign in.
                </p>
                <Button className="w-full" onClick={() => setScreen('login')}>Back to Sign In</Button>
              </div>
            )}

            {screen === 'forgot-password' && (
              <form onSubmit={handleForgot} className="space-y-4">
                <h2 className="font-display text-2xl font-bold">Forgot Password</h2>
                <p className="text-xs text-forest-600/80 dark:text-cream-200/70">Enter your email to receive a password reset link.</p>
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
                <Button type="submit" className="w-full" disabled={loading}>Update Password</Button>
                <button type="button" onClick={() => setScreen('login')} className="text-xs hover:underline">← Back to Sign In</button>
              </form>
            )}
          </div>
        </div>
      </div>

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

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
    </svg>
  );
}

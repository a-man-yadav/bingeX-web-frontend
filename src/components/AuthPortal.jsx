import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import gsap from 'gsap';
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { isPasswordValid } from '../utils/passwordRules';
import PasswordChecklist from './PasswordChecklist';

export const PENDING_OTP_STORAGE_KEY = 'bingex-pending-otp';

const AuthPortal = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const { showToast } = useToast();

  const isSignup = pathname === '/signup';
  const cardRef = useRef(null);
  const overlayRef = useRef(null);
  const overlayContentRef = useRef(null);
  const loginSlotRef = useRef(null);
  const signupSlotRef = useRef(null);
  const firstRenderRef = useRef(true);

  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [signupUsername, setSignupUsername] = useState('');
  const [signupIdentifier, setSignupIdentifier] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [signupLoading, setSignupLoading] = useState(false);
  const [signupError, setSignupError] = useState('');

  const [googleLoading, setGoogleLoading] = useState(false);

  useLayoutEffect(() => {
    const overlay = overlayRef.current;
    const overlayContent = overlayContentRef.current;
    const loginSlot = loginSlotRef.current;
    const signupSlot = signupSlotRef.current;

    const targetX = isSignup ? 0 : 100;
    const targetRadius = isSignup
      ? '24px 140px 140px 96px'
      : '140px 24px 96px 140px';

    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      gsap.set(overlay, {
        xPercent: targetX,
        borderRadius: targetRadius,
        force3D: true,
      });
      gsap.set(loginSlot, {
        opacity: isSignup ? 0 : 1,
        x: isSignup ? -24 : 0,
        force3D: true,
      });
      gsap.set(signupSlot, {
        opacity: isSignup ? 1 : 0,
        x: isSignup ? 0 : 24,
        force3D: true,
      });
      return undefined;
    }

    gsap.killTweensOf([overlay, overlayContent, loginSlot, signupSlot]);

    const tl = gsap.timeline({ defaults: { force3D: true, overwrite: 'auto' } });

    tl.to(
      overlay,
      {
        xPercent: targetX,
        borderRadius: targetRadius,
        duration: 0.56,
        ease: 'power3.inOut',
      },
      0
    );

    tl.fromTo(
      overlayContent,
      { opacity: 0, x: isSignup ? 22 : -22 },
      {
        opacity: 1,
        x: 0,
        duration: 0.36,
        ease: 'power2.out',
      },
      0.14
    );

    tl.to(
      loginSlot,
      {
        opacity: isSignup ? 0 : 1,
        x: isSignup ? -24 : 0,
        duration: 0.38,
        ease: 'power2.out',
      },
      isSignup ? 0 : 0.14
    );

    tl.to(
      signupSlot,
      {
        opacity: isSignup ? 1 : 0,
        x: isSignup ? 0 : 24,
        duration: 0.38,
        ease: 'power2.out',
      },
      isSignup ? 0.14 : 0
    );

    return () => tl.kill();
  }, [isSignup]);

  const handleModeSwitch = (targetPath) => {
    setLoginError('');
    setSignupError('');
    navigate(targetPath);
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    const idToken = credentialResponse?.credential;
    if (!idToken) {
      showToast({ message: 'Google sign-in did not return a token.' });
      return;
    }

    setGoogleLoading(true);
    setLoginError('');
    setSignupError('');

    try {
      await api.post('/auth/google', { idToken });
      await refreshUser();
      showToast({ message: 'Signed in with Google.' });
      navigate('/');
    } catch (err) {
      const msg = err.response?.data?.message || 'Google authentication failed.';
      if (isSignup) setSignupError(msg);
      else setLoginError(msg);
      showToast({ message: msg });
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    const email = loginIdentifier.trim().toLowerCase();
    if (!email || !loginPassword) {
      setLoginError('Please enter your email and password.');
      return;
    }

    setLoginLoading(true);
    setLoginError('');
    try {
      await api.post('/auth/login', {
        email,
        password: loginPassword,
      });
      await refreshUser();
      showToast({ message: 'Welcome back!' });
      navigate('/');
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed. Please try again.';
      setLoginError(msg);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    const username = signupUsername.trim();
    const email = signupIdentifier.trim().toLowerCase();

    if (username.length < 3 || username.length > 15) {
      setSignupError('Username must be between 3 and 15 characters.');
      return;
    }
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      setSignupError('Please enter a valid email address.');
      return;
    }
    if (!isPasswordValid(signupPassword)) {
      setSignupError('Please satisfy all password requirements below.');
      return;
    }

    setSignupLoading(true);
    setSignupError('');
    try {
      await api.post('/auth/signup', {
        username,
        email,
        password: signupPassword,
      });

      const pendingPayload = { contact: email, contactType: 'email' };
      sessionStorage.setItem(PENDING_OTP_STORAGE_KEY, JSON.stringify(pendingPayload));

      showToast({ message: `OTP sent to ${email}` });
      navigate('/verify-otp', { state: pendingPayload });
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not create account.';
      setSignupError(msg);
    } finally {
      setSignupLoading(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-white/15 bg-white/[0.06] py-3 pl-10 pr-4 text-sm text-white placeholder-white/40 outline-none transition focus:border-[#9D8CFF] focus:bg-white/[0.09]';

  const hasGoogleClientId = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

  return (
    <div className="relative z-10 flex min-h-screen w-full flex-col items-center justify-center px-4 py-8">
      <div className="mb-4 flex w-full max-w-[880px] items-center justify-between">
        <Link
          to="/"
          className="glass-control inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-white/85 transition hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Explore
        </Link>
        <Link to="/" className="text-xl font-bold tracking-tight text-white">
          Binge<span className="text-[#9D8CFF]">X</span>
        </Link>
      </div>

      {/* Mobile mode tabs */}
      <div className="glass-panel mb-4 flex w-full max-w-[880px] rounded-2xl p-1 md:hidden">
        <button
          type="button"
          onClick={() => handleModeSwitch('/login')}
          className={`flex-1 rounded-xl py-2 text-sm font-semibold transition ${
            !isSignup ? 'bg-[#9D8CFF] text-[#0E0E13]' : 'text-white/70 hover:text-white'
          }`}
        >
          Login
        </button>
        <button
          type="button"
          onClick={() => handleModeSwitch('/signup')}
          className={`flex-1 rounded-xl py-2 text-sm font-semibold transition ${
            isSignup ? 'bg-[#9D8CFF] text-[#0E0E13]' : 'text-white/70 hover:text-white'
          }`}
        >
          Sign Up
        </button>
      </div>

      {/* Morphing Glassmorphic Auth Card */}
      <div
        ref={cardRef}
        className="relative w-full max-w-[880px] overflow-hidden rounded-3xl border border-white/15 bg-[#12121A]/82 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-xl md:min-h-[560px]"
      >
        <div className="grid grid-cols-1 md:min-h-[560px] md:grid-cols-2">
          {/* LEFT SLOT: Login Form */}
          <div
            ref={loginSlotRef}
            className={`will-change-transform flex flex-col justify-center px-6 py-8 sm:px-10 ${
              isSignup ? 'hidden md:flex md:pointer-events-none' : 'flex'
            }`}
          >
            <div className="mb-6">
              <h1 className="text-3xl font-bold tracking-tight text-white">Welcome Back</h1>
              <p className="mt-1.5 text-sm text-white/60">
                Sign in with your email or Google.
              </p>
            </div>

            {loginError && (
              <div className="mb-4 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
                {loginError}
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-3.5">
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="Email address"
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
                <input
                  type={showLoginPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword((prev) => !prev)}
                  aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 transition hover:text-white"
                >
                  {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <div className="flex justify-end">
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-[#9D8CFF] transition hover:underline"
                >
                  Forgot your password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={loginLoading || googleLoading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#9D8CFF] py-3 text-sm font-semibold text-[#0E0E13] shadow-lg shadow-[#9D8CFF]/25 transition hover:bg-[#B2A4FF] disabled:opacity-60"
              >
                {loginLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loginLoading ? 'Signing in...' : 'Login'}
              </button>
            </form>

            {hasGoogleClientId && (
              <>
                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-white/15" />
                  <span className="text-[11px] uppercase tracking-wider text-white/45">or</span>
                  <div className="h-px flex-1 bg-white/15" />
                </div>
                <div className="flex justify-center">
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={() => showToast({ message: 'Google sign-in failed.' })}
                    theme="filled_black"
                    shape="pill"
                    text="signin_with"
                  />
                </div>
              </>
            )}

            <p className="mt-5 text-center text-[11px] text-white/45">
              By continuing, you agree to our{' '}
              <Link to="/privacy" className="text-[#9D8CFF] hover:underline">
                Privacy Policy
              </Link>
              .
            </p>
          </div>

          {/* RIGHT SLOT: Signup Form */}
          <div
            ref={signupSlotRef}
            className={`will-change-transform flex flex-col justify-center px-6 py-8 sm:px-10 ${
              !isSignup ? 'hidden md:flex md:pointer-events-none' : 'flex'
            }`}
          >
            <div className="mb-5">
              <h1 className="text-3xl font-bold tracking-tight text-white">Create Account</h1>
              <p className="mt-1.5 text-sm text-white/60">
                Verify via OTP to build your watchlists and custom playlists.
              </p>
            </div>

            {signupError && (
              <div className="mb-4 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
                {signupError}
              </div>
            )}

            <form onSubmit={handleSignupSubmit} className="space-y-3">
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
                <input
                  type="text"
                  autoComplete="nickname"
                  placeholder="Username (3–15 characters)"
                  maxLength={15}
                  value={signupUsername}
                  onChange={(e) => setSignupUsername(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="Email address"
                  value={signupIdentifier}
                  onChange={(e) => setSignupIdentifier(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
                <input
                  type={showSignupPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Create a strong password"
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowSignupPassword((prev) => !prev)}
                  aria-label={showSignupPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 transition hover:text-white"
                >
                  {showSignupPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>

              <PasswordChecklist password={signupPassword} />

              <button
                type="submit"
                disabled={signupLoading || googleLoading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#9D8CFF] py-3 text-sm font-semibold text-[#0E0E13] shadow-lg shadow-[#9D8CFF]/25 transition hover:bg-[#B2A4FF] disabled:opacity-60"
              >
                {signupLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                {signupLoading ? 'Sending OTP...' : 'Send Verification OTP'}
              </button>
            </form>

            {hasGoogleClientId && (
              <>
                <div className="my-4 flex items-center gap-3">
                  <div className="h-px flex-1 bg-white/15" />
                  <span className="text-[11px] uppercase tracking-wider text-white/45">or</span>
                  <div className="h-px flex-1 bg-white/15" />
                </div>
                <div className="flex justify-center">
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={() => showToast({ message: 'Google sign-in failed.' })}
                    theme="filled_black"
                    shape="pill"
                    text="signup_with"
                  />
                </div>
              </>
            )}

            <p className="mt-4 text-center text-[11px] text-white/45">
              By signing up, you agree to our{' '}
              <Link to="/privacy" className="text-[#9D8CFF] hover:underline">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>

        {/* DESKTOP SLIDING / MORPHING OVERLAY PANEL */}
        <div
          ref={overlayRef}
          className="will-change-transform absolute left-0 top-0 z-20 hidden h-full w-1/2 overflow-hidden border border-white/25 bg-[linear-gradient(145deg,rgba(157,140,255,0.92),rgba(104,88,224,0.94),rgba(42,33,89,0.98))] shadow-[0_0_50px_rgba(108,92,231,0.35)] md:flex md:items-center md:justify-center"
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.22),transparent_48%),radial-gradient(circle_at_bottom_left,rgba(157,140,255,0.28),transparent_52%)]" />

          <div ref={overlayContentRef} className="will-change-transform relative z-10 px-10 text-center text-white">
            {isSignup ? (
              <>
                <h2 className="text-3xl font-bold tracking-tight">Already a Member?</h2>
                <p className="mt-3 text-sm leading-relaxed text-white/85">
                  Log back in to track your episodes, pick up where you left off, and share curated lists.
                </p>
                <button
                  type="button"
                  onClick={() => handleModeSwitch('/login')}
                  className="mt-7 rounded-full border border-white/55 bg-white/15 px-9 py-2.5 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-white/25"
                >
                  Login
                </button>
              </>
            ) : (
              <>
                <h2 className="text-3xl font-bold tracking-tight">Hello, Friend!</h2>
                <p className="mt-3 text-sm leading-relaxed text-white/85">
                  Create your BingeX account to build separate Movie &amp; Series watchlists and smart picks.
                </p>
                <button
                  type="button"
                  onClick={() => handleModeSwitch('/signup')}
                  className="mt-7 rounded-full border border-white/55 bg-white/15 px-9 py-2.5 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-white/25"
                >
                  Sign Up
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPortal;

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, KeyRound, Loader2, Lock, Mail } from 'lucide-react';
import api from '../utils/api';
import { useToast } from '../context/useToast';
import { isPasswordValid } from '../utils/passwordRules';
import PasswordChecklist from '../components/PasswordChecklist';

const ForgotPassword = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const requestResetOtp = async (e) => {
    if (e) e.preventDefault();
    const trimmed = identifier.trim().toLowerCase();
    if (!trimmed || !/^\S+@\S+\.\S+$/.test(trimmed)) {
      setError('Enter your registered email address.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await api.post('/auth/forgot-password', { email: trimmed });
      setStep(2);
      setCooldown(60);
      showToast({ message: 'If an account exists for that email, a reset code has been sent.' });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not process reset request.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    const cleanOtp = otp.trim();
    if (cleanOtp.length !== 6) {
      setError('Enter the 6-digit OTP code.');
      return;
    }
    if (!isPasswordValid(newPassword)) {
      setError('New password must satisfy all requirements below.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await api.post('/auth/reset-password', {
        email: identifier.trim().toLowerCase(),
        otp: cleanOtp,
        newPassword,
      });
      showToast({ message: 'Password reset! Please log in with your new password.' });
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-white/15 bg-white/[0.06] py-3 pl-10 pr-4 text-sm text-white placeholder-white/40 outline-none transition focus:border-[#9D8CFF] focus:bg-white/[0.09]';

  return (
    <div className="relative z-10 flex min-h-screen w-full items-center justify-center px-4 py-8">
      <div className="glass-panel w-full max-w-[460px] rounded-3xl border border-white/15 bg-[#12121A]/80 p-8 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-white/65 transition hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Login
        </Link>

        <div className="mt-5 flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#9D8CFF]/35 bg-[#9D8CFF]/15 text-[#9D8CFF]">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {step === 1 ? 'Reset Password' : 'Enter Reset Code'}
          </h1>
          <p className="mt-2 text-sm text-white/65">
            {step === 1
              ? 'We will send a 6-digit reset OTP to your email.'
              : `Enter the OTP sent to ${identifier.trim()} and choose a new password.`}
          </p>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-center text-xs text-rose-200">
            {error}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={requestResetOtp} className="mt-6 space-y-4">
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
              <input
                type="email"
                autoComplete="email"
                placeholder="Email address"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#9D8CFF] py-3 text-sm font-semibold text-[#0E0E13] shadow-lg shadow-[#9D8CFF]/25 transition hover:bg-[#B2A4FF] disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? 'Sending code...' : 'Send Reset OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetSubmit} className="mt-6 space-y-3.5">
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="6-digit OTP code"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className={inputClass}
              />
            </div>

            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
              <input
                type={showNewPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="New password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={`${inputClass} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 transition hover:text-white"
              >
                {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
              <input
                type={showNewPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputClass}
              />
            </div>

            <PasswordChecklist password={newPassword} />

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#9D8CFF] py-3 text-sm font-semibold text-[#0E0E13] shadow-lg shadow-[#9D8CFF]/25 transition hover:bg-[#B2A4FF] disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? 'Updating...' : 'Reset Password'}
            </button>

            <div className="flex items-center justify-between pt-1 text-xs text-white/60">
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setError('');
                }}
                className="hover:text-white"
              >
                Change email
              </button>
              <button
                type="button"
                disabled={cooldown > 0 || loading}
                onClick={() => requestResetOtp()}
                className="font-semibold text-[#9D8CFF] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword;

import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, ShieldCheck } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { PENDING_OTP_STORAGE_KEY } from '../components/AuthPortal';

const OTP_LENGTH = 6;

const loadInitialPending = (locationState) => {
  if (locationState?.contact) {
    return {
      contact: locationState.contact,
      contactType: locationState.contactType || (locationState.contact.includes('@') ? 'email' : 'phone'),
    };
  }
  try {
    const raw = sessionStorage.getItem(PENDING_OTP_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.contact) {
        return {
          contact: parsed.contact,
          contactType: parsed.contactType || (parsed.contact.includes('@') ? 'email' : 'phone'),
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { contact: '', contactType: 'email' };
};

const VerifyOTP = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const { showToast } = useToast();

  const [pending] = useState(() => loadInitialPending(location.state));
  const [digits, setDigits] = useState(() => Array(OTP_LENGTH).fill(''));
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(60);
  const [error, setError] = useState('');

  const inputRefs = useRef([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleDigitChange = (index, rawValue) => {
    const clean = rawValue.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    const next = [...digits];
    if (clean.length > 1) {
      const chars = clean.slice(0, OTP_LENGTH).split('');
      chars.forEach((ch, idx) => {
        if (index + idx < OTP_LENGTH) next[index + idx] = ch;
      });
      setDigits(next);
      const focusIdx = Math.min(index + chars.length, OTP_LENGTH - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    next[index] = clean;
    setDigits(next);
    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    const next = Array(OTP_LENGTH).fill('');
    pasted.split('').forEach((ch, idx) => {
      next[idx] = ch;
    });
    setDigits(next);
    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    const otp = digits.join('');
    if (!pending.contact) {
      setError('No pending verification contact found. Please sign up again.');
      return;
    }
    if (otp.length !== OTP_LENGTH) {
      setError('Enter the full 6-digit verification code.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await api.post('/auth/verify-otp', {
        identifier: pending.contact,
        otp,
      });
      sessionStorage.removeItem(PENDING_OTP_STORAGE_KEY);
      await refreshUser();
      showToast({ message: 'Account verified! Welcome to BingeX.' });
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed. Check your code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!pending.contact || cooldown > 0 || resending) return;
    setResending(true);
    setError('');
    try {
      await api.post('/auth/resend-otp', { identifier: pending.contact });
      setCooldown(60);
      showToast({ message: 'A fresh OTP has been sent.' });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not resend OTP right now.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="relative z-10 flex min-h-screen w-full items-center justify-center px-4 py-8">
      <div className="glass-panel w-full max-w-[460px] rounded-3xl border border-white/15 bg-[#12121A]/80 p-8 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
        <Link
          to="/signup"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-white/65 transition hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sign Up
        </Link>

        <div className="mt-5 flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#9D8CFF]/35 bg-[#9D8CFF]/15 text-[#9D8CFF]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Verify Your Account</h1>
          <p className="mt-2 text-sm text-white/65">
            {pending.contact ? (
              <>
                Enter the 6-digit code sent to your {pending.contactType}{' '}
                <span className="font-medium text-white">{pending.contact}</span>.
              </>
            ) : (
              'No pending signup contact found. Go back to Sign Up to request a code.'
            )}
          </p>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2.5 text-center text-xs text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleVerify} className="mt-6 space-y-6">
          <div className="flex justify-between gap-2" onPaste={handlePaste}>
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleDigitChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                aria-label={`OTP digit ${index + 1}`}
                className="h-13 w-12 rounded-xl border border-white/15 bg-white/[0.06] text-center text-xl font-bold text-white outline-none transition focus:border-[#9D8CFF] focus:bg-white/[0.1]"
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={submitting || !pending.contact}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#9D8CFF] py-3 text-sm font-semibold text-[#0E0E13] shadow-lg shadow-[#9D8CFF]/25 transition hover:bg-[#B2A4FF] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? 'Verifying...' : 'Verify & Continue'}
          </button>
        </form>

        <div className="mt-5 text-center text-xs text-white/60">
          Didn&apos;t receive the code?{' '}
          <button
            type="button"
            disabled={cooldown > 0 || resending || !pending.contact}
            onClick={handleResend}
            className="font-semibold text-[#9D8CFF] transition hover:underline disabled:cursor-not-allowed disabled:opacity-50"
          >
            {resending
              ? 'Sending...'
              : cooldown > 0
                ? `Resend in ${cooldown}s`
                : 'Resend OTP'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default VerifyOTP;

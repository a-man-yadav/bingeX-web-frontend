import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';

const ProtectedRoute = ({ children }) => {
  const { pathname } = useLocation();
  const { user, loading } = useAuth();
  const { showLoginPrompt } = useToast();
  const promptedPathRef = useRef('');

  useEffect(() => {
    if (loading) return;
    if (user) {
      promptedPathRef.current = '';
      return;
    }
    if (promptedPathRef.current !== pathname) {
      promptedPathRef.current = pathname;
      showLoginPrompt();
    }
  }, [loading, user, pathname, showLoginPrompt]);

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-10 space-y-6">
        <div className="h-56 w-full rounded-3xl bg-dark-surface-container border border-dark-outline-variant/25 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-28 rounded-2xl bg-dark-surface-container border border-dark-outline-variant/25 animate-pulse"
            />
          ))}
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-7xl items-center justify-center px-4 sm:px-6 py-12">
        <div className="glass-panel w-full max-w-md rounded-3xl p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-accent/35 bg-accent/15 text-accent">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-dark-on-surface">
            Login Required
          </h1>
          <p className="mt-2 text-sm text-dark-on-surface-variant">
            You need to log in first to access your profile, watch stats, and saved history.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to="/login"
              className="rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-[#17122b] transition hover:opacity-90"
            >
              Log In
            </Link>
            <Link
              to="/signup"
              className="glass-control rounded-full px-6 py-2.5 text-sm font-semibold text-dark-on-surface transition hover:border-accent/60"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return children;
};

export default ProtectedRoute;

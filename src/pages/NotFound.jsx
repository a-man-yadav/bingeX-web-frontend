import { Link } from 'react-router-dom';
import { Compass, Home } from 'lucide-react';

const NotFound = ({ subtitle, resetLabel, onReset }) => {


  return (
    <main className="mx-auto flex min-h-[72vh] max-w-7xl items-center justify-center px-4 sm:px-6 py-12">
      <div className="glass-panel w-full max-w-lg rounded-3xl p-8 sm:p-10 text-center space-y-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-accent/35 bg-accent/15 text-accent shadow-lg shadow-accent/10">
          <Compass className="h-8 w-8" />
        </div>

        <div className="space-y-2">
          <p className="text-xl font-mono uppercase tracking-widest text-accent">
            404 · Off The Map
          </p>
          <h1 className="text-sm sm:text-2xl font-extrabold tracking-tight text-dark-on-surface">
            Hey, Are you lost!
          </h1>
          <p className="text-sm text-dark-on-surface-variant leading-relaxed">
            {subtitle ||
              "This page doesn't exist or that page number is beyond what's available."}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
          <Link
            to="/"
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-[#17122b] shadow-md shadow-accent/20 transition hover:opacity-90 active:scale-95"
          >
            <Home className="h-4 w-4" />
            Take me to Explore
          </Link>

          {resetLabel && onReset && (
            <button
              type="button"
              onClick={onReset}
              className="glass-control inline-flex w-full sm:w-auto items-center justify-center rounded-full px-6 py-2.5 text-sm font-semibold text-dark-on-surface transition hover:border-accent/60"
            >
              {resetLabel}
            </button>
          )}
        </div>
      </div>
    </main>
  );
};

export default NotFound;

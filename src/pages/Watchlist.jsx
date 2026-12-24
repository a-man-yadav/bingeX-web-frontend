import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, ChevronLeft, ChevronRight, Film, Tv } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { useUrlPage } from '../utils/useUrlPage';
import NotFound from './NotFound';
import Card from '../components/Card';

const PAGE_LIMIT = 20;

const TABS = [
  { id: 'movie', label: 'Movies', icon: Film, emptyText: 'Your Movie watchlist is empty.' },
  { id: 'tv', label: 'Series', icon: Tv, emptyText: 'Your Series watchlist is empty.' },
];

const Watchlist = () => {
  const { user, addWatchlistItem } = useAuth();
  const { showToast } = useToast();
  const { page, rawPage, isInvalidPage, setUrlPage, searchParams } = useUrlPage();

  const tabParam = searchParams.get('tab');
  const activeTab = tabParam === 'tv' ? 'tv' : 'movie';
  const [items, setItems] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [counts, setCounts] = useState({ movie: 0, tv: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const userId = user?.id || user?._id || '';

  useEffect(() => {
    if (!userId || isInvalidPage) return undefined;
    let active = true;

    (async () => {
      try {
        const otherTab = activeTab === 'movie' ? 'tv' : 'movie';
        const [activeRes, otherRes] = await Promise.all([
          api.get('/watchlist', {
            params: { mediaType: activeTab, page, limit: PAGE_LIMIT },
          }),
          api.get('/watchlist', {
            params: { mediaType: otherTab, page: 1, limit: 1 },
          }),
        ]);

        if (!active) return;

        setItems(activeRes.data.results || []);
        setTotalPages(activeRes.data.totalPages || 1);
        setCounts({
          [activeTab]: activeRes.data.totalResults || 0,
          [otherTab]: otherRes.data.totalResults || 0,
        });
        setError('');
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load your watchlist.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [userId, activeTab, page, isInvalidPage, reloadTick]);

  const handleTabSwitch = (nextTab) => {
    if (nextTab === activeTab) return;
    setLoading(true);
    setUrlPage(1, (next) => {
      if (nextTab === 'tv') next.set('tab', 'tv');
      else next.delete('tab');
    });
  };

  const handlePageChange = (nextPage) => {
    setLoading(true);
    setUrlPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleWatchlistChange = ({ mediaType, id, saved, item }) => {
    if (saved) return;
    showToast({
      message: `Removed "${item.name}" from your watchlist.`,
      actionLabel: 'Undo',
      icon: 'undo',
      durationMs: 5000,
      onAction: async () => {
        await addWatchlistItem(mediaType, id);
        setLoading(true);
        setReloadTick((prev) => prev + 1);
        showToast({ message: `Restored "${item.name}" to your watchlist.` });
      },
    });
    if (items.length === 1 && page > 1) {
      setLoading(true);
      setUrlPage(page - 1);
      return;
    }
    setItems((prev) => prev.filter((entry) => !(entry.tmdbId === id && entry.mediaType === mediaType)));
    setCounts((prev) => ({
      ...prev,
      [mediaType]: Math.max(0, (prev[mediaType] || 0) - 1),
    }));
  };

  const isOutOfRange = isInvalidPage || (!loading && !error && page > totalPages);
  if (isOutOfRange) {
    return (
      <NotFound
        subtitle={`Page "${rawPage}" is out of range for your watchlist (max page: ${totalPages}).`}
        resetLabel="Go to Page 1"
        onReset={() => {
          setLoading(true);
          setUrlPage(1);
        }}
      />
    );
  }

  const currentTabConfig = TABS.find((t) => t.id === activeTab) || TABS[0];

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      {/* Header + Segmented Movies/Series Switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          {/* <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
            <Bookmark className="h-3.5 w-3.5" />
            Private Collection
          </div> */}
          <h1 className="text-2xl sm:text-5xl font-bold tracking-tight text-dark-on-surface">
            Your Watchlist
          </h1>
          <p className="text-sm sm:text-base text-dark-on-surface-variant">
            Saved movies and series kept separately for your next binge.
          </p>
        </div>

        <div className="glass-panel inline-flex w-full sm:w-auto rounded-2xl p-1 gap-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === activeTab;
            const count = counts[tab.id] ?? 0;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabSwitch(tab.id)}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-accent text-[#17122b] shadow-md shadow-accent/20'
                    : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-mono ${
                    isActive
                      ? 'bg-[#17122b]/15 text-[#17122b]'
                      : 'bg-dark-surface-container-high text-dark-on-surface-variant'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Body */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div
              key={idx}
              className="aspect-[2/3] rounded-2xl bg-dark-surface-container border border-dark-outline-variant/25 animate-pulse"
            />
          ))}
        </div>
      ) : error ? (
        <div className="glass-panel flex items-center justify-between gap-4 rounded-2xl p-6 text-sm text-dark-on-surface-variant">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setReloadTick((t) => t + 1);
            }}
            className="rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-[#17122b]"
          >
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/30 bg-accent/15 text-accent">
            <Bookmark className="h-5 w-5" />
          </div>
          <p className="text-sm text-dark-on-surface-variant">{currentTabConfig.emptyText}</p>
          <Link
            to="/"
            className="inline-block rounded-full bg-accent px-6 py-2.5 text-xs sm:text-sm font-semibold text-[#17122b] transition hover:opacity-90"
          >
            Explore {currentTabConfig.label}
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
            {items.map((item) => (
              <Card
                key={`${item.mediaType}:${item.tmdbId}`}
                item={item}
                onWatchlistChange={handleWatchlistChange}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => handlePageChange(page - 1)}
                className="glass-control inline-flex items-center gap-1 rounded-full px-4 py-2 text-xs font-medium text-dark-on-surface disabled:opacity-45"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <span className="text-xs font-mono text-dark-on-surface-variant">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => handlePageChange(page + 1)}
                className="glass-control inline-flex items-center gap-1 rounded-full px-4 py-2 text-xs font-medium text-dark-on-surface disabled:opacity-45"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
};

export default Watchlist;

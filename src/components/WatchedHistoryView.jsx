import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { useUrlPage } from '../utils/useUrlPage';
import NotFound from '../pages/NotFound';
import Card from './Card';

const PAGE_LIMIT = 20;

const WatchedHistoryView = ({ mediaType, title, emptyMessage }) => {
  const { removeSeriesProgress } = useAuth();
  const { showToast } = useToast();
  const { page, rawPage, isInvalidPage, setUrlPage } = useUrlPage();

  const [items, setItems] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [removingKey, setRemovingKey] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (isInvalidPage) return undefined;
    let active = true;

    (async () => {
      try {
        const { data } = await api.get('/watched', {
          params: { mediaType, page, limit: PAGE_LIMIT },
        });
        if (!active) return;
        setItems(data.results || []);
        setTotalPages(data.totalPages || 1);
        setTotalResults(data.totalResults || 0);
        setError('');
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load watched history.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [mediaType, page, isInvalidPage, reloadTick]);

  const handlePageChange = (nextPage) => {
    setLoading(true);
    setUrlPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRemoveItem = async (item) => {
    const key = `${item.mediaType}:${item.tmdbId}`;
    setRemovingKey(key);
    try {
      await api.delete(`/watched/${item.mediaType}/${item.tmdbId}`);
      if (item.mediaType === 'tv') {
        removeSeriesProgress(item.tmdbId);
      }
      showToast({ message: `Removed "${item.name}" from watched history.` });
      if (items.length === 1 && page > 1) {
        setLoading(true);
        setUrlPage(page - 1);
      } else {
        setItems((prev) => prev.filter((entry) => entry.tmdbId !== item.tmdbId));
        setTotalResults((count) => Math.max(0, count - 1));
      }
    } catch (err) {
      showToast({ message: err.response?.data?.message || 'Could not remove item.' });
    } finally {
      setRemovingKey('');
    }
  };

  const isOutOfRange = isInvalidPage || (!loading && !error && page > totalPages);
  if (isOutOfRange) {
    return (
      <NotFound
        subtitle={`Page "${rawPage}" is out of range for ${title} (max page: ${totalPages}).`}
        resetLabel="Go to Page 1"
        onReset={() => {
          setLoading(true);
          setUrlPage(1);
        }}
      />
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <Link
            to="/profile"
            className="glass-control inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-dark-on-surface-variant transition hover:text-dark-on-surface"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Profile
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-dark-on-surface">
              {title}
            </h1>
            {!loading && (
              <span className="rounded-full border border-accent/35 bg-accent/15 px-3 py-0.5 text-xs font-semibold font-mono text-accent">
                {totalResults}
              </span>
            )}
          </div>
        </div>
      </div>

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
          <p className="text-sm text-dark-on-surface-variant">{emptyMessage}</p>
          <Link
            to="/"
            className="inline-block rounded-full bg-accent px-6 py-2.5 text-xs sm:text-sm font-semibold text-[#17122b] transition hover:opacity-90"
          >
            Explore Titles
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
            {items.map((item) => {
              const key = `${item.mediaType}:${item.tmdbId}`;
              const epCount = item.watchedEpisodes?.length || 0;
              const isRemoving = removingKey === key;

              return (
                <div key={key} className="group/item relative">
                  <Card item={item} />

                  <button
                    type="button"
                    disabled={isRemoving}
                    onClick={() => handleRemoveItem(item)}
                    aria-label={`Remove ${item.name} from watched history`}
                    title="Remove from watched history"
                    className="absolute bottom-14 right-2.5 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white opacity-100 sm:opacity-0 sm:group-hover/item:opacity-100 backdrop-blur-md transition hover:border-rose-400 hover:text-rose-400 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>

                  {mediaType === 'tv' && (
                    <p className="mt-1 px-0.5 text-[11px] font-medium text-accent">
                      {item.isCompleted
                        ? 'Completed'
                        : `${epCount} ${epCount === 1 ? 'episode' : 'episodes'} watched`}
                    </p>
                  )}
                </div>
              );
            })}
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

export default WatchedHistoryView;

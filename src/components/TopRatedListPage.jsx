import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { useUrlPage } from '../utils/useUrlPage';
import NotFound from '../pages/NotFound';
import Card from './Card';

const PER_PAGE = 42;

const TopRatedListPageInner = ({ mediaType, title }) => {
  const { page, rawPage, isInvalidPage, setUrlPage } = useUrlPage();
  const [allItems, setAllItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const { data } = await api.get('/tmdb/top-rated', {
          params: { mediaType, all: true },
        });
        if (active) {
          setAllItems(data.results || []);
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load Top 250 list.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [mediaType, reloadTick]);

  const totalPages = Math.max(1, Math.ceil(allItems.length / PER_PAGE));
  const isOutOfRange =
    !loading && !error && (isInvalidPage || (allItems.length > 0 && page > totalPages));

  if (isOutOfRange) {
    return (
      <NotFound
        subtitle={`Page "${rawPage}" doesn't exist here — ${title} only has ${totalPages} pages.`}
        resetLabel="Go to Page 1"
        onReset={() => {
          setUrlPage(1);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  const safePage = Math.min(page, totalPages);
  const visibleItems = allItems.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  const handlePageChange = (nextPage) => {
    if (nextPage === safePage) return;
    setUrlPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-dark-on-surface-variant hover:text-accent transition-colors"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              arrow_back
            </span>
            Back to Explore
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-dark-on-surface">
            {title}
          </h1>
        </div>

        {!loading && allItems.length > 0 && (
          <span className="text-xs sm:text-sm font-mono text-dark-on-surface-variant">
            {(safePage - 1) * PER_PAGE + 1}–{Math.min(safePage * PER_PAGE, allItems.length)} of{' '}
            {allItems.length}
          </span>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
          {Array.from({ length: 18 }).map((_, idx) => (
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
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
          {visibleItems.map((item, idx) => (
            <Card key={`${item.mediaType}:${item.id}:${item.rank ?? idx}`} item={item} />
          ))}
        </div>
      )}

      {/* Circular Page Numbers (1–6) */}
      {!loading && totalPages > 1 && (
        <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-2.5 pt-4">
          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => {
            const isActive = pageNum === safePage;
            return (
              <button
                key={pageNum}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handlePageChange(pageNum)}
                className={`inline-flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold font-mono transition active:scale-90 ${
                  isActive
                    ? 'bg-accent text-[#17122b] shadow-md shadow-accent/25'
                    : 'glass-control text-dark-on-surface hover:border-accent/60'
                }`}
              >
                {pageNum}
              </button>
            );
          })}
        </nav>
      )}
    </main>
  );
};

const TopRatedListPage = ({ mediaType = 'movie', title = 'Top 250' }) => (
  <TopRatedListPageInner key={mediaType} mediaType={mediaType} title={title} />
);

export default TopRatedListPage;

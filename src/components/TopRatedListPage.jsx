import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import Card from './Card';

const TopRatedListPage = ({ mediaType = 'movie', title = 'Top 250' }) => {
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [totalPages, setTotalPages] = useState(13);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const { data } = await api.get('/tmdb/top-rated', {
          params: { mediaType, page },
        });
        if (active) {
          setItems(data.results || []);
          setTotalPages(data.totalPages || 13);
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
  }, [mediaType, page]);

  const changePage = (nextPage) => {
    setLoading(true);
    setPage(nextPage);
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

        <span className="text-xs sm:text-sm font-mono text-dark-on-surface-variant">
          Page {page} of {totalPages}
        </span>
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
        <div className="rounded-2xl bg-dark-surface-container border border-dark-outline-variant/40 p-6 text-sm text-dark-on-surface-variant">
          {error}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
          {items.map((item) => (
            <Card key={`${item.mediaType}:${item.id}`} item={item} />
          ))}
        </div>
      )}

      {/* Pagination */}
      <div className="flex items-center justify-center gap-3 pt-4">
        <button
          type="button"
          disabled={page <= 1 || loading}
          onClick={() => changePage(page - 1)}
          className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium glass-control text-dark-on-surface disabled:opacity-40 hover:border-accent/60 transition-all"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            chevron_left
          </span>
          Prev
        </button>

        <span className="px-3 py-1.5 rounded-full bg-dark-surface-container border border-dark-outline-variant/40 text-xs font-mono text-dark-on-surface">
          {page} / {totalPages}
        </span>

        <button
          type="button"
          disabled={page >= totalPages || loading}
          onClick={() => changePage(page + 1)}
          className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium glass-control text-dark-on-surface disabled:opacity-40 hover:border-accent/60 transition-all"
        >
          Next
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            chevron_right
          </span>
        </button>
      </div>
    </main>
  );
};

export default TopRatedListPage;

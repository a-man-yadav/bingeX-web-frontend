import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../utils/api';

const SORT_OPTIONS = [
  { value: 'popularity.desc', label: 'Most Popular' },
  { value: 'vote_average.desc', label: 'Highest Rated' },
  { value: 'primary_release_date.desc', label: 'Newest First' },
];

const RATING_OPTIONS = ['', '6', '7', '8', '9'];

const FilterModal = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [mediaType, setMediaType] = useState(searchParams.get('mediaType') || 'all');
  const [selectedGenre, setSelectedGenre] = useState(searchParams.get('genre') || '');
  const [year, setYear] = useState(searchParams.get('year') || '');
  const [minRating, setMinRating] = useState(searchParams.get('minRating') || '');
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'popularity.desc');
  const [genres, setGenres] = useState([]);
  const [loadingGenres, setLoadingGenres] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;

    const loadGenres = async () => {
      setLoadingGenres(true);
      try {
        const { data } = await api.get('/tmdb/genres', { params: { mediaType } });
        if (active) setGenres(data.genres || []);
      } catch {
        if (active) setGenres([]);
      } finally {
        if (active) setLoadingGenres(false);
      }
    };

    loadGenres();
    return () => {
      active = false;
    };
  }, [isOpen, mediaType]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleApply = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (mediaType !== 'all') params.set('mediaType', mediaType);
    if (selectedGenre) params.set('genre', selectedGenre);
    if (year.trim()) params.set('year', year.trim());
    if (minRating) params.set('minRating', minRating);
    if (sortBy && sortBy !== 'popularity.desc') params.set('sortBy', sortBy);

    const qs = params.toString();
    navigate(qs ? `/?${qs}` : '/');
    onClose();
  };

  const handleReset = () => {
    setMediaType('all');
    setSelectedGenre('');
    setYear('');
    setMinRating('');
    setSortBy('popularity.desc');
    navigate('/');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="filter-modal-title"
    >
      <form
        onSubmit={handleApply}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl p-5 space-y-4 glass-panel"
      >
        <div className="flex items-center justify-between">
          <h2 id="filter-modal-title" className="text-lg font-semibold text-dark-on-surface">
            Discovery Filters
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="w-8 h-8 rounded-full flex items-center justify-center text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-surface-bright transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Media Type */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-dark-on-surface-variant">Type</label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'all', label: 'All' },
              { id: 'movie', label: 'Movies' },
              { id: 'tv', label: 'TV Series' },
            ].map((type) => (
              <button
                key={type.id}
                type="button"
                onClick={() => {
                  setMediaType(type.id);
                  setSelectedGenre('');
                }}
                className={`py-2 rounded-xl text-sm font-medium transition-colors border ${
                  mediaType === type.id
                    ? 'bg-dark-primary-container text-dark-on-primary-container border-accent/60'
                    : 'bg-dark-surface-container-high text-dark-on-surface-variant border-dark-outline-variant/30 hover:text-dark-on-surface'
                }`}
              >
                {type.label}
              </button>
            ))}
          </div>
        </div>

        {/* Genres */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-dark-on-surface-variant">Genre</label>
          {loadingGenres ? (
            <p className="text-xs text-dark-on-surface-variant">Loading genres...</p>
          ) : genres.length === 0 ? (
            <p className="text-xs text-dark-on-surface-variant">
              Genres unavailable right now.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
              {genres.map((g) => {
                const active = String(g.id) === String(selectedGenre);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGenre(active ? '' : String(g.id))}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors border ${
                      active
                        ? 'bg-accent text-dark-on-primary border-accent'
                        : 'bg-dark-surface-container-high text-dark-on-surface-variant border-dark-outline-variant/30 hover:text-dark-on-surface'
                    }`}
                  >
                    {g.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Year + Min Rating */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="filter-year" className="text-xs font-medium text-dark-on-surface-variant">
              Release Year
            </label>
            <input
              id="filter-year"
              type="number"
              min="1900"
              max="2030"
              placeholder="e.g. 2024"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full rounded-xl bg-dark-surface-container-high border border-dark-outline-variant/40 px-3 py-2 text-sm text-dark-on-surface placeholder:text-dark-on-surface-variant/60 focus:outline-none focus:border-accent"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="filter-rating"
              className="text-xs font-medium text-dark-on-surface-variant"
            >
              Min Rating
            </label>
            <select
              id="filter-rating"
              value={minRating}
              onChange={(e) => setMinRating(e.target.value)}
              className="w-full rounded-xl bg-dark-surface-container-high border border-dark-outline-variant/40 px-3 py-2 text-sm text-dark-on-surface focus:outline-none focus:border-accent"
            >
              {RATING_OPTIONS.map((r) => (
                <option key={r || 'any'} value={r}>
                  {r ? `${r}+ Stars` : 'Any Rating'}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Sort By */}
        <div className="space-y-1.5">
          <label htmlFor="filter-sort" className="text-xs font-medium text-dark-on-surface-variant">
            Sort By
          </label>
          <select
            id="filter-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="w-full rounded-xl bg-dark-surface-container-high border border-dark-outline-variant/40 px-3 py-2 text-sm text-dark-on-surface focus:outline-none focus:border-accent"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2 rounded-full text-sm font-medium text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-surface-bright transition-colors"
          >
            Reset
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-full text-sm font-semibold bg-dark-primary text-dark-on-primary hover:opacity-90 transition-opacity"
          >
            Apply Filters
          </button>
        </div>
      </form>
    </div>
  );
};

export default FilterModal;

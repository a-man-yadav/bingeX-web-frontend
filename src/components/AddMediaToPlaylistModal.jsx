import { useEffect, useState } from 'react';
import { Check, Loader2, Plus, Search, X } from 'lucide-react';
import api from '../utils/api';
import { useToast } from '../context/useToast';

const AddMediaToPlaylistModal = ({ playlist, onClose, onPlaylistUpdated }) => {
  const { showToast } = useToast();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [busyKey, setBusyKey] = useState('');
  const [error, setError] = useState('');

  const itemKeys = new Set(
    (playlist?.items || []).map((item) => `${item.mediaType}:${item.tmdbId}`)
  );

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSearch = async (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    setSearching(true);
    setError('');
    try {
      const { data } = await api.get('/tmdb/search', {
        params: { query: trimmed, page: 1 },
      });
      setResults(data.results || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to search titles.');
    } finally {
      setSearching(false);
    }
  };

  const handleToggleItem = async (item) => {
    const mediaType = item.mediaType || 'movie';
    const tmdbId = item.tmdbId || item.id;
    const key = `${mediaType}:${tmdbId}`;
    if (busyKey) return;

    const exists = itemKeys.has(key);
    setBusyKey(key);
    setError('');
    try {
      const { data } = exists
        ? await api.delete(`/playlists/${playlist.id}/items/${mediaType}/${tmdbId}`)
        : await api.post(`/playlists/${playlist.id}/items/${mediaType}/${tmdbId}`);
      onPlaylistUpdated(data.playlist);
      showToast({
        message: exists
          ? `Removed "${item.name}" from playlist.`
          : `Added "${item.name}" to playlist.`,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update playlist.');
    } finally {
      setBusyKey('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-media-modal-title"
        className="glass-panel max-h-[85vh] w-full max-w-lg overflow-hidden rounded-3xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-dark-outline-variant/25 px-6 py-4">
          <div className="min-w-0">
            <h2 id="add-media-modal-title" className="text-lg font-bold text-dark-on-surface">
              Add Movies &amp; Series
            </h2>
            <p className="truncate text-xs text-dark-on-surface-variant">{playlist?.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search modal"
            className="glass-control inline-flex h-8 w-8 items-center justify-center rounded-full text-dark-on-surface-variant hover:text-dark-on-surface"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-dark-on-surface-variant" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search movies or series..."
                className="w-full rounded-xl border border-dark-outline-variant/50 bg-dark-surface-container-high py-2.5 pl-10 pr-3.5 text-sm text-dark-on-surface outline-none focus:border-accent"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="rounded-xl bg-accent px-4 py-2 text-xs sm:text-sm font-semibold text-[#17122b] transition hover:opacity-90 disabled:opacity-60"
            >
              {searching ? 'Searching...' : 'Search'}
            </button>
          </form>

          {error && (
            <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {results.length === 0 && !searching ? (
              <p className="py-6 text-center text-xs text-dark-on-surface-variant">
                Search for a movie or series above to add it directly.
              </p>
            ) : (
              results.map((item) => {
                const mediaType = item.mediaType || 'movie';
                const tmdbId = item.tmdbId || item.id;
                const key = `${mediaType}:${tmdbId}`;
                const isAdded = itemKeys.has(key);
                const isBusy = busyKey === key;

                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-dark-outline-variant/35 bg-dark-surface-container p-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-14 w-10 shrink-0 overflow-hidden rounded-lg bg-dark-surface-container-high">
                        {item.poster && (
                          <img
                            src={item.poster}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-dark-on-surface">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-dark-on-surface-variant">
                          {mediaType === 'tv' ? 'Series' : 'Movie'}
                          {item.year ? ` · ${item.year}` : ''}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={Boolean(busyKey)}
                      onClick={() => handleToggleItem(item)}
                      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition ${
                        isAdded
                          ? 'border-accent bg-accent text-[#17122b]'
                          : 'border-dark-outline-variant/60 text-dark-on-surface hover:border-accent hover:text-accent'
                      }`}
                    >
                      {isBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : isAdded ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Plus className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddMediaToPlaylistModal;

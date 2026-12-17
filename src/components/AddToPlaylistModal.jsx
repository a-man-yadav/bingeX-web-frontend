import { useEffect, useState } from 'react';
import { Check, Globe, ListPlus, Loader2, Lock, Plus, X } from 'lucide-react';
import api from '../utils/api';
import { useToast } from '../context/useToast';

const AddToPlaylistModal = ({ mediaType, tmdbId, title, onClose }) => {
  const { showToast } = useToast();

  const [playlists, setPlaylists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newVisibility, setNewVisibility] = useState('private');
  const [creating, setCreating] = useState(false);

  const itemKey = `${mediaType}:${tmdbId}`;

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const { data } = await api.get('/playlists/mine');
        if (active) {
          setPlaylists(data.results || []);
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load your playlists.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const handleToggleItem = async (playlist) => {
    if (busyId) return;
    const isIncluded = (playlist.itemKeys || []).includes(itemKey);
    setBusyId(playlist.id);
    setError('');

    try {
      if (isIncluded) {
        await api.delete(`/playlists/${playlist.id}/items/${mediaType}/${tmdbId}`);
        setPlaylists((prev) =>
          prev.map((p) =>
            p.id === playlist.id
              ? {
                  ...p,
                  itemsCount: Math.max(0, (p.itemsCount || 1) - 1),
                  itemKeys: (p.itemKeys || []).filter((k) => k !== itemKey),
                }
              : p
          )
        );
        showToast({ message: `Removed "${title}" from ${playlist.title}.` });
      } else {
        await api.post(`/playlists/${playlist.id}/items/${mediaType}/${tmdbId}`);
        setPlaylists((prev) =>
          prev.map((p) =>
            p.id === playlist.id
              ? {
                  ...p,
                  itemsCount: (p.itemsCount || 0) + 1,
                  itemKeys: [...(p.itemKeys || []), itemKey],
                }
              : p
          )
        );
        showToast({ message: `Added "${title}" to ${playlist.title}.` });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update playlist.');
    } finally {
      setBusyId('');
    }
  };

  const handleCreateAndAdd = async (e) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) {
      setError('Enter a playlist title.');
      return;
    }

    setCreating(true);
    setError('');
    try {
      const createRes = await api.post('/playlists', {
        title: trimmed,
        visibility: newVisibility,
      });
      const created = createRes.data.playlist;
      await api.post(`/playlists/${created.id}/items/${mediaType}/${tmdbId}`);

      const enriched = {
        ...created,
        itemsCount: 1,
        itemKeys: [itemKey],
      };
      setPlaylists((prev) => [enriched, ...prev]);
      setNewTitle('');
      setShowCreate(false);
      showToast({ message: `Created "${created.title}" and added "${title}".` });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create playlist.');
    } finally {
      setCreating(false);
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
        aria-labelledby="add-playlist-title"
        className="glass-panel max-h-[85vh] w-full max-w-md overflow-y-auto rounded-3xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <ListPlus className="h-5 w-5 text-accent shrink-0" />
            <div className="min-w-0">
              <h2 id="add-playlist-title" className="text-lg font-bold text-dark-on-surface">
                Save to Playlist
              </h2>
              <p className="truncate text-xs text-dark-on-surface-variant">{title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close playlist modal"
            className="glass-control inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-dark-on-surface-variant hover:text-dark-on-surface"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2 text-xs text-rose-300">
            {error}
          </div>
        )}

        {/* Existing playlists */}
        <div className="mt-5 space-y-2 max-h-64 overflow-y-auto pr-1">
          {loading ? (
            Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="h-14 rounded-2xl bg-dark-surface-container-high animate-pulse"
              />
            ))
          ) : playlists.length === 0 ? (
            <p className="py-4 text-center text-xs text-dark-on-surface-variant">
              You don&apos;t have any playlists yet. Create one below!
            </p>
          ) : (
            playlists.map((playlist) => {
              const isIncluded = (playlist.itemKeys || []).includes(itemKey);
              const isBusy = busyId === playlist.id;
              const isPublic = playlist.visibility === 'public';

              return (
                <button
                  key={playlist.id}
                  type="button"
                  disabled={Boolean(busyId)}
                  onClick={() => handleToggleItem(playlist)}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                    isIncluded
                      ? 'border-accent/60 bg-accent/15'
                      : 'border-dark-outline-variant/40 bg-dark-surface-container hover:border-accent/40'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-dark-on-surface">
                      {playlist.title}
                    </p>
                    <div className="mt-0.5 flex items-center gap-2 text-[11px] text-dark-on-surface-variant">
                      <span className="inline-flex items-center gap-1">
                        {isPublic ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                        {isPublic ? 'Public' : 'Private'}
                      </span>
                      <span>·</span>
                      <span>
                        {playlist.itemsCount || 0}{' '}
                        {playlist.itemsCount === 1 ? 'title' : 'titles'}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition ${
                      isIncluded
                        ? 'border-accent bg-accent text-[#17122b]'
                        : 'border-dark-outline-variant text-dark-on-surface-variant'
                    }`}
                  >
                    {isBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : isIncluded ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Inline create new playlist */}
        <div className="mt-4 border-t border-dark-outline-variant/30 pt-4">
          {!showCreate ? (
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="glass-control flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs sm:text-sm font-semibold text-dark-on-surface hover:border-accent/60"
            >
              <Plus className="h-4 w-4 text-accent" />
              Create New Playlist
            </button>
          ) : (
            <form onSubmit={handleCreateAndAdd} className="space-y-3">
              <input
                type="text"
                maxLength={60}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Playlist name (e.g. Weekend Sci-Fi)"
                className="w-full rounded-xl border border-dark-outline-variant/50 bg-dark-surface-container-high px-3.5 py-2.5 text-sm text-dark-on-surface outline-none focus:border-accent"
              />
              <div className="flex items-center justify-between gap-2">
                <div className="flex rounded-xl border border-dark-outline-variant/40 bg-dark-surface-container p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setNewVisibility('private')}
                    className={`rounded-lg px-3 py-1.5 font-medium transition ${
                      newVisibility === 'private'
                        ? 'bg-accent text-[#17122b]'
                        : 'text-dark-on-surface-variant'
                    }`}
                  >
                    Private
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewVisibility('public')}
                    className={`rounded-lg px-3 py-1.5 font-medium transition ${
                      newVisibility === 'public'
                        ? 'bg-accent text-[#17122b]'
                        : 'text-dark-on-surface-variant'
                    }`}
                  >
                    Public
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={creating}
                    onClick={() => setShowCreate(false)}
                    className="px-3 py-1.5 text-xs font-medium text-dark-on-surface-variant hover:text-dark-on-surface"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-[#17122b] disabled:opacity-60"
                  >
                    {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Create &amp; Add
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default AddToPlaylistModal;

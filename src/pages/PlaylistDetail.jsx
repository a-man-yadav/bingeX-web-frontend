import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {ArrowLeft,Copy,Film,Globe,Layers,Loader2,Lock,Pencil,Plus,Share2,ShieldAlert,Trash2,Tv} from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import Card from '../components/Card';
import PlaylistFormModal from '../components/PlaylistFormModal';
import AddMediaToPlaylistModal from '../components/AddMediaToPlaylistModal';
import UserAvatar from '../components/UserAvatar';
import MorphSymbol from '../components/MorphSymbol';

const PlaylistDetailInner = ({ id }) => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { showToast, showLoginPrompt } = useToast();

  const [playlist, setPlaylist] = useState(null);
  const [loading, setLoading] = useState(true);
  const [accessState, setAccessState] = useState('ok'); // 'ok' | 'unauth' | 'forbidden' | 'error'
  const [errorMsg, setErrorMsg] = useState('');
  const [mediaFilter, setMediaFilter] = useState('all');

  const [editOpen, setEditOpen] = useState(false);
  const [addMediaOpen, setAddMediaOpen] = useState(false);
  const [cloneOpen, setCloneOpen] = useState(false);
  const [cloneVisibility, setCloneVisibility] = useState('private');
  const [cloning, setCloning] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [liking, setLiking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removingKey, setRemovingKey] = useState('');

  const userId = user?.id || user?._id || '';

  useEffect(() => {
    if (authLoading) return undefined;
    let active = true;

    (async () => {
      try {
        const { data } = await api.get(`/playlists/${id}`);
        if (!active) return;
        setPlaylist(data.playlist);
        setAccessState('ok');
        setErrorMsg('');
      } catch (err) {
        if (!active) return;
        const status = err.response?.status;
        if (status === 401) {
          setAccessState('unauth');
          showLoginPrompt();
        } else if (status === 403) {
          setAccessState('forbidden');
        } else {
          setAccessState('error');
        }
        setErrorMsg(err.response?.data?.message || 'Unable to load playlist.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [id, authLoading, userId, showLoginPrompt]);

  const handleLike = async () => {
    if (!userId) {
      showLoginPrompt();
      return;
    }
    if (liking) return;
    setLiking(true);
    try {
      const { data } = await api.post(`/playlists/${id}/like`);
      setPlaylist((prev) => ({
        ...prev,
        isLiked: data.liked,
        likesCount: data.likesCount,
      }));
    } catch (err) {
      showToast({ message: err.response?.data?.message || 'Could not update like.' });
    } finally {
      setLiking(false);
    }
  };

  const handleSave = async () => {
    if (!userId) {
      showLoginPrompt();
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      const { data } = await api.post(`/playlists/${id}/save`);
      setPlaylist((prev) => ({
        ...prev,
        isSaved: data.saved,
        savesCount: data.savesCount,
      }));
      showToast({ message: data.saved ? 'Playlist saved to Saved Lists.' : 'Playlist unsaved.' });
    } catch (err) {
      showToast({ message: err.response?.data?.message || 'Could not save playlist.' });
    } finally {
      setSaving(false);
    }
  };

  const handleCloneSubmit = async () => {
    if (!userId) {
      showLoginPrompt();
      return;
    }
    setCloning(true);
    try {
      const { data } = await api.post(`/playlists/${id}/clone`, {
        visibility: cloneVisibility,
      });
      setCloneOpen(false);
      showToast({ message: `Cloned "${data.playlist.title}" to your lists!` });
      navigate(`/playlists/${data.playlist.id}`);
    } catch (err) {
      showToast({ message: err.response?.data?.message || 'Could not clone playlist.' });
    } finally {
      setCloning(false);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast({ message: 'Playlist link copied to clipboard.' });
    } catch {
      showToast({ message: 'Could not copy link.' });
    }
  };

  const handleDeletePlaylist = async () => {
    setDeleting(true);
    try {
      await api.delete(`/playlists/${id}`);
      showToast({ message: 'Playlist deleted.' });
      navigate('/playlists');
    } catch (err) {
      showToast({ message: err.response?.data?.message || 'Failed to delete playlist.' });
      setDeleting(false);
    }
  };

  const handleRemoveItem = async (item) => {
    const key = `${item.mediaType}:${item.tmdbId}`;
    setRemovingKey(key);
    try {
      const { data } = await api.delete(`/playlists/${id}/items/${item.mediaType}/${item.tmdbId}`);
      setPlaylist(data.playlist);
      showToast({
        message: `Removed "${item.name}" from playlist.`,
        actionLabel: 'Undo',
        icon: 'undo',
        durationMs: 5000,
        onAction: async () => {
          const restored = await api.post(`/playlists/${id}/items/${item.mediaType}/${item.tmdbId}`);
          setPlaylist(restored.data.playlist);
          showToast({ message: `Restored "${item.name}" to playlist.` });
        },
      });
    } catch (err) {
      showToast({ message: err.response?.data?.message || 'Could not remove item.' });
    } finally {
      setRemovingKey('');
    }
  };

  if (loading || authLoading) {
    return (
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
        <div className="h-9 w-28 rounded-full bg-dark-surface-container animate-pulse" />
        <div className="h-60 w-full rounded-3xl bg-dark-surface-container animate-pulse" />
      </main>
    );
  }

  if (accessState === 'unauth') {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-7xl items-center justify-center px-4 sm:px-6 py-12">
        <div className="glass-panel w-full max-w-md rounded-3xl p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/35 bg-accent/15 text-accent">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-bold text-dark-on-surface">Private Playlist</h1>
          <p className="text-xs sm:text-sm text-dark-on-surface-variant">
            You need to log in first to verify access to this private playlist.
          </p>
          <div className="flex justify-center gap-3 pt-1">
            <Link
              to="/login"
              className="rounded-full bg-accent px-5 py-2 text-xs sm:text-sm font-semibold text-[#17122b]"
            >
              Log In
            </Link>
            <Link
              to="/playlists"
              className="glass-control rounded-full px-5 py-2 text-xs sm:text-sm font-semibold text-dark-on-surface"
            >
              Back to Playlists
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (accessState === 'forbidden') {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-7xl items-center justify-center px-4 sm:px-6 py-12">
        <div className="glass-panel w-full max-w-md rounded-3xl p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-400/35 bg-rose-500/15 text-rose-400">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-bold text-dark-on-surface">Access Denied</h1>
          <p className="text-xs sm:text-sm text-dark-on-surface-variant">
            This playlist is private and can only be viewed by its creator.
          </p>
          <Link
            to="/playlists"
            className="inline-block rounded-full bg-accent px-6 py-2.5 text-xs sm:text-sm font-semibold text-[#17122b]"
          >
            Explore Public Playlists
          </Link>
        </div>
      </main>
    );
  }

  if (accessState !== 'ok' || !playlist) {
    return (
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="glass-panel rounded-3xl p-8 text-center space-y-4">
          <p className="text-sm text-dark-on-surface-variant">{errorMsg || 'Playlist not found.'}</p>
          <Link
            to="/playlists"
            className="inline-block rounded-full bg-accent px-6 py-2.5 text-xs font-semibold text-[#17122b]"
          >
            Back to Playlists
          </Link>
        </div>
      </main>
    );
  }

  const isPublic = playlist.visibility === 'public';
  const posters = (playlist.coverPosters || []).filter(Boolean).slice(0, 4);
  const allItems = playlist.items || [];
  const filteredItems =
    mediaFilter === 'all'
      ? allItems
      : allItems.filter((item) => item.mediaType === mediaFilter);

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      <Link
        to="/playlists"
        className="glass-control inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium text-dark-on-surface-variant transition hover:text-dark-on-surface"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All Playlists
      </Link>

      {/* Playlist Hero Card */}
      <section className="glass-panel rounded-3xl p-5 sm:p-8 flex flex-col md:flex-row gap-7 items-start">
        {/* Collage Thumbnail */}
        <div className="w-full sm:w-64 aspect-square shrink-0 overflow-hidden rounded-2xl border border-dark-outline-variant/40 bg-dark-surface-container-high shadow-xl mx-auto md:mx-0">
          {posters.length === 0 ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[radial-gradient(ellipse_at_top_left,_rgba(157,140,255,0.28),_transparent_60%),linear-gradient(135deg,#1d1a2e,#14141c)] text-dark-on-surface-variant">
              <Layers className="h-10 w-10 text-accent opacity-70" />
              <span className="text-xs">No Titles Yet</span>
            </div>
          ) : posters.length === 1 ? (
            <img src={posters[0]} alt={playlist.title} className="h-full w-full object-cover" />
          ) : posters.length < 4 ? (
            <div className="grid h-full w-full grid-cols-2 gap-0.5">
              {posters.slice(0, 2).map((src, idx) => (
                <img key={idx} src={src} alt="" className="h-full w-full object-cover" />
              ))}
            </div>
          ) : (
            <div className="grid h-full w-full grid-cols-2 grid-rows-2 gap-0.5">
              {posters.map((src, idx) => (
                <img key={idx} src={src} alt="" className="h-full w-full object-cover" />
              ))}
            </div>
          )}
        </div>

        {/* Info + Actions */}
        <div className="flex-1 min-w-0 space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-0.5 ${
                isPublic
                  ? 'border-dark-outline-variant/40 bg-dark-surface-container-high text-dark-on-surface'
                  : 'border-accent/45 bg-accent/15 text-accent'
              }`}
            >
              {isPublic ? <Globe className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              {isPublic ? 'Public' : 'Private'}
            </span>

            {playlist.clonedFrom && (
              <span className="inline-flex items-center gap-1 rounded-full border border-dark-outline-variant/40 bg-dark-surface-container-high px-3 py-0.5 text-dark-on-surface-variant">
                <Copy className="h-3 w-3" />
                Cloned Playlist
              </span>
            )}

            <span className="rounded-full bg-dark-surface-container-high px-3 py-0.5 font-mono text-dark-on-surface-variant">
              {allItems.length} {allItems.length === 1 ? 'title' : 'titles'}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-dark-on-surface">
            {playlist.title}
          </h1>

          {playlist.creator?.username && (
            <div className="flex items-center gap-2 text-xs text-dark-on-surface-variant">
              <UserAvatar
                src={playlist.creator.avatar?.url}
                name={playlist.creator.username}
                className="h-6 w-6 shrink-0"
                textClassName="text-[10px]"
                iconClassName="h-3.5 w-3.5"
              />
              <span>
                Curated by <strong className="text-dark-on-surface">{playlist.creator.username}</strong>
              </span>
            </div>
          )}

          {playlist.description && (
            <p className="text-sm sm:text-base leading-relaxed text-dark-on-surface-variant">
              {playlist.description}
            </p>
          )}

          {playlist.tags?.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {playlist.tags.map((tag) => (
                <Link
                  key={tag}
                  to={`/playlists?tag=${encodeURIComponent(tag)}`}
                  className="rounded-full border border-dark-outline-variant/40 bg-dark-surface-container-high px-3 py-1 text-xs font-medium text-dark-on-surface-variant transition hover:border-accent hover:text-accent"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            {playlist.isOwner && (
              <>
                <button
                  type="button"
                  onClick={() => setAddMediaOpen(true)}
                  className="glass-cta inline-flex items-center gap-2 rounded-full border px-5 py-2 text-xs sm:text-sm font-semibold text-[#17122b] transition hover:opacity-95 active:scale-95"
                >
                  <Plus className="relative z-10 h-4 w-4" />
                  <span className="relative z-10">Add Titles</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditOpen(true)}
                  className="glass-tick inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs sm:text-sm font-semibold text-dark-on-surface active:scale-95"
                >
                  <Pencil className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">Edit</span>
                </button>
              </>
            )}

            {isPublic && (
              <button
                type="button"
                disabled={liking}
                onClick={handleLike}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs sm:text-sm font-semibold transition active:scale-95 ${
                  playlist.isLiked
                    ? 'glass-pill-rose text-rose-400'
                    : 'glass-tick text-dark-on-surface hover:border-rose-400/50'
                }`}
              >
                <MorphSymbol variant="heart" active={Boolean(playlist.isLiked)} sizeClass="h-4 w-4" />
                <span className="relative z-10">{playlist.likesCount || 0}</span>
              </button>
            )}

            {!playlist.isOwner && isPublic && (
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs sm:text-sm font-semibold transition active:scale-95 ${
                  playlist.isSaved
                    ? 'glass-pill-accent text-accent'
                    : 'glass-tick text-dark-on-surface'
                }`}
              >
                <MorphSymbol variant="bookmark" active={Boolean(playlist.isSaved)} sizeClass="h-4 w-4" />
                <span className="relative z-10">
                  {playlist.isSaved ? 'Saved' : 'Save'} ({playlist.savesCount || 0})
                </span>
              </button>
            )}

            {(isPublic || playlist.isOwner) && (
              <button
                type="button"
                onClick={() => {
                  if (!userId) {
                    showLoginPrompt();
                    return;
                  }
                  setCloneOpen(true);
                }}
                className="glass-tick inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs sm:text-sm font-semibold text-dark-on-surface active:scale-95"
              >
                <Copy className="relative z-10 h-3.5 w-3.5 text-accent" />
                <span className="relative z-10">Clone</span>
              </button>
            )}

            {isPublic && (
              <button
                type="button"
                onClick={handleShare}
                className="glass-tick inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs sm:text-sm font-semibold text-dark-on-surface active:scale-95"
              >
                <Share2 className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">Share</span>
              </button>
            )}

            {playlist.isOwner && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="glass-tick inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs sm:text-sm font-semibold text-rose-400 hover:border-rose-400/60 active:scale-95"
              >
                <Trash2 className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">Delete</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Filter & Grid */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-dark-on-surface">
            Titles in this List
          </h2>

          {allItems.length > 0 && (
            <div className="glass-panel inline-flex rounded-2xl p-1 gap-1">
              {[
                { id: 'all', label: 'All', icon: null },
                { id: 'movie', label: 'Movies', icon: Film },
                { id: 'tv', label: 'Series', icon: Tv },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = mediaFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMediaFilter(opt.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-accent text-[#17122b]'
                        : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                    }`}
                  >
                    {Icon && <Icon className="h-3.5 w-3.5" />}
                    {opt.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {filteredItems.length === 0 ? (
          <div className="glass-panel rounded-3xl p-10 text-center space-y-4">
            <p className="text-sm text-dark-on-surface-variant">
              {allItems.length === 0
                ? 'This playlist has no titles yet.'
                : 'No matching movies or series in this filter.'}
            </p>
            {playlist.isOwner && allItems.length === 0 && (
              <button
                type="button"
                onClick={() => setAddMediaOpen(true)}
                className="rounded-full bg-accent px-6 py-2.5 text-xs sm:text-sm font-semibold text-[#17122b]"
              >
                Add Movies &amp; Series
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
            {filteredItems.map((item) => {
              const key = `${item.mediaType}:${item.tmdbId}`;
              const isRemoving = removingKey === key;

              return (
                <div key={key} className="group/item relative">
                  <Card item={item} />
                  {playlist.isOwner && (
                    <button
                      type="button"
                      disabled={isRemoving}
                      onClick={() => handleRemoveItem(item)}
                      aria-label={`Remove ${item.name} from playlist`}
                      title="Remove from playlist"
                      className="absolute bottom-14 right-2.5 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white opacity-100 sm:opacity-0 sm:group-hover/item:opacity-100 backdrop-blur-md transition hover:border-rose-400 hover:text-rose-400 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {editOpen && (
        <PlaylistFormModal
          playlist={playlist}
          onClose={() => setEditOpen(false)}
          onSaved={(updated) => setPlaylist(updated)}
        />
      )}

      {addMediaOpen && (
        <AddMediaToPlaylistModal
          playlist={playlist}
          onClose={() => setAddMediaOpen(false)}
          onPlaylistUpdated={(updated) => setPlaylist(updated)}
        />
      )}

      {/* Clone Visibility Modal */}
      {cloneOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6 backdrop-blur-sm"
          onClick={() => !cloning && setCloneOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="glass-panel w-full max-w-sm rounded-3xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-dark-on-surface">Clone Playlist</h3>
            <p className="text-xs text-dark-on-surface-variant">
              Create your own editable copy of <strong>{playlist.title}</strong>. Who should be able to see your copy?
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setCloneVisibility('private')}
                className={`rounded-xl border p-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 ${
                  cloneVisibility === 'private'
                    ? 'border-accent bg-accent/15 text-accent'
                    : 'border-dark-outline-variant/40 text-dark-on-surface-variant'
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                Private
              </button>
              <button
                type="button"
                onClick={() => setCloneVisibility('public')}
                className={`rounded-xl border p-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 ${
                  cloneVisibility === 'public'
                    ? 'border-accent bg-accent/15 text-accent'
                    : 'border-dark-outline-variant/40 text-dark-on-surface-variant'
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                Public
              </button>
            </div>
            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={cloning}
                onClick={() => setCloneOpen(false)}
                className="glass-control rounded-full px-4 py-1.5 text-xs font-medium text-dark-on-surface"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={cloning}
                onClick={handleCloneSubmit}
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-5 py-1.5 text-xs font-semibold text-[#17122b]"
              >
                {cloning && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {cloning ? 'Cloning...' : 'Clone Now'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6 backdrop-blur-sm"
          onClick={() => !deleting && setConfirmDelete(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="glass-panel w-full max-w-sm rounded-3xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-dark-on-surface">Delete Playlist?</h3>
            <p className="text-xs sm:text-sm text-dark-on-surface-variant">
              This will permanently remove <strong>{playlist.title}</strong>. This cannot be undone.
            </p>
            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDelete(false)}
                className="glass-control rounded-full px-4 py-2 text-xs font-medium text-dark-on-surface"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeletePlaylist}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-500 px-5 py-2 text-xs font-semibold text-white"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

const PlaylistDetail = () => {
  const { id } = useParams();
  return <PlaylistDetailInner key={id} id={id} />;
};

export default PlaylistDetail;

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Compass,
  FolderHeart,
  Globe,
  Lock,
  Plus,
  Search,
  X,
} from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { useUrlPage } from '../utils/useUrlPage';
import NotFound from './NotFound';
import PlaylistCard from '../components/PlaylistCard';
import PlaylistFormModal from '../components/PlaylistFormModal';

const TABS = [
  { id: 'mine', label: 'My', icon: FolderHeart, protected: true },
  { id: 'saved', label: 'Saved', icon: Bookmark, protected: true },
  { id: 'discover', label: 'Discover', icon: Compass, protected: false },
];

const SORT_OPTIONS = [
  { value: 'popular', label: 'Most Popular' },
  { value: 'likes', label: 'Most Liked' },
  { value: 'saves', label: 'Most Saved' },
  { value: 'newest', label: 'Newest' },
];

const YourLists = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { showLoginPrompt } = useToast();
  const { page, rawPage, isInvalidPage, setUrlPage, searchParams } = useUrlPage();

  const urlTag = (searchParams.get('tag') || '').trim().toLowerCase();
  const [userTabChoice, setUserTabChoice] = useState(null);
  const activeTab =
    userTabChoice || (urlTag || rawPage !== null ? 'discover' : user ? 'mine' : 'discover');

  const [myVisibility, setMyVisibility] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [activeTag, setActiveTag] = useState(urlTag);
  const [sortBy, setSortBy] = useState('popular');

  const [playlists, setPlaylists] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);

  const userId = user?.id || user?._id || '';
  const isProtectedTab = activeTab === 'mine' || activeTab === 'saved';
  const isBlockedGuest = isProtectedTab && !authLoading && !userId;

  useEffect(() => {
    if (authLoading) return undefined;
    if (isProtectedTab && !userId) return undefined;
    if (activeTab === 'discover' && isInvalidPage) return undefined;

    let active = true;

    (async () => {
      try {
        let data;
        if (activeTab === 'mine') {
          const params = myVisibility === 'all' ? {} : { visibility: myVisibility };
          ({ data } = await api.get('/playlists/mine', { params }));
          if (active) {
            setPlaylists(data.results || []);
            setTotalPages(1);
          }
        } else if (activeTab === 'saved') {
          ({ data } = await api.get('/playlists/saved'));
          if (active) {
            setPlaylists(data.results || []);
            setTotalPages(1);
          }
        } else {
          ({ data } = await api.get('/playlists/search', {
            params: {
              query: appliedQuery || undefined,
              tag: activeTag || undefined,
              sortBy,
              page,
              limit: 12,
            },
          }));
          if (active) {
            setPlaylists(data.results || []);
            setTotalPages(data.totalPages || 1);
          }
        }
        if (active) setError('');
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load playlists.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [
    authLoading,
    userId,
    isProtectedTab,
    activeTab,
    myVisibility,
    appliedQuery,
    activeTag,
    sortBy,
    page,
    isInvalidPage,
    reloadTick,
  ]);

  const handleTabChange = (nextTab) => {
    if ((nextTab === 'mine' || nextTab === 'saved') && !authLoading && !userId) {
      showLoginPrompt();
    }
    if (nextTab === activeTab) return;
    setError('');
    setLoading(!(nextTab !== 'discover' && !userId));
    setUserTabChoice(nextTab);
    setUrlPage(1);
  };

  const handleCreateClick = () => {
    if (!userId) {
      showLoginPrompt();
      return;
    }
    setCreateOpen(true);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setLoading(true);
    setUrlPage(1);
    setAppliedQuery(searchInput.trim());
  };

  const handleTagClick = (tag) => {
    const clean = tag.trim().toLowerCase();
    setActiveTag(clean);
    setUserTabChoice('discover');
    setUrlPage(1, (next) => {
      if (clean) next.set('tag', clean);
      else next.delete('tag');
    });
    setLoading(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clearTag = () => {
    setActiveTag('');
    setUrlPage(1, (next) => next.delete('tag'));
    setLoading(true);
  };

  const isOutOfRange =
    activeTab === 'discover' &&
    (isInvalidPage || (!loading && !error && page > totalPages));
  if (isOutOfRange) {
    return (
      <NotFound
        subtitle={`Page "${rawPage}" is out of range for public playlists (max page: ${totalPages}).`}
        resetLabel="Go to Page 1"
        onReset={() => {
          setLoading(true);
          setUrlPage(1);
        }}
      />
    );
  }

  const visiblePlaylists = isBlockedGuest ? [] : playlists;

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      {/* Header + Create CTA */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          {/* <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
            <ListVideo className="h-3.5 w-3.5" />
            Curated Collections
          </div> */}
          <h1 className="text-2xl sm:text-5xl font-bold tracking-tight text-dark-on-surface">
            Playlists
          </h1>
          <p className="text-sm sm:text-base text-dark-on-surface-variant">
            Build private collections, share public lists, and save or clone lists from the community.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateClick}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-accent px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#17122b] shadow-lg shadow-accent/25 transition hover:opacity-90 active:scale-95 shrink-0"
        >
          <Plus className="h-4 w-4" />
          Create Playlist
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="glass-panel inline-flex w-full sm:w-auto rounded-2xl p-1 gap-1 overflow-x-auto">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                  isActive
                    ? 'bg-accent text-[#17122b] shadow-md shadow-accent/20'
                    : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Sub-filters */}
        {activeTab === 'mine' && !isBlockedGuest && (
          <div className="glass-panel inline-flex self-start rounded-2xl p-1 gap-1">
            {[
              { value: 'all', label: 'All', icon: null },
              { value: 'public', label: 'Public', icon: Globe },
              { value: 'private', label: 'Private', icon: Lock },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = myVisibility === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    if (myVisibility === opt.value) return;
                    setLoading(true);
                    setMyVisibility(opt.value);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-dark-surface-container-high text-accent border border-accent/40'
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

        {activeTab === 'discover' && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 lg:max-w-xl">
            <form onSubmit={handleSearchSubmit} className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-dark-on-surface-variant" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search public playlists or tags..."
                className="w-full rounded-full border border-dark-outline-variant/40 bg-dark-surface-container py-2 pl-10 pr-20 text-xs sm:text-sm text-dark-on-surface outline-none transition focus:border-accent"
              />
              {appliedQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setAppliedQuery('');
                    setUrlPage(1);
                    setLoading(true);
                  }}
                  aria-label="Clear search"
                  className="absolute right-16 top-1/2 -translate-y-1/2 text-dark-on-surface-variant hover:text-dark-on-surface"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-accent px-3 py-1 text-[11px] font-semibold text-[#17122b]"
              >
                Go
              </button>
            </form>

            <select
              aria-label="Sort public playlists"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setUrlPage(1);
                setLoading(true);
              }}
              className="rounded-full border border-dark-outline-variant/40 bg-dark-surface-container px-4 py-2 text-xs sm:text-sm font-medium text-dark-on-surface outline-none focus:border-accent"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Active Tag Chip */}
      {activeTab === 'discover' && activeTag && (
        <div className="flex items-center gap-2 text-xs">
          <span className="text-dark-on-surface-variant">Filtering by tag:</span>
          <button
            type="button"
            onClick={clearTag}
            className="inline-flex items-center gap-1.5 rounded-full border border-accent/50 bg-accent/15 px-3 py-1 font-semibold text-accent hover:bg-accent/25"
          >
            #{activeTag}
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Body */}
      {isBlockedGuest ? (
        <div className="glass-panel mx-auto max-w-md rounded-3xl p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/35 bg-accent/15 text-accent">
            <Lock className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-bold text-dark-on-surface">Login Required</h2>
          <p className="text-xs sm:text-sm text-dark-on-surface-variant">
            You need to log in first to view your private, saved, or cloned playlists.
          </p>
          <div className="flex justify-center gap-3 pt-1">
            <Link
              to="/login"
              className="rounded-full bg-accent px-5 py-2 text-xs sm:text-sm font-semibold text-[#17122b]"
            >
              Log In
            </Link>
            <Link
              to="/signup"
              className="glass-control rounded-full px-5 py-2 text-xs sm:text-sm font-semibold text-dark-on-surface"
            >
              Sign Up
            </Link>
          </div>
        </div>
      ) : loading || authLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-72 rounded-3xl bg-dark-surface-container border border-dark-outline-variant/25 animate-pulse"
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
      ) : visiblePlaylists.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center space-y-4">
          <p className="text-sm text-dark-on-surface-variant">
            {activeTab === 'mine'
              ? 'You have not created any playlists yet.'
              : activeTab === 'saved'
                ? 'You have not saved any public playlists yet.'
                : 'No matching public playlists found.'}
          </p>
          {activeTab === 'mine' ? (
            <button
              type="button"
              onClick={handleCreateClick}
              className="rounded-full bg-accent px-6 py-2.5 text-xs sm:text-sm font-semibold text-[#17122b]"
            >
              Create Your First Playlist
            </button>
          ) : activeTab === 'saved' ? (
            <button
              type="button"
              onClick={() => handleTabChange('discover')}
              className="rounded-full bg-accent px-6 py-2.5 text-xs sm:text-sm font-semibold text-[#17122b]"
            >
              Browse Public Playlists
            </button>
          ) : null}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {visiblePlaylists.map((playlist) => (
              <PlaylistCard
                key={playlist.id}
                playlist={playlist}
                onTagClick={handleTagClick}
              />
            ))}
          </div>

          {activeTab === 'discover' && totalPages > 1 && (
            <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-2.5 pt-4">
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => {
                const isActive = pageNum === page;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => {
                      setLoading(true);
                      setUrlPage(pageNum);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold font-mono transition ${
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
        </>
      )}

      {createOpen && (
        <PlaylistFormModal
          onClose={() => setCreateOpen(false)}
          onSaved={(created) => {
            navigate(`/playlists/${created.id}`);
          }}
        />
      )}
    </main>
  );
};

export default YourLists;

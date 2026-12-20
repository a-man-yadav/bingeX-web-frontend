import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/useAuth';
import ThemeToggle from './ThemeToggle';
import UserAvatar from './UserAvatar';

const DEBOUNCE_MS = 300;
const MIN_SUGGEST_CHARS = 2;

const Header = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, logout } = useAuth();

  const urlQuery = searchParams.get('q') || '';
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  const [query, setQuery] = useState(urlQuery);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const [isSuggestOpen, setIsSuggestOpen] = useState(false);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestions, setSuggestions] = useState({ query: '', media: [], people: [] });
  const [highlightIndex, setHighlightIndex] = useState(-1);

  const menuRef = useRef(null);
  const searchBoxRef = useRef(null);

  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  useEffect(() => {
    if (!isMenuOpen && !isSuggestOpen) return undefined;

    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsMenuOpen(false);
      }
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setIsSuggestOpen(false);
        setHighlightIndex(-1);
      }
    };

    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setIsMenuOpen(false);
        setIsSuggestOpen(false);
        setHighlightIndex(-1);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isMenuOpen, isSuggestOpen]);

  const trimmedQuery = query.trim();

  // Debounced autocomplete suggestions
  useEffect(() => {
    if (!isSuggestOpen || trimmedQuery.length < MIN_SUGGEST_CHARS) return undefined;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const { data } = await api.get('/tmdb/search', {
          params: { query: trimmedQuery, page: 1 },
          signal: controller.signal,
        });
        setSuggestions({
          query: trimmedQuery,
          media: (data.results || []).slice(0, 6),
          people: (data.people || []).slice(0, 3),
        });
      } catch (err) {
        if (err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
          setSuggestions({ query: trimmedQuery, media: [], people: [] });
        }
      } finally {
        if (!controller.signal.aborted) {
          setSuggestLoading(false);
        }
      }
    }, DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [isSuggestOpen, trimmedQuery]);

  const flatSuggestions = useMemo(() => {
    if (trimmedQuery.length < MIN_SUGGEST_CHARS || suggestions.query !== trimmedQuery) {
      return [];
    }
    return [
      ...suggestions.media.map((item) => ({
        kind: 'media',
        key: `${item.mediaType}:${item.id}`,
        to: `/${item.mediaType}/${item.id}`,
        item,
      })),
      ...suggestions.people.map((person) => ({
        kind: 'person',
        key: `person:${person.id}`,
        to: `/person/${person.id}`,
        person,
      })),
    ];
  }, [trimmedQuery, suggestions]);

  const handleQueryChange = (value) => {
    setQuery(value);
    setHighlightIndex(-1);
    const nextTrimmed = value.trim();
    if (nextTrimmed.length >= MIN_SUGGEST_CHARS) {
      setIsSuggestOpen(true);
      setSuggestLoading(suggestions.query !== nextTrimmed);
    } else {
      setIsSuggestOpen(false);
      setSuggestLoading(false);
    }
  };

  const handleSearchFocus = () => {
    if (trimmedQuery.length >= MIN_SUGGEST_CHARS) {
      setIsSuggestOpen(true);
      if (suggestions.query !== trimmedQuery) {
        setSuggestLoading(true);
      }
    }
  };

  const handleSelectSuggestion = (targetTo) => {
    setIsSuggestOpen(false);
    setHighlightIndex(-1);
    navigate(targetTo);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (highlightIndex >= 0 && flatSuggestions[highlightIndex]) {
      handleSelectSuggestion(flatSuggestions[highlightIndex].to);
      return;
    }

    setIsSuggestOpen(false);
    setHighlightIndex(-1);
    if (trimmedQuery) {
      navigate(`/?q=${encodeURIComponent(trimmedQuery)}`);
    } else {
      navigate('/');
    }
  };

  const handleSearchKeyDown = (e) => {
    if (!isSuggestOpen || flatSuggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIndex((prev) => (prev + 1) % flatSuggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIndex((prev) => (prev <= 0 ? flatSuggestions.length - 1 : prev - 1));
    }
  };

  const handleClearSearch = () => {
    setQuery('');
    setIsSuggestOpen(false);
    setSuggestLoading(false);
    setHighlightIndex(-1);
    if (searchParams.get('q')) {
      navigate('/');
    }
  };

  const handleLogout = async () => {
    setIsMenuOpen(false);
    await logout();
    navigate('/login');
  };

  const showDropdown = isSuggestOpen && trimmedQuery.length >= MIN_SUGGEST_CHARS;
  const isWaitingForQuery = suggestLoading || suggestions.query !== trimmedQuery;

  return (
    <header className="sticky top-0 z-40">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 glass-header"
      />
      <div className="relative mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-3 sm:gap-6 px-4 sm:px-6">
        {/* Brand Logo */}
        <Link
          to="/"
          onClick={() => {
            setQuery('');
            setIsSuggestOpen(false);
          }}
          className="shrink-0 text-xl sm:text-2xl font-extrabold tracking-tight select-none"
        >
          <span className="text-dark-on-surface">Binge</span>
          <span className="text-accent">X</span>
        </Link>

        {/* Search Bar + Autocomplete Dropdown */}
        <div ref={searchBoxRef} className="relative flex-1 max-w-xl lg:max-w-2xl">
          <form
            onSubmit={handleSearchSubmit}
            role="search"
            className="flex h-11 w-full items-center gap-2.5 rounded-full px-4 focus-within:border-accent/70 transition-colors glass-control"
          >
            <span
              className="material-symbols-outlined text-[19px] text-dark-on-surface-variant shrink-0"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="text"
              aria-label="Search movies, shows, actors, genres"
              aria-autocomplete="list"
              aria-expanded={showDropdown}
              placeholder="Movies, shows, actors, genres..."
              value={query}
              onFocus={handleSearchFocus}
              onChange={(e) => handleQueryChange(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              className="w-full bg-transparent text-sm text-dark-on-surface placeholder:text-dark-on-surface-variant focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search"
                className="text-dark-on-surface-variant hover:text-dark-on-surface flex items-center"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            )}
          </form>

          {showDropdown && (
            <div className="glass-panel absolute left-0 right-0 top-[calc(100%+8px)] z-50 max-h-[70vh] overflow-y-auto rounded-3xl p-2 shadow-2xl">
              {isWaitingForQuery ? (
                <div className="space-y-1.5 p-2">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-12 rounded-2xl bg-dark-surface-container-high animate-pulse"
                    />
                  ))}
                </div>
              ) : flatSuggestions.length === 0 ? (
                <div className="px-4 py-5 text-center text-xs text-dark-on-surface-variant">
                  No quick matches for &ldquo;{trimmedQuery}&rdquo;. Press Enter to search anyway.
                </div>
              ) : (
                <div className="space-y-1">
                  {flatSuggestions.map((entry, idx) => {
                    const isHighlighted = idx === highlightIndex;

                    if (entry.kind === 'media') {
                      const { item } = entry;
                      const isTv = item.mediaType === 'tv';
                      return (
                        <button
                          key={entry.key}
                          type="button"
                          onMouseEnter={() => setHighlightIndex(idx)}
                          onClick={() => handleSelectSuggestion(entry.to)}
                          className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-2 text-left transition ${
                            isHighlighted ? 'bg-accent/18' : 'hover:bg-white/[0.06]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="h-11 w-8 shrink-0 overflow-hidden rounded-lg bg-dark-surface-container-high">
                              {item.poster ? (
                                <img
                                  src={item.poster}
                                  alt={item.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-dark-on-surface-variant">
                                  <span className="material-symbols-outlined text-[16px]">
                                    movie
                                  </span>
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-dark-on-surface">
                                {item.name}
                              </p>
                              <p className="text-[11px] text-dark-on-surface-variant">
                                {isTv ? 'Series' : 'Movie'}
                                {item.year ? ` · ${item.year}` : ''}
                              </p>
                            </div>
                          </div>

                          {item.rating > 0 && (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-dark-surface-container-high px-2 py-0.5 text-[11px] font-mono text-dark-on-surface">
                              <span
                                className="material-symbols-outlined text-[12px] text-rating"
                                style={{ fontSize: '12px', fontVariationSettings: "'FILL' 1" }}
                                aria-hidden="true"
                              >
                                star
                              </span>
                              {Number(item.rating).toFixed(1)}
                            </span>
                          )}
                        </button>
                      );
                    }

                    const { person } = entry;
                    return (
                      <button
                        key={entry.key}
                        type="button"
                        onMouseEnter={() => setHighlightIndex(idx)}
                        onClick={() => handleSelectSuggestion(entry.to)}
                        className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition ${
                          isHighlighted ? 'bg-accent/18' : 'hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-dark-surface-container-high flex items-center justify-center">
                          {person.profile ? (
                            <img
                              src={person.profile}
                              alt={person.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="material-symbols-outlined text-[18px] text-dark-on-surface-variant">
                              person
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-dark-on-surface">
                            {person.name}
                          </p>
                          <p className="text-[11px] text-accent">
                            {person.department || 'Person'}
                          </p>
                        </div>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      setIsSuggestOpen(false);
                      navigate(`/?q=${encodeURIComponent(trimmedQuery)}`);
                    }}
                    className="mt-1 flex w-full items-center justify-between rounded-2xl border-t border-dark-outline-variant/25 px-3.5 py-2.5 text-xs font-semibold text-accent hover:bg-white/[0.04] transition"
                  >
                    <span>See all results for &ldquo;{trimmedQuery}&rdquo;</span>
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      arrow_forward
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Theme Toggle + Profile Avatar / Menu */}
        <div className="flex items-center gap-2 shrink-0" ref={menuRef}>
          <ThemeToggle />

          <div className="relative">
            <button
              type="button"
              onClick={() => setIsMenuOpen((prev) => !prev)}
              aria-label="Account menu"
              aria-expanded={isMenuOpen}
              className="inline-flex items-center justify-center w-9 h-9 rounded-full overflow-hidden text-dark-on-surface hover:border-accent/60 active:scale-95 transition-all glass-control"
            >
              {user ? (
                <UserAvatar
                  src={user.avatar?.url}
                  name={user.username}
                  className="h-full w-full"
                  textClassName="text-xs"
                  iconClassName="h-4 w-4"
                />
              ) : (
                <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                  person
                </span>
              )}
            </button>

            {isMenuOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-2xl p-2 glass-panel">
                {user ? (
                  <>
                    <div className="px-3 py-2 border-b border-dark-outline-variant/30 mb-1">
                      <p className="text-sm font-semibold text-dark-on-surface truncate">
                        @{user.username}
                      </p>
                      {(user.email || user.phone) && (
                        <p className="text-xs text-dark-on-surface-variant truncate">
                          {user.email || user.phone}
                        </p>
                      )}
                    </div>
                    <Link
                      to="/profile"
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-sm text-dark-on-surface hover:bg-dark-surface-bright transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">person</span>
                      Profile
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-sm text-dark-error hover:bg-dark-error-container/30 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">logout</span>
                      Log out
                    </button>
                  </>
                ) : (
                  <div className="space-y-1">
                    <p className="px-3 py-1.5 text-xs text-dark-on-surface-variant">
                      Not signed in
                    </p>
                    <Link
                      to="/login"
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-sm font-medium text-dark-on-surface hover:bg-dark-surface-bright transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">login</span>
                      Log in
                    </Link>
                    <Link
                      to="/signup"
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-sm font-semibold text-accent hover:bg-dark-surface-bright transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">person_add</span>
                      Sign up
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;

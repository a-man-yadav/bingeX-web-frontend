import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import FilterModal from './FilterModal';
import ThemeToggle from './ThemeToggle';

const Header = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, logout } = useAuth();

  const urlQuery = searchParams.get('q') || '';
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  const [query, setQuery] = useState(urlQuery);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);

  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  const hasActiveFilters = Boolean(
    (searchParams.get('mediaType') && searchParams.get('mediaType') !== 'all') ||
      searchParams.get('genre') ||
      searchParams.get('year') ||
      searchParams.get('minRating') ||
      searchParams.get('sortBy')
  );

  useEffect(() => {
    if (!isMenuOpen) return undefined;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsMenuOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setIsMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isMenuOpen]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      navigate(`/?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/');
    }
  };

  const handleClearSearch = () => {
    setQuery('');
    if (searchParams.get('q')) {
      navigate('/');
    }
  };

  const handleLogout = async () => {
    setIsMenuOpen(false);
    await logout();
    navigate('/login');
  };

  return (
    <>
      <header className="sticky top-0 z-40 glass-header">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 sm:gap-6 px-4 sm:px-6 py-4">
          {/* Brand Logo */}
          <Link
            to="/"
            onClick={() => setQuery('')}
            className="shrink-0 text-xl sm:text-2xl font-extrabold tracking-tight select-none"
          >
            <span className="text-dark-on-surface">Binge</span>
            <span className="text-accent">X</span>
          </Link>

          {/* Search Bar + Filter Button */}
          <div className="flex flex-1 max-w-xl lg:max-w-2xl items-center gap-2.5">
            <form
              onSubmit={handleSearchSubmit}
              role="search"
              className="flex flex-1 items-center gap-2.5 rounded-full px-4 py-1.5 focus-within:border-accent/70 transition-colors glass-control"
            >
              <span
                className="material-symbols-outlined text-[18px] text-dark-on-surface-variant shrink-0"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                aria-label="Search movies, shows, actors"
                placeholder="Movies, shows, actors..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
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

            <button
              type="button"
              onClick={() => setIsFilterOpen(true)}
              aria-label="Open discovery filters"
              aria-haspopup="dialog"
              aria-expanded={isFilterOpen}
              className="relative inline-flex items-center justify-center w-9 h-9 shrink-0 rounded-full text-dark-on-surface hover:border-accent/60 active:scale-95 transition-all glass-control"
            >
              <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                tune
              </span>
              {hasActiveFilters && (
                <span
                  aria-hidden="true"
                  className="absolute top-2 right-2 w-2 h-2 rounded-full bg-accent"
                />
              )}
            </button>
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
                {user?.avatar?.url ? (
                  <img
                    src={user.avatar.url}
                    alt={user.username || 'Profile'}
                    className="w-full h-full object-cover"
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

      <FilterModal isOpen={isFilterOpen} onClose={() => setIsFilterOpen(false)} />
    </>
  );
};

export default Header;

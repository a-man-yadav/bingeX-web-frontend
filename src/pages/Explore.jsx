import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../utils/api';
import ExploreBanner from '../components/ExploreBanner';
import MediaRow from '../components/MediaRow';
import Card from '../components/Card';
import PlaylistCard from '../components/PlaylistCard';
import ContinueWatchingRow from '../components/ContinueWatchingRow';

const SEARCH_TABS = [
  { id: 'all', label: 'All' },
  { id: 'movie', label: 'Movies' },
  { id: 'tv', label: 'Series' },
  { id: 'playlist', label: 'Playlists' },
];

const GENRE_ROWS = [
  { title: 'Top in Action', params: { mediaType: 'movie', genre: 28, minRating: 7.5 } },
  { title: 'Superhero Picks', params: { mediaType: 'movie', keyword: 9715, minRating: 7.5 } },
  { title: 'Chilling Horror', params: { mediaType: 'movie', genre: 27, minRating: 7.5 } },
  { title: 'Mind-Bending Sci-Fi', params: { mediaType: 'movie', genre: 878, minRating: 7.5 } },
  { title: 'Feel-Good Comedy', params: { mediaType: 'all', genre: 35, minRating: 7.5 } },
  { title: 'Top Sitcoms', params: { mediaType: 'tv', keyword: 193171, minRating: 7.5 } },
  { title: 'Top in Animation', params: { mediaType: 'all', genre: 16, minRating: 7.5 } },
];

const Explore = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [spotlight, setSpotlight] = useState([]);
  const [spotlightLoading, setSpotlightLoading] = useState(true);
  const [spotlightError, setSpotlightError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [results, setResults] = useState([]);
  const [people, setPeople] = useState([]);
  const [playlistResults, setPlaylistResults] = useState([]);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [resultsError, setResultsError] = useState('');

  const searchQuery = searchParams.get('q') || '';
  const searchType = searchParams.get('type') || 'all';
  const filterMediaType = searchParams.get('mediaType') || 'all';
  const filterGenre = searchParams.get('genre') || '';
  const filterYear = searchParams.get('year') || '';
  const filterMinRating = searchParams.get('minRating') || '';
  const filterSortBy = searchParams.get('sortBy') || '';

  const hasFilters = Boolean(
    (filterMediaType && filterMediaType !== 'all') ||
      filterGenre ||
      filterYear ||
      filterMinRating ||
      filterSortBy
  );
  const isFilteringOrSearching = Boolean(searchQuery || hasFilters);

  // Fetch 5-slide Spotlight hero when in normal Explore mode
  useEffect(() => {
    if (isFilteringOrSearching) return undefined;
    let active = true;

    (async () => {
      try {
        const { data } = await api.get('/tmdb/spotlight');
        if (active) {
          setSpotlight(data.results || []);
          setSpotlightError('');
        }
      } catch (err) {
        if (active) {
          setSpotlightError(err.response?.data?.message || 'Unable to load featured titles.');
        }
      } finally {
        if (active) setSpotlightLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [isFilteringOrSearching, reloadKey]);

  // Fetch Search or Discover filter results
  useEffect(() => {
    if (!isFilteringOrSearching) return undefined;
    let active = true;

    (async () => {
      setResultsLoading(true);
      try {
        if (searchQuery) {
          const [mediaOutcome, playlistOutcome] = await Promise.allSettled([
            api.get('/tmdb/search', {
              params: { query: searchQuery, page: 1, pages: 3 },
            }),
            api.get('/playlists/search', {
              params: { query: searchQuery, page: 1, limit: 24 },
            }),
          ]);
          if (!active) return;

          if (mediaOutcome.status === 'fulfilled') {
            setResults(mediaOutcome.value.data.results || []);
            setPeople(mediaOutcome.value.data.people || []);
            setResultsError('');
          } else {
            setResults([]);
            setPeople([]);
            setResultsError(
              mediaOutcome.reason?.response?.data?.message || 'Unable to load search results.'
            );
          }

          if (playlistOutcome.status === 'fulfilled') {
            setPlaylistResults(playlistOutcome.value.data.results || []);
          } else {
            setPlaylistResults([]);
          }
        } else {
          const { data } = await api.get('/tmdb/discover', {
            params: {
              mediaType: filterMediaType,
              genre: filterGenre || undefined,
              year: filterYear || undefined,
              minRating: filterMinRating || undefined,
              sortBy: filterSortBy || undefined,
              page: 1,
            },
          });
          if (active) {
            setResults(data.results || []);
            setPeople([]);
            setPlaylistResults([]);
            setResultsError('');
          }
        }
      } catch (err) {
        if (active) {
          setResultsError(err.response?.data?.message || 'Unable to load results.');
        }
      } finally {
        if (active) setResultsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [
    isFilteringOrSearching,
    searchQuery,
    filterMediaType,
    filterGenre,
    filterYear,
    filterMinRating,
    filterSortBy,
  ]);

  const handleRetrySpotlight = () => {
    setSpotlightLoading(true);
    setSpotlightError('');
    setReloadKey((k) => k + 1);
  };

  const handleSearchTabChange = (nextType) => {
    const next = new URLSearchParams(searchParams);
    if (nextType === 'all') next.delete('type');
    else next.set('type', nextType);
    setSearchParams(next);
  };

  const movieCount = results.filter((item) => item.mediaType === 'movie').length;
  const seriesCount = results.filter((item) => item.mediaType === 'tv').length;
  const visibleMediaResults =
    searchType === 'movie'
      ? results.filter((item) => item.mediaType === 'movie')
      : searchType === 'tv'
        ? results.filter((item) => item.mediaType === 'tv')
        : results;

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8 space-y-10">
      {isFilteringOrSearching ? (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-dark-on-surface">
              {searchQuery ? `Results for "${searchQuery}"` : 'Filtered Results'}
            </h1>

            <div className="flex flex-wrap items-center gap-2.5">
              {searchQuery && (
                <div className="glass-panel inline-flex items-center rounded-full p-1 gap-0.5">
                  {SEARCH_TABS.map((tab) => {
                    const isActive = searchType === tab.id;
                    const count =
                      tab.id === 'all'
                        ? results.length
                        : tab.id === 'movie'
                          ? movieCount
                          : tab.id === 'tv'
                            ? seriesCount
                            : playlistResults.length;

                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => handleSearchTabChange(tab.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                          isActive
                            ? 'bg-accent text-[#17122b] shadow-sm'
                            : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                        }`}
                      >
                        <span>{tab.label}</span>
                        {!resultsLoading && (
                          <span
                            className={`text-[10px] font-mono ${
                              isActive ? 'text-[#17122b]/80' : 'text-dark-on-surface-variant/75'
                            }`}
                          >
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={() => navigate('/')}
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium glass-control text-dark-on-surface hover:border-accent/60 transition-all"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  close
                </span>
                Clear
              </button>
            </div>
          </div>

          {searchType !== 'playlist' && people.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-dark-on-surface-variant">
                People
              </p>
              <div className="flex flex-wrap gap-2">
                {people.slice(0, 6).map((person) => (
                  <Link
                    key={person.id}
                    to={`/person/${person.id}`}
                    className="inline-flex items-center gap-2 rounded-full bg-dark-surface-container border border-dark-outline-variant/40 pr-3.5 pl-1.5 py-1 text-xs font-medium text-dark-on-surface hover:border-accent/60 transition-colors"
                  >
                    {person.profile ? (
                      <img
                        src={person.profile}
                        alt={person.name}
                        className="w-6 h-6 rounded-full object-cover"
                      />
                    ) : (
                      <span className="w-6 h-6 rounded-full bg-dark-surface-container-high flex items-center justify-center">
                        <span className="material-symbols-outlined text-[14px]">person</span>
                      </span>
                    )}
                    <span>{person.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {resultsLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
              {Array.from({ length: 10 }).map((_, idx) => (
                <div
                  key={idx}
                  className="aspect-[2/3] rounded-2xl bg-dark-surface-container border border-dark-outline-variant/25 animate-pulse"
                />
              ))}
            </div>
          ) : searchType === 'playlist' ? (
            playlistResults.length === 0 ? (
              <div className="rounded-2xl bg-dark-surface-container border border-dark-outline-variant/40 p-8 text-center text-sm text-dark-on-surface-variant">
                No matching public playlists found for &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {playlistResults.map((playlist) => (
                  <PlaylistCard
                    key={playlist.id}
                    playlist={playlist}
                    onTagClick={(tag) => navigate(`/playlists?tag=${encodeURIComponent(tag)}`)}
                  />
                ))}
              </div>
            )
          ) : resultsError ? (
            <div className="rounded-2xl bg-dark-surface-container border border-dark-outline-variant/40 p-6 text-sm text-dark-on-surface-variant">
              {resultsError}
            </div>
          ) : visibleMediaResults.length === 0 ? (
            <div className="rounded-2xl bg-dark-surface-container border border-dark-outline-variant/40 p-8 text-center text-sm text-dark-on-surface-variant">
              {searchType === 'movie'
                ? 'No matching movies found.'
                : searchType === 'tv'
                  ? 'No matching series found.'
                  : 'No matching titles found.'}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
              {visibleMediaResults.map((item) => (
                <Card key={`${item.mediaType}:${item.id}`} item={item} />
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          <ExploreBanner
            items={spotlight}
            loading={spotlightLoading}
            error={spotlightError}
            onRetry={handleRetrySpotlight}
          />

          <ContinueWatchingRow />

          <MediaRow
            title="Trending Now"
            endpoint="/tmdb/trending"
            params={{ mediaType: 'all', timeWindow: 'day', page: 1 }}
            limit={15}
          />

          <MediaRow
            title="Popular This Week"
            endpoint="/tmdb/popular-week"
            params={{ mediaType: 'all', page: 1 }}
            limit={15}
          />

          <MediaRow
            title="Top Rated Movies"
            endpoint="/tmdb/top-rated"
            params={{ mediaType: 'movie', limit: 10 }}
            limit={10}
            ranked
            seeAllTo="/top-movies"
            seeAllLabel="See All 250"
          />

          <MediaRow
            title="Top Rated Series"
            endpoint="/tmdb/top-rated"
            params={{ mediaType: 'tv', limit: 10 }}
            limit={10}
            ranked
            seeAllTo="/top-series"
            seeAllLabel="See All 250"
          />

          {GENRE_ROWS.map((row) => (
            <MediaRow
              key={row.title}
              title={row.title}
              endpoint="/tmdb/discover"
              params={row.params}
              limit={20}
              randomize
              lazy
            />
          ))}
        </>
      )}
    </main>
  );
};

export default Explore;

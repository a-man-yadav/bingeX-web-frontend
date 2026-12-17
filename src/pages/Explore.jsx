import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../utils/api';
import ExploreBanner from '../components/ExploreBanner';
import MediaRow from '../components/MediaRow';
import Card from '../components/Card';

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
  const [searchParams] = useSearchParams();

  const [spotlight, setSpotlight] = useState([]);
  const [spotlightLoading, setSpotlightLoading] = useState(true);
  const [spotlightError, setSpotlightError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [results, setResults] = useState([]);
  const [people, setPeople] = useState([]);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [resultsError, setResultsError] = useState('');

  const searchQuery = searchParams.get('q') || '';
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
          const { data } = await api.get('/tmdb/search', {
            params: { query: searchQuery, page: 1 },
          });
          if (active) {
            setResults(data.results || []);
            setPeople(data.people || []);
            setResultsError('');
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

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8 space-y-10">
      {isFilteringOrSearching ? (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-dark-on-surface">
              {searchQuery ? `Results for "${searchQuery}"` : 'Filtered Results'}
            </h1>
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

          {people.length > 0 && (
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
          ) : resultsError ? (
            <div className="rounded-2xl bg-dark-surface-container border border-dark-outline-variant/40 p-6 text-sm text-dark-on-surface-variant">
              {resultsError}
            </div>
          ) : results.length === 0 ? (
            <div className="rounded-2xl bg-dark-surface-container border border-dark-outline-variant/40 p-8 text-center text-sm text-dark-on-surface-variant">
              No matching titles found.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
              {results.map((item) => (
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

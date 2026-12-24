import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  ExternalLink,
  Film,
  ListPlus,
  Loader2,
  MonitorPlay,
  Play,
  Star,
  Tv,
} from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import CreditsStrip from '../components/CreditsStrip';
import SeasonsAccordion from '../components/SeasonsAccordion';
import AddToPlaylistModal from '../components/AddToPlaylistModal';
import TrailerModal from '../components/TrailerModal';
import WatchBurst from '../components/WatchBurst';
import WatchedCheckMorph from '../components/WatchedCheckMorph';
import MorphSymbol from '../components/MorphSymbol';
import Card from '../components/Card';

const isMovieFutureRelease = (dateStr) => {
  if (typeof dateStr !== 'string' || dateStr.length < 10) return false;
  const today = new Intl.DateTimeFormat('en-CA').format(new Date());
  return dateStr.slice(0, 10) > today;
};

const formatRuntime = (minutes) => {
  const num = Number(minutes);
  if (!num || num <= 0) return null;
  const hrs = Math.floor(num / 60);
  const mins = num % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
};

const formatDate = (isoDate) => {
  if (!isoDate) return null;
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
};

const MediaDetailInner = ({ mediaType, id }) => {
  const navigate = useNavigate();
  const {
    user,
    isInWatchlist,
    isTogglingWatchlist,
    toggleWatchlist,
    addWatchlistItem,
    refreshWatchlistKeys,
  } = useAuth();
  const { showToast, showLoginPrompt } = useToast();

  const [details, setDetails] = useState(null);
  const [watchedDoc, setWatchedDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const [markingMovie, setMarkingMovie] = useState(false);
  const [movieBurstTick, setMovieBurstTick] = useState(0);
  const [playlistModalOpen, setPlaylistModalOpen] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);

  const numericId = Number(id);
  const isSaved = Boolean(user && isInWatchlist(mediaType, numericId));
  const isWatchlistBusy = isTogglingWatchlist(mediaType, numericId);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const requests = [api.get(`/tmdb/${mediaType}/${id}`)];
        if (user) {
          requests.push(
            api.get(`/watched/${mediaType}/${id}`).catch(() => ({ data: { watched: null } }))
          );
        }

        const [mediaRes, watchedRes] = await Promise.all(requests);
        if (!active) return;

        setDetails(mediaRes.data);
        setWatchedDoc(watchedRes?.data?.watched || null);
        setError('');
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load title details.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [mediaType, id, user, reloadTick]);

  const handleToggleWatchlist = async () => {
    if (!user) {
      showLoginPrompt();
      return;
    }
    try {
      const saved = await toggleWatchlist(mediaType, numericId);
      if (saved) {
        showToast({ message: `Added "${details.name}" to your watchlist.` });
      } else {
        showToast({
          message: `Removed "${details.name}" from your watchlist.`,
          actionLabel: 'Undo',
          icon: 'undo',
          durationMs: 5000,
          onAction: async () => {
            await addWatchlistItem(mediaType, numericId);
            showToast({ message: `Restored "${details.name}" to your watchlist.` });
          },
        });
      }
    } catch (err) {
      showToast({ message: err.response?.data?.message || 'Could not update watchlist.' });
    }
  };

  const handleOpenPlaylistModal = () => {
    if (!user) {
      showLoginPrompt();
      return;
    }
    setPlaylistModalOpen(true);
  };

  const handleToggleMovieWatched = async () => {
    if (!user) {
      showLoginPrompt();
      return;
    }
    setMarkingMovie(true);
    try {
      if (watchedDoc) {
        await api.delete(`/watched/movie/${numericId}`);
        setWatchedDoc(null);
        showToast({
          message: `Removed "${details.name}" from watched history.`,
          actionLabel: 'Undo',
          icon: 'undo',
          durationMs: 5000,
          onAction: async () => {
            const restored = await api.post(`/watched/movie/${numericId}`);
            setWatchedDoc(restored.data.watched);
            await refreshWatchlistKeys();
            showToast({ message: `Restored "${details.name}" to watched history.` });
          },
        });
      } else {
        setMovieBurstTick((t) => t + 1);
        const { data } = await api.post(`/watched/movie/${numericId}`);
        setWatchedDoc(data.watched);
        refreshWatchlistKeys().catch(() => {});
        showToast({ message: `Marked "${details.name}" as watched!` });
      }
    } catch (err) {
      showToast({ message: err.response?.data?.message || 'Could not update watched status.' });
    } finally {
      setMarkingMovie(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        <div className="h-9 w-28 rounded-full bg-dark-surface-container animate-pulse" />
        <div className="flex flex-col md:flex-row gap-8">
          <div className="w-[220px] sm:w-[270px] aspect-[2/3] shrink-0 rounded-2xl bg-dark-surface-container animate-pulse" />
          <div className="flex-1 space-y-4">
            <div className="h-10 w-2/3 rounded-xl bg-dark-surface-container animate-pulse" />
            <div className="h-5 w-1/3 rounded-lg bg-dark-surface-container animate-pulse" />
            <div className="h-28 w-full rounded-2xl bg-dark-surface-container animate-pulse" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !details) {
    return (
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="glass-panel rounded-3xl p-8 text-center space-y-4">
          <p className="text-sm text-dark-on-surface-variant">{error || 'Title not found.'}</p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="glass-control rounded-full px-5 py-2 text-xs font-semibold text-dark-on-surface"
            >
              Go Back
            </button>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setReloadTick((t) => t + 1);
              }}
              className="rounded-full bg-accent px-5 py-2 text-xs font-semibold text-[#17122b]"
            >
              Retry
            </button>
          </div>
        </div>
      </main>
    );
  }

  const posterSrc = details.posterLarge || details.poster;
  const formattedRuntime = formatRuntime(details.runtime);
  const formattedRelease = formatDate(details.releaseDate);
  const formattedLastAir = formatDate(details.lastAirDate);
  const primaryTrailer = details.trailers?.[0] || null;
  const isMovieWatched = mediaType === 'movie' && Boolean(watchedDoc);
  const isMovieUpcoming = mediaType === 'movie' && isMovieFutureRelease(details.releaseDate);

  const isSeriesOngoing =
    mediaType === 'tv' &&
    Boolean(
      details.isOngoing ||
        details.status === 'Returning Series' ||
        details.status === 'In Production' ||
        details.status === 'Planned'
    );
  const seriesStatusLabel = isSeriesOngoing ? 'On-going' : 'Finished';
  const startYear = details.launchYear || (details.releaseDate ? details.releaseDate.slice(0, 4) : null);
  const endYear = details.lastAirDate ? details.lastAirDate.slice(0, 4) : null;
  const yearDisplay =
    mediaType === 'tv' && startYear
      ? isSeriesOngoing
        ? `${startYear}–Present`
        : endYear && endYear !== startYear
          ? `${startYear}–${endYear}`
          : startYear
      : details.launchYear;

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8 space-y-10">
      {/* Back Button */}
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="glass-control inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium text-dark-on-surface-variant transition hover:text-dark-on-surface"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back
      </button>

      {/* Top Hero: Big Top-Left Poster + Top-Right Title & Overview */}
      <section className="glass-panel relative overflow-hidden rounded-3xl p-5 sm:p-8">
        {details.backdrop && (
          <>
            <img
              src={details.backdrop}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-dark-surface-container via-dark-surface-container/85 to-dark-surface-container/75" />
          </>
        )}

        <div className="relative z-10 flex flex-col md:flex-row gap-7 lg:gap-10 items-start">
          {/* Top-Left Big Poster */}
          <div className="w-[210px] sm:w-[250px] md:w-[280px] shrink-0 mx-auto md:mx-0">
            <div className="aspect-[2/3] w-full overflow-hidden rounded-2xl border border-dark-outline-variant/40 bg-dark-surface-container-high shadow-2xl">
              {posterSrc ? (
                <img
                  src={posterSrc}
                  alt={details.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-dark-on-surface-variant p-4 text-center">
                  <Film className="h-10 w-10 opacity-60" />
                  <span className="text-xs">{details.name}</span>
                </div>
              )}
            </div>
          </div>

          {/* Top-Right Title, Overview & Action Buttons */}
          <div className="flex-1 min-w-0 space-y-5">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                <span className="inline-flex items-center gap-1 rounded-full bg-accent/20 border border-accent/40 px-3 py-0.5 text-accent">
                  {mediaType === 'tv' ? <Tv className="h-3.5 w-3.5" /> : <Film className="h-3.5 w-3.5" />}
                  {mediaType === 'tv' ? 'Series' : 'Movie'}
                </span>
                {yearDisplay && (
                  <span className="rounded-full bg-dark-surface-container-high px-2.5 py-0.5 font-mono text-dark-on-surface-variant">
                    {yearDisplay}
                  </span>
                )}
                {details.rating > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-dark-surface-container-high px-2.5 py-0.5 font-mono text-dark-on-surface">
                    <Star className="h-3.5 w-3.5 fill-rating text-rating" />
                    {details.rating.toFixed(1)}
                    {details.voteCount > 0 && (
                      <span className="text-dark-on-surface-variant">
                        ({details.voteCount.toLocaleString()})
                      </span>
                    )}
                  </span>
                )}
                {mediaType === 'tv' && (
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-semibold ${
                      isSeriesOngoing
                        ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-400'
                        : 'border-dark-outline-variant/40 bg-dark-surface-container-high text-dark-on-surface-variant'
                    }`}
                  >
                    {seriesStatusLabel}
                  </span>
                )}
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-dark-on-surface">
                {details.name}
              </h1>

              {details.tagline && (
                <p className="text-sm sm:text-base italic text-dark-on-surface-variant">
                  &ldquo;{details.tagline}&rdquo;
                </p>
              )}
            </div>

            {/* Genres */}
            {details.genres?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {details.genres.map((genre) => (
                  <Link
                    key={genre.id}
                    to={`/?mediaType=${mediaType}&genre=${genre.id}`}
                    className="rounded-full border border-dark-outline-variant/40 bg-dark-surface-container-high/80 px-3 py-1 text-xs font-medium text-dark-on-surface transition hover:border-accent hover:text-accent"
                  >
                    {genre.name}
                  </Link>
                ))}
              </div>
            )}

            {/* Overview */}
            <div className="space-y-1.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-accent">
                Overview
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-dark-on-surface-variant">
                {details.overview || 'No overview available for this title.'}
              </p>
            </div>

            {/* External Critic & Audience Ratings (IMDb / Rotten Tomatoes) */}
            {(details.externalRatings?.imdbRating || details.externalRatings?.rottenTomatoes) && (
              <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                {details.externalRatings?.imdbRating && (
                  <a
                    href={
                      details.externalRatings.imdbUrl ||
                      `https://www.imdb.com/title/${details.externalRatings.imdbId}/`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#f5c518]/15 border border-[#f5c518]/35 text-xs font-bold text-[#f5c518] hover:bg-[#f5c518]/25 transition-colors"
                    title="View on IMDb"
                  >
                    <span className="px-1.5 py-0.5 rounded bg-[#f5c518] text-black text-[10px] font-black tracking-tight leading-none">
                      IMDb
                    </span>
                    <span className="text-dark-on-surface font-semibold">
                      {details.externalRatings.imdbRating}
                      <span className="text-dark-on-surface-variant font-normal">/10</span>
                    </span>
                    {details.externalRatings.imdbVotes && (
                      <span className="text-[11px] font-normal text-dark-on-surface-variant">
                        ({details.externalRatings.imdbVotes})
                      </span>
                    )}
                    <ExternalLink className="h-3 w-3 opacity-75" />
                  </a>
                )}

                {details.externalRatings?.rottenTomatoes && (
                  <div
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-red-500/12 border border-red-500/30 text-xs font-semibold text-dark-on-surface"
                    title="Rotten Tomatoes Tomatometer"
                  >
                    <span className="text-sm leading-none" aria-hidden="true">
                      🍅
                    </span>
                    <span className="text-red-300 font-bold">
                      {details.externalRatings.rottenTomatoes}
                    </span>
                    <span className="text-[11px] text-dark-on-surface-variant font-normal">
                      Rotten Tomatoes
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={isWatchlistBusy}
                onClick={handleToggleWatchlist}
                className={`inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-xs sm:text-sm font-semibold transition active:scale-95 ${
                  isSaved
                    ? 'glass-pill-accent text-accent'
                    : 'glass-cta text-[#17122b] hover:opacity-95'
                }`}
              >
                {isWatchlistBusy ? (
                  <Loader2 className="relative z-10 h-4 w-4 animate-spin" />
                ) : (
                  <MorphSymbol variant="bookmark" active={isSaved} sizeClass="h-4 w-4" />
                )}
                <span className="relative z-10">{isSaved ? 'In Watchlist' : 'Add to Watchlist'}</span>
              </button>

              <button
                type="button"
                onClick={handleOpenPlaylistModal}
                className="glass-tick inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-xs sm:text-sm font-semibold text-dark-on-surface transition active:scale-95"
              >
                <ListPlus className="relative z-10 h-4 w-4 text-accent" />
                <span className="relative z-10">Add to Playlist</span>
              </button>

              {mediaType === 'movie' && (
                <button
                  type="button"
                  disabled={markingMovie || (!isMovieWatched && isMovieUpcoming)}
                  onClick={handleToggleMovieWatched}
                  title={!isMovieWatched && isMovieUpcoming ? 'Not released yet' : undefined}
                  className={`relative overflow-visible inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-xs sm:text-sm font-semibold transition-all duration-150 ${
                    movieBurstTick > 0 ? 'animate-watch-pop' : ''
                  } ${
                    !isMovieWatched && isMovieUpcoming
                      ? 'border-dark-outline-variant/40 bg-dark-surface-container text-dark-on-surface-variant opacity-55 cursor-not-allowed'
                      : isMovieWatched
                        ? 'glass-pill-emerald text-emerald-400 active:scale-[0.86]'
                        : 'glass-tick text-dark-on-surface active:scale-[0.86]'
                  }`}
                >
                  <WatchBurst burstKey={movieBurstTick} />
                  {markingMovie ? (
                    <Loader2 className="relative z-10 h-4 w-4 animate-spin" />
                  ) : !isMovieWatched && isMovieUpcoming ? (
                    <Clock className="relative z-10 h-4 w-4" />
                  ) : (
                    <WatchedCheckMorph checked={isMovieWatched} sizeClass="h-4 w-4" />
                  )}
                  <span className="relative z-10">
                    {!isMovieWatched && isMovieUpcoming
                      ? 'Upcoming'
                      : isMovieWatched
                        ? 'Watched'
                        : 'Mark as Watched'}
                  </span>
                </button>
              )}

              {primaryTrailer && (
                <button
                  type="button"
                  onClick={() => setTrailerOpen(true)}
                  className="glass-tick inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-xs sm:text-sm font-semibold text-dark-on-surface transition active:scale-95"
                >
                  <Play className="relative z-10 h-4 w-4 fill-current text-accent" />
                  <span className="relative z-10">Watch Trailer</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Metadata Strip (Runtime, Release Dates, Seasons/Episodes) */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {formattedRelease && (
          <div className="glass-panel rounded-2xl p-4 space-y-1">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-dark-on-surface-variant">
              <Calendar className="h-3.5 w-3.5 text-accent" />
              {mediaType === 'tv' ? 'First Aired' : 'Release Date'}
            </p>
            <p className="text-sm font-bold text-dark-on-surface">{formattedRelease}</p>
          </div>
        )}

        {mediaType === 'movie' && formattedRuntime && (
          <div className="glass-panel rounded-2xl p-4 space-y-1">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-dark-on-surface-variant">
              <Clock className="h-3.5 w-3.5 text-accent" />
              Runtime
            </p>
            <p className="text-sm font-bold text-dark-on-surface">{formattedRuntime}</p>
          </div>
        )}

        {/* Where to Watch */}
        {(() => {
          const wp = details.watchProviders;
          const streamList = wp?.stream || [];
          const rentBuyList = [...(wp?.rent || []), ...(wp?.buy || [])];
          const uniqueRentBuy = rentBuyList.filter(
            (p, idx, arr) =>
              !streamList.some((s) => s.id === p.id) &&
              arr.findIndex((x) => x.id === p.id) === idx
          );
          const displayProviders =
            streamList.length > 0 ? streamList.slice(0, 6) : uniqueRentBuy.slice(0, 6);
          const modeLabel =
            streamList.length > 0
              ? 'Stream'
              : uniqueRentBuy.length > 0
                ? 'Rent / Buy'
                : null;

          return (
            <div className="glass-panel rounded-2xl p-4 space-y-2 col-span-2 sm:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-dark-on-surface-variant">
                  <MonitorPlay className="h-3.5 w-3.5 text-accent" />
                  Where to Watch
                  {wp?.region && (
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-dark-surface-container-high text-dark-on-surface-variant">
                      {wp.region}
                    </span>
                  )}
                </p>
                {wp?.link && (
                  <a
                    href={wp.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
                  >
                    JustWatch
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              {displayProviders.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  {modeLabel && (
                    <span className="text-[11px] font-medium text-dark-on-surface-variant mr-0.5">
                      {modeLabel}:
                    </span>
                  )}
                  {displayProviders.map((provider) => (
                    <div
                      key={provider.id}
                      title={provider.name}
                      className="inline-flex items-center gap-1.5 pr-2 rounded-lg bg-dark-surface-container-high/80 border border-dark-outline-variant/40 overflow-hidden"
                    >
                      {provider.logo ? (
                        <img
                          src={provider.logo}
                          alt={provider.name}
                          className="h-7 w-7 object-cover"
                          loading="lazy"
                        />
                      ) : null}
                      <span className="text-xs font-medium text-dark-on-surface max-w-[110px] truncate pl-1.5">
                        {provider.name}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-dark-on-surface-variant">
                  Not currently listed for streaming in {wp?.region || 'your region'}.
                </p>
              )}
            </div>
          );
        })()}

        {mediaType === 'tv' && (
          <>
            <div className="glass-panel rounded-2xl p-4 space-y-1">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-dark-on-surface-variant">
                <Tv className="h-3.5 w-3.5 text-accent" />
                Seasons &amp; Episodes
              </p>
              <p className="text-sm font-bold text-dark-on-surface">
                {details.totalSeasons || 0} Seasons · {details.totalEpisodes || 0} Eps
              </p>
            </div>

            {formattedLastAir && (
              <div className="glass-panel rounded-2xl p-4 space-y-1">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-dark-on-surface-variant">
                  <Calendar className="h-3.5 w-3.5 text-accent" />
                  Last Aired
                </p>
                <p className="text-sm font-bold text-dark-on-surface">{formattedLastAir}</p>
              </div>
            )}

            <div className="glass-panel rounded-2xl p-4 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-dark-on-surface-variant">
                Status
              </p>
              <p className="text-sm font-bold text-dark-on-surface">{seriesStatusLabel}</p>
            </div>
          </>
        )}
      </section>

      {/* Credits: Top Cast, Directors/Creators, Producers */}
      <div className="space-y-8">
        <CreditsStrip title="Top Cast" people={details.actors} />
        <CreditsStrip
          title={mediaType === 'tv' ? 'Creators & Directors' : 'Directors'}
          people={details.directors}
        />
        <CreditsStrip title="Producers" people={details.producers} />
      </div>

      {/* Collapsible Seasons & Episodes for Series */}
      {mediaType === 'tv' && (
        <SeasonsAccordion
          seriesId={numericId}
          seasons={details.seasons}
          totalEpisodes={details.totalEpisodes}
          watchedDoc={watchedDoc}
          onWatchedUpdated={setWatchedDoc}
        />
      )}

      {/* More Like This */}
      {details.similar?.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-dark-on-surface">
            More Like This
          </h2>
          <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
            {details.similar.map((item) => (
              <div key={`${item.mediaType}:${item.id}`} className="w-[148px] sm:w-[172px] shrink-0">
                <Card item={item} />
              </div>
            ))}
          </div>
        </section>
      )}

      {playlistModalOpen && (
        <AddToPlaylistModal
          mediaType={mediaType}
          tmdbId={numericId}
          title={details.name}
          onClose={() => setPlaylistModalOpen(false)}
        />
      )}

      {trailerOpen && primaryTrailer && (
        <TrailerModal
          trailer={primaryTrailer}
          title={details.name}
          onClose={() => setTrailerOpen(false)}
        />
      )}
    </main>
  );
};

const MediaDetail = ({ mediaType }) => {
  const { id } = useParams();
  return <MediaDetailInner key={`${mediaType}:${id}`} mediaType={mediaType} id={id} />;
};

export default MediaDetail;

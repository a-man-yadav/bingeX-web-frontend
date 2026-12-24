import { useMemo, useRef, useState } from 'react';
import { ChevronDown, Clock, Loader2, Star } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import WatchBurst from './WatchBurst';
import WatchedCheckMorph from './WatchedCheckMorph';

const getTodayIso = () => new Intl.DateTimeFormat('en-CA').format(new Date());

const isReleasedDate = (dateStr) =>
  typeof dateStr === 'string' && dateStr.length >= 10 && dateStr.slice(0, 10) <= getTodayIso();

const formatEpisodeDate = (isoDate) => {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
};

const SeasonsAccordion = ({
  seriesId,
  seasons = [],
  totalEpisodes = 0,
  watchedDoc,
  onWatchedUpdated,
}) => {
  const { user, isInWatchlist, refreshWatchlistKeys, updateSeriesProgress } = useAuth();
  const { showToast, showLoginPrompt } = useToast();

  const [openSeasons, setOpenSeasons] = useState(() => new Set());
  const [seasonCache, setSeasonCache] = useState({});
  const [loadingSeason, setLoadingSeason] = useState({});
  const [pendingOps, setPendingOps] = useState({});
  const [busySeasonKeys, setBusySeasonKeys] = useState(() => new Set());
  const [burstTicks, setBurstTicks] = useState({});
  const [promptTarget, setPromptTarget] = useState(null);
  const queueRef = useRef(Promise.resolve());
  const opTokensRef = useRef({});

  const triggerBurst = (key) => {
    setBurstTicks((prev) => ({ ...prev, [key]: (prev[key] || 0) + 1 }));
  };

  const enqueueWatchedTask = (task) => {
    const run = queueRef.current.then(task, task);
    queueRef.current = run.catch(() => {});
    return run;
  };

  const { watchedSet, watchedBySeason, totalWatchedCount } = useMemo(() => {
    const set = new Set();
    for (const ep of watchedDoc?.watchedEpisodes || []) {
      set.add(`${ep.seasonNumber}:${ep.episodeNumber}`);
    }
    for (const [key, desired] of Object.entries(pendingOps)) {
      if (desired) set.add(key);
      else set.delete(key);
    }

    const bySeason = {};
    for (const key of set) {
      const sNum = Number(key.split(':')[0]);
      bySeason[sNum] = (bySeason[sNum] || 0) + 1;
    }

    return {
      watchedSet: set,
      watchedBySeason: bySeason,
      totalWatchedCount: set.size,
    };
  }, [watchedDoc, pendingOps]);
  const progressPercent =
    totalEpisodes > 0 ? Math.min(100, Math.round((totalWatchedCount / totalEpisodes) * 100)) : 0;

  const fetchSeasonIfNeeded = async (seasonNumber) => {
    if (seasonCache[seasonNumber] || loadingSeason[seasonNumber]) return;
    setLoadingSeason((prev) => ({ ...prev, [seasonNumber]: true }));
    try {
      const { data } = await api.get(`/tmdb/tv/${seriesId}/season/${seasonNumber}`);
      setSeasonCache((prev) => ({ ...prev, [seasonNumber]: data.episodes || [] }));
    } catch {
      showToast({ message: `Unable to load Season ${seasonNumber} episodes.` });
    } finally {
      setLoadingSeason((prev) => ({ ...prev, [seasonNumber]: false }));
    }
  };

  const toggleSeason = (seasonNumber) => {
    setOpenSeasons((prev) => {
      const next = new Set(prev);
      if (next.has(seasonNumber)) {
        next.delete(seasonNumber);
      } else {
        next.add(seasonNumber);
        fetchSeasonIfNeeded(seasonNumber);
      }
      return next;
    });
  };

  const submitEpisodeMark = (seasonNumber, episodeNumber, includePrevious = 'none') => {
    const epKey = `${seasonNumber}:${episodeNumber}`;
    const burstKey = `ep:${epKey}`;
    const opToken = Symbol('op');

    setPromptTarget(null);
    triggerBurst(burstKey);

    if (includePrevious === 'none') {
      opTokensRef.current[epKey] = opToken;
      setPendingOps((prev) => ({ ...prev, [epKey]: true }));
    } else {
      setBusySeasonKeys((prev) => new Set(prev).add(`season:${seasonNumber}`));
    }

    return enqueueWatchedTask(async () => {
      try {
        const { data } = await api.post(
          `/watched/tv/${seriesId}/season/${seasonNumber}/episode/${episodeNumber}`,
          { includePrevious }
        );
        onWatchedUpdated(data.watched);
        updateSeriesProgress(seriesId, data.watched, totalEpisodes);
        if (isInWatchlist('tv', seriesId)) {
          refreshWatchlistKeys().catch(() => {});
        }
        if (includePrevious !== 'none') {
          showToast({ message: data.message || 'Episodes marked as watched.' });
        }
      } catch (err) {
        showToast({ message: err.response?.data?.message || 'Could not mark episode as watched.' });
      } finally {
        if (includePrevious === 'none') {
          if (opTokensRef.current[epKey] === opToken) {
            setPendingOps((prev) => {
              if (prev[epKey] === undefined) return prev;
              const next = { ...prev };
              delete next[epKey];
              return next;
            });
          }
        } else {
          setBusySeasonKeys((prev) => {
            const next = new Set(prev);
            next.delete(`season:${seasonNumber}`);
            return next;
          });
        }
      }
    });
  };

  const handleEpisodeClick = async (seasonNumber, episode) => {
    if (!user) {
      showLoginPrompt();
      return;
    }

    const epNum = episode.episodeNumber;
    const epKey = `${seasonNumber}:${epNum}`;
    const isWatched = watchedSet.has(epKey);

    if (!isWatched && !isReleasedDate(episode.airDate)) {
      showToast({ message: 'Cannot mark an unreleased episode as watched.' });
      return;
    }

    if (isWatched) {
      const unmarkToken = Symbol('unmark');
      opTokensRef.current[epKey] = unmarkToken;
      setPendingOps((prev) => ({ ...prev, [epKey]: false }));
      enqueueWatchedTask(async () => {
        try {
          const { data } = await api.delete(
            `/watched/tv/${seriesId}/season/${seasonNumber}/episode/${epNum}`
          );
          onWatchedUpdated(data.watched ?? null);
          updateSeriesProgress(seriesId, data.watched ?? null, totalEpisodes);
        } catch (err) {
          showToast({ message: err.response?.data?.message || 'Could not update episode.' });
        } finally {
          if (opTokensRef.current[epKey] === unmarkToken) {
            setPendingOps((prev) => {
              if (prev[epKey] === undefined) return prev;
              const next = { ...prev };
              delete next[epKey];
              return next;
            });
          }
        }
      });
      return;
    }

    // Check for skipped earlier released episodes in this season or earlier regular seasons
    const episodesInSeason = seasonCache[seasonNumber] || [];
    const earlierInSeasonUnwatched = episodesInSeason.some(
      (ep) =>
        ep.episodeNumber < epNum &&
        isReleasedDate(ep.airDate) &&
        !watchedSet.has(`${seasonNumber}:${ep.episodeNumber}`)
    );

    const earlierSeasonsUnwatched =
      seasonNumber > 1 &&
      seasons.some(
        (s) =>
          s.seasonNumber >= 1 &&
          s.seasonNumber < seasonNumber &&
          (!s.airDate || isReleasedDate(s.airDate)) &&
          (watchedBySeason[s.seasonNumber] || 0) < (s.episodeCount || 0)
      );

    if (earlierInSeasonUnwatched || earlierSeasonsUnwatched) {
      setPromptTarget({
        seasonNumber,
        episodeNumber: epNum,
        episodeName: episode.name,
        hasEarlierInSeason: earlierInSeasonUnwatched,
        hasEarlierSeasons: earlierSeasonsUnwatched,
      });
      return;
    }

    submitEpisodeMark(seasonNumber, epNum, 'none');
  };

  const handleMarkSeason = async (e, seasonNumber) => {
    e.stopPropagation();
    if (!user) {
      showLoginPrompt();
      return;
    }
    const key = `season:${seasonNumber}`;
    setBusySeasonKeys((prev) => new Set(prev).add(key));
    triggerBurst(key);

    await enqueueWatchedTask(async () => {
      try {
        const { data } = await api.post(`/watched/tv/${seriesId}/season/${seasonNumber}`);
        onWatchedUpdated(data.watched);
        updateSeriesProgress(seriesId, data.watched, totalEpisodes);
        if (isInWatchlist('tv', seriesId)) {
          refreshWatchlistKeys().catch(() => {});
        }
        showToast({ message: data.message || `Season ${seasonNumber} marked as watched.` });
      } catch (err) {
        showToast({ message: err.response?.data?.message || 'Could not mark season as watched.' });
      } finally {
        setBusySeasonKeys((prev) => {
          const next = new Set(prev);
          next.delete(key);
          return next;
        });
      }
    });
  };

  if (!seasons || seasons.length === 0) return null;

  return (
    <section className="space-y-4">
      {/* Header + Progress Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-dark-on-surface">
            Seasons &amp; Episodes
          </h2>
          {totalEpisodes > 0 && (
            <p className="mt-0.5 text-xs text-dark-on-surface-variant">
              {totalWatchedCount} of {totalEpisodes} episodes watched ({progressPercent}%)
            </p>
          )}
        </div>

        {totalEpisodes > 0 && (
          <div className="w-full sm:w-64">
            <div className="h-2 w-full overflow-hidden rounded-full bg-dark-surface-container-high">
              <div
                className="h-full rounded-full bg-accent transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Season List */}
      <div className="space-y-3">
        {seasons.map((season) => {
          const sNum = season.seasonNumber;
          const isOpen = openSeasons.has(sNum);
          const episodes = seasonCache[sNum] || [];
          const isLoading = Boolean(loadingSeason[sNum]);
          const watchedCount = watchedBySeason[sNum] || 0;
          const releasedEpisodesInSeason = episodes.filter((ep) => isReleasedDate(ep.airDate));
          const totalInSeason = season.episodeCount || episodes.length || 0;
          const releasedTargetCount =
            episodes.length > 0 ? releasedEpisodesInSeason.length : totalInSeason;
          const isSeasonUpcoming =
            (episodes.length > 0 && releasedEpisodesInSeason.length === 0) ||
            (episodes.length === 0 && Boolean(season.airDate) && !isReleasedDate(season.airDate));
          const isSeasonComplete =
            !isSeasonUpcoming && releasedTargetCount > 0 && watchedCount >= releasedTargetCount;
          const isSeasonBusy = busySeasonKeys.has(`season:${sNum}`);
          const seasonBurstTick = burstTicks[`season:${sNum}`] || 0;

          return (
            <div key={season.id || sNum} className="glass-panel rounded-2xl">
              {/* Season Header Row */}
              <div
                role="button"
                tabIndex={0}
                aria-expanded={isOpen}
                onClick={() => toggleSeason(sNum)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleSeason(sNum);
                  }
                }}
                className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3.5 sm:px-5 hover:bg-white/[0.03] transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {season.poster && (
                    <img
                      src={season.poster}
                      alt={season.name}
                      loading="lazy"
                      className="hidden sm:block h-14 w-10 shrink-0 rounded-lg object-cover border border-dark-outline-variant/40"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm sm:text-base font-bold text-dark-on-surface">
                        {season.name || `Season ${sNum}`}
                      </h3>
                      <span className="rounded-full bg-dark-surface-container-high px-2.5 py-0.5 text-[11px] font-mono text-dark-on-surface-variant">
                        {watchedCount}/{totalInSeason}
                      </span>
                    </div>
                    {season.airDate && (
                      <p className="mt-0.5 text-xs text-dark-on-surface-variant">
                        {season.airDate.slice(0, 4)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    disabled={isSeasonBusy || isSeasonComplete || isSeasonUpcoming}
                    onClick={(e) => handleMarkSeason(e, sNum)}
                    className={`relative overflow-visible inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-[0.82] ${
                      seasonBurstTick > 0 ? 'animate-watch-pop' : ''
                    } ${
                      isSeasonUpcoming
                        ? 'border-dark-outline-variant/40 bg-dark-surface-container text-dark-on-surface-variant opacity-60 cursor-not-allowed'
                        : isSeasonComplete
                          ? 'glass-pill-accent text-accent'
                          : 'glass-tick text-dark-on-surface'
                    }`}
                  >
                    <WatchBurst burstKey={seasonBurstTick} />
                    {isSeasonBusy ? (
                      <Loader2 className="relative z-10 h-3.5 w-3.5 animate-spin" />
                    ) : isSeasonUpcoming ? (
                      <Clock className="relative z-10 h-3.5 w-3.5" />
                    ) : (
                      <WatchedCheckMorph checked={isSeasonComplete} sizeClass="h-3.5 w-3.5" />
                    )}
                    <span className="relative z-10">
                      {isSeasonUpcoming
                        ? 'Upcoming'
                        : isSeasonComplete
                          ? 'Season Watched'
                          : 'Mark Season'}
                    </span>
                  </button>

                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-dark-on-surface-variant transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-accent' : ''
                    }`}
                  >
                    <ChevronDown className="h-5 w-5" />
                  </span>
                </div>
              </div>

              {/* Expanded Episodes */}
              {isOpen && (
                <div className="rounded-b-2xl border-t border-dark-outline-variant/25 divide-y divide-dark-outline-variant/20 bg-black/15">
                  {isLoading ? (
                    <div className="space-y-2 p-4">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <div
                          key={i}
                          className="h-11 rounded-xl bg-dark-surface-container-high animate-pulse"
                        />
                      ))}
                    </div>
                  ) : episodes.length === 0 ? (
                    <p className="p-4 text-xs text-dark-on-surface-variant">
                      No episode details available for this season.
                    </p>
                  ) : (
                    episodes.map((ep) => {
                      const isWatched = watchedSet.has(`${sNum}:${ep.episodeNumber}`);
                      const isEpReleased = isReleasedDate(ep.airDate);
                      const epBurstTick = burstTicks[`ep:${sNum}:${ep.episodeNumber}`] || 0;

                      return (
                        <div
                          key={ep.id || ep.episodeNumber}
                          className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-8 shrink-0 text-xs font-mono font-semibold text-accent">
                              E{ep.episodeNumber}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-dark-on-surface">
                                {ep.name || `Episode ${ep.episodeNumber}`}
                              </p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-dark-on-surface-variant">
                                <span>
                                  {ep.airDate ? formatEpisodeDate(ep.airDate) : 'Release TBA'}
                                </span>
                                {!isEpReleased && (
                                  <span className="rounded-full border border-dark-outline-variant/40 bg-dark-surface-container px-2 py-0.5 text-[10px] font-medium text-dark-on-surface-variant">
                                    Upcoming
                                  </span>
                                )}
                                {ep.rating > 0 && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="inline-flex items-center gap-1 font-mono">
                                      <Star className="h-3 w-3 fill-rating text-rating" />
                                      {ep.rating.toFixed(1)}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={!isWatched && !isEpReleased}
                            onClick={() => handleEpisodeClick(sNum, ep)}
                            title={!isWatched && !isEpReleased ? 'Not released yet' : undefined}
                            aria-label={
                              !isWatched && !isEpReleased
                                ? `S${sNum} E${ep.episodeNumber} not released yet`
                                : isWatched
                                  ? `Unmark S${sNum} E${ep.episodeNumber}`
                                  : `Mark S${sNum} E${ep.episodeNumber} as watched`
                            }
                            className={`relative overflow-visible inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-150 ${
                              !isWatched && !isEpReleased
                                ? 'border-dark-outline-variant/40 bg-dark-surface-container text-dark-on-surface-variant opacity-45 cursor-not-allowed'
                                : isWatched
                                  ? 'glass-tick-active text-[#17122b] active:scale-[0.78]'
                                  : 'glass-tick text-dark-on-surface-variant hover:text-accent active:scale-[0.78]'
                            } ${epBurstTick > 0 ? 'animate-watch-pop' : ''}`}
                          >
                            <WatchBurst burstKey={epBurstTick} />
                            {!isWatched && !isEpReleased ? (
                              <Clock className="relative z-10 h-3.5 w-3.5" />
                            ) : (
                              <WatchedCheckMorph checked={isWatched} sizeClass="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Skip-Ahead Previous Episodes Prompt */}
      {promptTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6 backdrop-blur-sm"
          onClick={() => setPromptTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="glass-panel w-full max-w-md rounded-3xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-dark-on-surface">
                Mark previous episodes too?
              </h3>
              <p className="text-xs sm:text-sm text-dark-on-surface-variant leading-relaxed">
                You skipped earlier unwatched episodes before{' '}
                <span className="font-semibold text-dark-on-surface">
                  S{promptTarget.seasonNumber} E{promptTarget.episodeNumber}
                </span>
                . Would you like to mark those as watched as well?
              </p>
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              {promptTarget.hasEarlierInSeason && (
                <button
                  type="button"
                  onClick={() =>
                    submitEpisodeMark(
                      promptTarget.seasonNumber,
                      promptTarget.episodeNumber,
                      'season'
                    )
                  }
                  className="w-full rounded-2xl bg-accent px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#17122b] transition hover:opacity-90"
                >
                  Mark S{promptTarget.seasonNumber} E1–E{promptTarget.episodeNumber}
                </button>
              )}

              {promptTarget.hasEarlierSeasons && (
                <button
                  type="button"
                  onClick={() =>
                    submitEpisodeMark(
                      promptTarget.seasonNumber,
                      promptTarget.episodeNumber,
                      'all'
                    )
                  }
                  className="w-full rounded-2xl border border-accent/50 bg-accent/15 px-4 py-2.5 text-xs sm:text-sm font-semibold text-accent transition hover:bg-accent/25"
                >
                  Mark All Previous Seasons &amp; Episodes
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  submitEpisodeMark(
                    promptTarget.seasonNumber,
                    promptTarget.episodeNumber,
                    'none'
                  )
                }
                className="glass-control w-full rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-semibold text-dark-on-surface hover:border-accent/50"
              >
                Only S{promptTarget.seasonNumber} E{promptTarget.episodeNumber}
              </button>

              <button
                type="button"
                onClick={() => setPromptTarget(null)}
                className="pt-1 text-xs font-medium text-dark-on-surface-variant hover:text-dark-on-surface"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default SeasonsAccordion;

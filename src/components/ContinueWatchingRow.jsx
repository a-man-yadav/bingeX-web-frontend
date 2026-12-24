import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Play, Tv } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import WatchedCheckMorph from './WatchedCheckMorph';

const ContinueWatchingRow = ({ onMarked, limit = 3 }) => {
  const { user, refreshWatchlistKeys, refreshSeriesProgress } = useAuth();
  const { showToast } = useToast();
  const trackRef = useRef(null);

  const [items, setItems] = useState([]);
  const [busyId, setBusyId] = useState(null);

  const userId = user?.id || user?._id || '';

  const fetchContinueWatching = useCallback(async () => {
    if (!userId) return [];
    const { data } = await api.get('/watched/continue-watching', {
      params: { limit },
    });
    return (data.results || []).slice(0, limit);
  }, [userId, limit]);

  useEffect(() => {
    if (!userId) return undefined;
    let active = true;

    (async () => {
      try {
        const list = await fetchContinueWatching();
        if (active) setItems(list);
      } catch {
        // Keep section hidden on transient failure
      }
    })();

    return () => {
      active = false;
    };
  }, [userId, fetchContinueWatching]);

  const handleMarkNextEpisode = async (item) => {
    const next = item.nextEpisode;
    if (!next || busyId) return;

    setBusyId(item.tmdbId);
    try {
      await api.post(
        `/watched/tv/${item.tmdbId}/season/${next.seasonNumber}/episode/${next.episodeNumber}`
      );
      showToast({
        message: `Marked S${next.seasonNumber} E${next.episodeNumber} of ${item.name} as watched!`,
      });
      await Promise.all([
        fetchContinueWatching().then((list) => setItems(list)),
        refreshWatchlistKeys(),
        refreshSeriesProgress(),
      ]);
      onMarked?.();
    } catch (err) {
      showToast({ message: err.response?.data?.message || 'Could not mark episode as watched.' });
    } finally {
      setBusyId(null);
    }
  };

  const scrollTrack = (direction) => {
    const track = trackRef.current;
    if (!track) return;
    const distance = Math.max(300, track.clientWidth * 0.75);
    track.scrollBy({ left: direction * distance, behavior: 'smooth' });
  };

  if (!userId || items.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Play className="h-5 w-5 fill-accent text-accent" />
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-dark-on-surface">
            Continue
          </h2>
        </div>
      </div>

      <div className="group/row relative">
        <button
          type="button"
          onClick={() => scrollTrack(-1)}
          aria-label="Scroll Continue Watching left"
          className="hidden md:inline-flex opacity-0 group-hover/row:opacity-100 absolute left-2 top-1/2 -translate-y-1/2 z-20 items-center justify-center w-10 h-10 rounded-full glass-control text-dark-on-surface hover:border-accent/60 transition-all"
        >
          <span className="material-symbols-outlined text-[22px]">chevron_left</span>
        </button>

        <button
          type="button"
          onClick={() => scrollTrack(1)}
          aria-label="Scroll Continue Watching right"
          className="hidden md:inline-flex opacity-0 group-hover/row:opacity-100 absolute right-2 top-1/2 -translate-y-1/2 z-20 items-center justify-center w-10 h-10 rounded-full glass-control text-dark-on-surface hover:border-accent/60 transition-all"
        >
          <span className="material-symbols-outlined text-[22px]">chevron_right</span>
        </button>

        <div
          ref={trackRef}
          className="no-scrollbar flex items-stretch gap-4 overflow-x-auto scroll-smooth pb-1"
        >
          {items.map((item) => {
            const next = item.nextEpisode;
            const isBusy = busyId === item.tmdbId;
            const progress =
              item.totalEpisodes > 0
                ? Math.min(100, Math.round((item.watchedCount / item.totalEpisodes) * 100))
                : 0;

            return (
              <div
                key={item.tmdbId}
                className="glass-panel flex w-[275px] sm:w-[300px] shrink-0 flex-col justify-between gap-3 rounded-2xl p-3.5 transition hover:border-accent/50"
              >
                <Link to={`/tv/${item.tmdbId}`} className="group flex items-start gap-3 min-w-0">
                  <div className="h-24 w-16 shrink-0 overflow-hidden rounded-xl border border-dark-outline-variant/40 bg-dark-surface-container-high">
                    {item.poster ? (
                      <img
                        src={item.poster}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-dark-on-surface-variant">
                        <Tv className="h-5 w-5 opacity-60" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <h3 className="truncate text-sm font-bold text-dark-on-surface group-hover:text-accent transition-colors">
                      {item.name}
                    </h3>

                    <p className="text-xs font-mono font-semibold text-accent">
                      Next: S{next.seasonNumber} E{next.episodeNumber}
                    </p>

                    <p className="line-clamp-1 text-xs text-dark-on-surface-variant">
                      {next.name}
                    </p>

                    {item.totalEpisodes > 0 && (
                      <div className="pt-1 space-y-1">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-dark-surface-container-high">
                          <div
                            className="h-full rounded-full bg-accent transition-all duration-300"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <p className="text-[10px] font-mono text-dark-on-surface-variant">
                          {item.watchedCount}/{item.totalEpisodes} eps watched
                        </p>
                      </div>
                    )}
                  </div>
                </Link>

                <button
                  type="button"
                  disabled={Boolean(busyId)}
                  onClick={() => handleMarkNextEpisode(item)}
                  className="glass-pill-accent inline-flex w-full items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold text-accent transition hover:brightness-110 hover:cursor-pointer active:scale-[0.97] disabled:opacity-60"
                >
                  {isBusy ? (
                    <Loader2 className="relative z-10 h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <WatchedCheckMorph checked={false} sizeClass="h-3.5 w-3.5" />
                  )}
                  <span className="relative z-10">
                    {isBusy ? 'Updating...' : `Mark S${next.seasonNumber} E${next.episodeNumber}`}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ContinueWatchingRow;

import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import SeriesProgressBar from './SeriesProgressBar';
import MorphSymbol from './MorphSymbol';

const Card = ({ item, showWatchlist = true, onWatchlistChange }) => {
  const {
    user,
    isInWatchlist,
    isTogglingWatchlist,
    toggleWatchlist,
    addWatchlistItem,
    getSeriesProgress,
  } = useAuth();
  const { showLoginPrompt, showToast } = useToast();

  if (!item) return null;

  const id = item.tmdbId || item.id;
  const mediaType = item.mediaType || 'movie';
  const typeLabel = mediaType === 'tv' ? 'Series' : 'Movie';
  const rating = item.rating ?? item.tmdbRating ?? 0;
  const formattedRating = rating > 0 ? Number(rating).toFixed(1) : null;

  const contextProgress = user && mediaType === 'tv' ? getSeriesProgress(id) : null;
  const itemWatchedCount = item.watchedEpisodes?.length || 0;
  const seriesProgress =
    mediaType === 'tv'
      ? itemWatchedCount > 0
        ? {
            watchedCount: itemWatchedCount,
            totalEpisodes: item.totalEpisodes || contextProgress?.totalEpisodes || 0,
            isCompleted: Boolean(item.isCompleted || contextProgress?.isCompleted),
          }
        : contextProgress
      : null;

  const isSaved = Boolean(user && isInWatchlist(mediaType, id));
  const isToggling = isTogglingWatchlist(mediaType, id);

  const handleWatchlistClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      showLoginPrompt();
      return;
    }
    try {
      const saved = await toggleWatchlist(mediaType, id);
      if (onWatchlistChange) {
        onWatchlistChange({ mediaType, id, saved, item });
      } else if (saved) {
        showToast({ message: `Added "${item.name}" to your watchlist.` });
      } else {
        showToast({
          message: `Removed "${item.name}" from your watchlist.`,
          actionLabel: 'Undo',
          icon: 'undo',
          durationMs: 5000,
          onAction: async () => {
            await addWatchlistItem(mediaType, id);
            showToast({ message: `Restored "${item.name}" to your watchlist.` });
          },
        });
      }
    } catch {
      showToast({ message: 'Could not update watchlist.', icon: 'error' });
    }
  };

  return (
    <Link
      to={`/${mediaType}/${id}`}
      className="group block w-full focus-visible:outline-none"
    >
      {/* Poster Container (clipped boundary; only image zooms on hover) */}
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl bg-dark-surface-container border border-dark-outline-variant/40 group-focus-visible:ring-2 group-focus-visible:ring-accent">
        {item.poster ? (
          <img
            src={item.poster}
            alt={item.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 ease-out sm:group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-dark-surface-container-high text-dark-on-surface-variant p-3 text-center">
            <span className="material-symbols-outlined text-[32px] opacity-60" aria-hidden="true">
              movie
            </span>
            <span className="text-xs line-clamp-2">{item.name}</span>
          </div>
        )}

        {/* Movie / Series tablet at top-left */}
        <span className="absolute top-2.5 left-2.5 z-10 px-2.5 py-0.5 rounded-md bg-black/80 border border-white/15 text-[11px] font-medium text-white">
          {typeLabel}
        </span>

        {/* Add to Watchlist button at top-right */}
        {showWatchlist && (
          <button
            type="button"
            disabled={isToggling}
            onClick={handleWatchlistClick}
            aria-label={isSaved ? 'Remove from Watchlist' : 'Add to Watchlist'}
            title={isSaved ? 'In Watchlist' : 'Add to Watchlist'}
            className={`absolute hover:cursor-pointer top-2.5 right-2.5 z-10 inline-flex items-center justify-center w-8 h-8 rounded-full border transition-all active:scale-90 ${
              isSaved
                ? 'glass-tick-active text-[#17122b] opacity-100'
                : 'glass-hero-icon text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100'
            }`}
          >
            <MorphSymbol variant="bookmark" active={isSaved} sizeClass="w-4 h-4" />
          </button>
        )}

        {/* Optional rank pill (for Top 250 grid) */}
        {item.rank !== undefined && (
          <span className="absolute bottom-3 left-2.5 z-10 px-2 py-0.5 rounded-md bg-accent/90 text-[#17122b] text-[11px] font-bold font-mono">
            #{item.rank}
          </span>
        )}

        {/* Slim bottom progress bar for tracked series */}
        <SeriesProgressBar progress={seriesProgress} />
      </div>

      {/* Bottom Info */}
      <div className="mt-2.5 space-y-0.5 px-0.5">
        <h3 className="font-semibold text-sm sm:text-[15px] text-dark-on-surface line-clamp-1 group-hover:text-accent transition-colors">
          {item.name}
        </h3>
        <div className="flex items-center gap-1.5 text-xs text-dark-on-surface-variant font-mono tabular-nums">
          <span>{item.year || 'N/A'}</span>
          {formattedRating && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-dark-on-surface font-medium leading-none">
                <span
                  className="material-symbols-outlined text-[12px] text-rating"
                  style={{ fontSize: '12px', fontVariationSettings: "'FILL' 1, 'opsz' 20" }}
                  aria-hidden="true"
                >
                  star
                </span>
                {formattedRating}
              </span>
            </>
          )}
        </div>
      </div>
    </Link>
  );
};

export default Card;

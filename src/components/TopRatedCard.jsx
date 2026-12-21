import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import SeriesProgressBar from './SeriesProgressBar';

const TopRatedCard = ({ item, rank }) => {
  const { user, getSeriesProgress } = useAuth();

  if (!item) return null;

  const id = item.tmdbId || item.id;
  const mediaType = item.mediaType || 'movie';
  const typeLabel = mediaType === 'tv' ? 'Series' : 'Movie';
  const displayRank = rank ?? item.rank ?? 1;
  const rating = item.rating ?? item.tmdbRating ?? 0;
  const formattedRating = rating > 0 ? Number(rating).toFixed(1) : null;
  const isTwoDigits = Number(displayRank) >= 10;
  const seriesProgress = user && mediaType === 'tv' ? getSeriesProgress(id) : null;

  return (
    <Link
      to={`/${mediaType}/${id}`}
      className="group relative flex items-end shrink-0 focus-visible:outline-none"
    >
      {/* Giant outlined rank number tucked behind the poster */}
      <span
        aria-hidden="true"
        style={{
          WebkitTextStroke: '2.5px var(--color-dark-outline)',
          color: 'var(--color-dark-background)',
        }}
        className={`relative z-0 select-none font-black leading-[0.76] pb-11 transition-transform duration-300 group-hover:scale-105 ${
          isTwoDigits
            ? 'text-[96px] sm:text-[116px] tracking-[-0.1em] -mr-5 sm:-mr-6'
            : 'text-[124px] sm:text-[148px] tracking-tighter -mr-4 sm:-mr-5'
        }`}
      >
        {displayRank}
      </span>

      {/* Poster + bottom info */}
      <div className="relative z-10 w-[132px] sm:w-[156px]">
        <div className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl bg-dark-surface-container border border-dark-outline-variant/40 group-focus-visible:ring-2 group-focus-visible:ring-accent shadow-lg">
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
              <span className="material-symbols-outlined text-[30px] opacity-60" aria-hidden="true">
                movie
              </span>
              <span className="text-xs line-clamp-2">{item.name}</span>
            </div>
          )}

          {/* Movie / Series tablet */}
          <span className="absolute top-2.5 left-2.5 z-10 px-2.5 py-0.5 rounded-md bg-black/80 border border-white/15 text-[11px] font-medium text-white">
            {typeLabel}
          </span>

          {/* Slim bottom progress bar for tracked series */}
          <SeriesProgressBar progress={seriesProgress} />
        </div>

        {/* Bottom Info */}
        <div className="mt-2.5 space-y-0.5 px-0.5">
          <h3 className="font-semibold text-sm text-dark-on-surface line-clamp-1 group-hover:text-accent transition-colors">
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
      </div>
    </Link>
  );
};

export default TopRatedCard;

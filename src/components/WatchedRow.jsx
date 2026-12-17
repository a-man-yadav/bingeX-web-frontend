import { useRef } from 'react';
import { Link } from 'react-router-dom';
import Card from './Card';

const WatchedRow = ({
  title,
  items = [],
  loading = false,
  seeAllTo = '',
  emptyMessage = 'Nothing watched here yet.',
  showEpisodeCount = false,
}) => {
  const trackRef = useRef(null);

  const scrollTrack = (direction) => {
    const track = trackRef.current;
    if (!track) return;
    const distance = Math.max(300, track.clientWidth * 0.75);
    track.scrollBy({ left: direction * distance, behavior: 'smooth' });
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-dark-on-surface">
          {title}
        </h2>
        {seeAllTo && items.length > 0 && (
          <Link
            to={seeAllTo}
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-accent hover:opacity-80 transition-opacity shrink-0"
          >
            See All
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              arrow_forward
            </span>
          </Link>
        )}
      </div>

      {loading ? (
        <div className="flex gap-4 overflow-hidden">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="w-[148px] sm:w-[172px] shrink-0 aspect-[2/3] rounded-2xl bg-dark-surface-container border border-dark-outline-variant/25 animate-pulse"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="glass-panel flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl p-6">
          <p className="text-sm text-dark-on-surface-variant">{emptyMessage}</p>
          <Link
            to="/"
            className="rounded-full bg-accent px-5 py-2 text-xs font-semibold text-[#17122b] transition hover:opacity-90 shrink-0"
          >
            Explore Titles
          </Link>
        </div>
      ) : (
        <div className="group/row relative">
          <button
            type="button"
            onClick={() => scrollTrack(-1)}
            aria-label={`Scroll ${title} left`}
            className="hidden md:inline-flex opacity-0 group-hover/row:opacity-100 absolute left-2 top-[38%] -translate-y-1/2 z-20 items-center justify-center w-10 h-10 rounded-full glass-control text-dark-on-surface hover:border-accent/60 transition-all"
          >
            <span className="material-symbols-outlined text-[22px]">chevron_left</span>
          </button>

          <button
            type="button"
            onClick={() => scrollTrack(1)}
            aria-label={`Scroll ${title} right`}
            className="hidden md:inline-flex opacity-0 group-hover/row:opacity-100 absolute right-2 top-[38%] -translate-y-1/2 z-20 items-center justify-center w-10 h-10 rounded-full glass-control text-dark-on-surface hover:border-accent/60 transition-all"
          >
            <span className="material-symbols-outlined text-[22px]">chevron_right</span>
          </button>

          <div
            ref={trackRef}
            className="no-scrollbar flex items-stretch gap-4 overflow-x-auto scroll-smooth pb-1"
          >
            {items.map((item) => {
              const epCount = item.watchedEpisodes?.length || 0;
              return (
                <div key={`${item.mediaType}:${item.tmdbId}`} className="w-[148px] sm:w-[172px] shrink-0">
                  <Card item={item} />
                  {showEpisodeCount && (
                    <p className="mt-1 px-0.5 text-[11px] font-medium text-accent">
                      {item.isCompleted
                        ? 'Completed'
                        : `${epCount} ${epCount === 1 ? 'episode' : 'episodes'} watched`}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};

export default WatchedRow;

import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import Card from './Card';
import TopRatedCard from './TopRatedCard';

const shuffleAndSlice = (items, limit) => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, limit);
};

const MediaRow = ({
  title,
  endpoint,
  params = {},
  limit = 15,
  ranked = false,
  randomize = false,
  lazy = false,
  seeAllTo = '',
  seeAllLabel = 'See All 250',
}) => {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [shouldLoad, setShouldLoad] = useState(!lazy);
  const [reloadTick, setReloadTick] = useState(0);

  const serializedParams = JSON.stringify(params);

  // Lazy load when scrolled near viewport
  useEffect(() => {
    if (shouldLoad || !sectionRef.current) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: '260px' }
    );

    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, [shouldLoad]);

  useEffect(() => {
    if (!shouldLoad) return undefined;
    let active = true;

    (async () => {
      try {
        const parsedParams = JSON.parse(serializedParams);
        const randomPage = randomize ? Math.floor(Math.random() * 2) + 1 : parsedParams.page;
        const queryParams = randomize ? { ...parsedParams, page: randomPage } : parsedParams;

        let { data } = await api.get(endpoint, { params: queryParams });
        if (!active) return;

        let raw = data.results || [];
        if (randomize && randomPage > 1 && raw.length < limit) {
          ({ data } = await api.get(endpoint, { params: { ...parsedParams, page: 1 } }));
          if (!active) return;
          raw = data.results || [];
        }

        const finalItems = randomize ? shuffleAndSlice(raw, limit) : raw.slice(0, limit);
        setItems(finalItems);
        setError('');
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load titles.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [shouldLoad, endpoint, serializedParams, limit, randomize, reloadTick]);

  const handleRetry = () => {
    setLoading(true);
    setError('');
    setReloadTick((t) => t + 1);
  };

  const scrollTrack = (direction) => {
    const track = trackRef.current;
    if (!track) return;
    const distance = Math.max(300, track.clientWidth * 0.75);
    track.scrollBy({ left: direction * distance, behavior: 'smooth' });
  };

  return (
    <section
      ref={sectionRef}
      style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 340px' }}
      className="space-y-4"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-dark-on-surface">
          {title}
        </h2>
        {seeAllTo && (
          <Link
            to={seeAllTo}
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-accent hover:opacity-80 transition-opacity shrink-0"
          >
            {seeAllLabel}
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
      ) : error ? (
        <div className="flex items-center justify-between gap-4 rounded-2xl bg-dark-surface-container border border-dark-outline-variant/30 p-5 text-sm text-dark-on-surface-variant">
          <span>{error}</span>
          <button
            type="button"
            onClick={handleRetry}
            className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-dark-primary text-dark-on-primary hover:opacity-90 transition-opacity shrink-0"
          >
            Retry
          </button>
        </div>
      ) : items.length === 0 ? null : (
        <div className="group/row relative">
          {/* Desktop scroll arrows */}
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
            className={`flex overflow-x-auto pb-2 scroll-smooth no-scrollbar snap-x ${
              ranked ? 'gap-6 sm:gap-8' : 'gap-4'
            }`}
          >
            {items.map((item, idx) =>
              ranked ? (
                <div key={`${item.mediaType}:${item.id}`} className="snap-start shrink-0">
                  <TopRatedCard item={item} rank={item.rank ?? idx + 1} />
                </div>
              ) : (
                <div
                  key={`${item.mediaType}:${item.id}`}
                  className="w-[148px] sm:w-[172px] shrink-0 snap-start"
                >
                  <Card item={item} />
                </div>
              )
            )}

            {seeAllTo && (
              <Link
                to={seeAllTo}
                className="w-[132px] sm:w-[156px] shrink-0 snap-start self-start group/all"
              >
                <div className="flex aspect-[2/3] w-full flex-col items-center justify-center gap-3 rounded-2xl glass-control text-center p-4 hover:border-accent/70 transition-all">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-accent/20 text-accent group-hover/all:scale-110 transition-transform">
                    <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                      arrow_forward
                    </span>
                  </span>
                  <span className="text-sm font-semibold text-dark-on-surface">
                    {seeAllLabel}
                  </span>
                  <span className="text-xs text-dark-on-surface-variant">
                    Explore full ranked list
                  </span>
                </div>
              </Link>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default MediaRow;

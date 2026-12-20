import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';

const AUTO_PLAY_MS = 5500;

const ExploreBanner = ({ items = [], loading = false, error = '', onRetry }) => {
  const navigate = useNavigate();
  const { user, isInWatchlist, isTogglingWatchlist, toggleWatchlist } = useAuth();
  const { showLoginPrompt } = useToast();

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const contentRef = useRef(null);
  const imageRef = useRef(null);
  const slides = items.slice(0, 5);
  const safeIndex = slides.length > 0 ? activeIndex % slides.length : 0;
  const activeSlide = slides[safeIndex];
  const activeKey = activeSlide ? `${activeSlide.mediaType}:${activeSlide.id}` : '';

  // Auto-advance carousel (pauses when tab is hidden)
  useEffect(() => {
    if (slides.length <= 1 || isPaused) return undefined;
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        setActiveIndex((prev) => (prev + 1) % slides.length);
      }
    }, AUTO_PLAY_MS);
    return () => window.clearInterval(timer);
  }, [slides.length, isPaused]);

  // Animate backdrop (right -> left) and text (bottom -> up) together with GSAP
  useLayoutEffect(() => {
    if (!activeSlide) return undefined;

    const tl = gsap.timeline();

    if (imageRef.current) {
      tl.fromTo(
        imageRef.current,
        { xPercent: 18, scale: 1.05, autoAlpha: 0 },
        { xPercent: 0, scale: 1, autoAlpha: 1, duration: 0.65, ease: 'power3.out', overwrite: 'auto' },
        0
      );
    }

    if (contentRef.current) {
      tl.fromTo(
        contentRef.current.children,
        { y: 28, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.5,
          stagger: 0.06,
          ease: 'power3.out',
          overwrite: 'auto',
        },
        0
      );
    }

    return () => tl.kill();
  }, [safeIndex, activeSlide]);

  const handleToggleWatchlist = async () => {
    if (!activeSlide) return;
    if (!user) {
      showLoginPrompt();
      return;
    }
    try {
      await toggleWatchlist(activeSlide.mediaType, activeSlide.id);
    } catch {
      // Keep previous state on failure
    }
  };

  const goPrev = () => {
    if (slides.length === 0) return;
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goNext = () => {
    if (slides.length === 0) return;
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  if (loading) {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-dark-on-surface">
          Discover something great.
        </h1>
        <div className="h-[340px] sm:h-[430px] w-full rounded-3xl bg-dark-surface-container border border-dark-outline-variant/30 animate-pulse" />
      </section>
    );
  }

  if (error || slides.length === 0) {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-dark-on-surface">
          Discover something great.
        </h1>
        <div className="flex flex-col items-start justify-center gap-3 min-h-[260px] rounded-3xl bg-dark-surface-container border border-dark-outline-variant/40 p-6 sm:p-10">
          <p className="text-sm sm:text-base text-dark-on-surface-variant">
            {error || 'No featured titles available right now.'}
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-4 py-2 rounded-full text-sm font-semibold bg-dark-primary text-dark-on-primary hover:opacity-90 transition-opacity"
            >
              Retry
            </button>
          )}
        </div>
      </section>
    );
  }

  const imageSrc = activeSlide.backdropLarge || activeSlide.backdrop || activeSlide.poster;
  const genreText = (activeSlide.genres || [])
    .slice(0, 2)
    .map((g) => g.name)
    .join(' · ');
  const isSaved = Boolean(user && isInWatchlist(activeSlide.mediaType, activeSlide.id));
  const isToggling = isTogglingWatchlist(activeSlide.mediaType, activeSlide.id);

  return (
    <section aria-label="Featured titles" className="space-y-4">
      <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-dark-on-surface">
        Discover something great.
      </h1>

      <div
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className="group relative overflow-hidden rounded-3xl border border-dark-outline-variant/40 bg-[#0E0E13] min-h-[340px] sm:min-h-[430px] flex items-end shadow-2xl"
      >
        {/* Animated backdrop image */}
        {imageSrc && (
          <img
            ref={imageRef}
            key={activeKey}
            src={imageSrc}
            alt={activeSlide.name}
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        )}

        {/* Cinematic dark gradient scrim for readable text in both Dark & Light mode */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0E0E13] via-[#0E0E13]/70 to-[#0E0E13]/15"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0E0E13]/95 via-[#0E0E13]/55 to-transparent"
        />

        {/* Prev / Next arrows */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous featured title"
              className="hidden sm:inline-flex opacity-0 group-hover:opacity-100 absolute left-4 top-1/2 -translate-y-1/2 z-20 items-center justify-center w-10 h-10 rounded-full bg-black/50 backdrop-blur-md border border-white/20 text-white hover:bg-black/75 transition-all"
            >
              <span className="material-symbols-outlined text-[22px]">chevron_left</span>
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next featured title"
              className="hidden sm:inline-flex opacity-0 group-hover:opacity-100 absolute right-4 top-1/2 -translate-y-1/2 z-20 items-center justify-center w-10 h-10 rounded-full bg-black/50 backdrop-blur-md border border-white/20 text-white hover:bg-black/75 transition-all"
            >
              <span className="material-symbols-outlined text-[22px]">chevron_right</span>
            </button>
          </>
        )}

        {/* Slide Content */}
        <div className="relative z-10 w-full flex flex-col sm:flex-row sm:items-end justify-between gap-4 p-6 sm:p-10">
          <div ref={contentRef} className="max-w-2xl space-y-3">
            {/* Meta row */}
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-white/80">
              <span className="px-3 py-0.5 rounded-full bg-[#544D73]/90 border border-accent/40 text-[#E7DFFF] font-medium">
                {activeSlide.badge || `Spotlight #${safeIndex + 1}`}
              </span>
              {activeSlide.year && <span className="font-mono">{activeSlide.year}</span>}
              {genreText && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{genreText}</span>
                </>
              )}
              {activeSlide.rating > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono font-semibold text-white">
                    <span
                      className="material-symbols-outlined text-[16px] text-rating"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                      aria-hidden="true"
                    >
                      star
                    </span>
                    {activeSlide.rating}
                  </span>
                </>
              )}
            </div>

            {/* Title */}
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-white">
              {activeSlide.name}
            </h2>

            {/* Overview */}
            {activeSlide.overview && (
              <p className="text-sm sm:text-base text-white/75 line-clamp-2 leading-relaxed">
                {activeSlide.overview}
              </p>
            )}

            {/* Actions */}
            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate(`/${activeSlide.mediaType}/${activeSlide.id}`)}
                className="inline-flex items-center gap-2 rounded-full bg-[#CAC1ED] text-[#423B60] px-5 py-2.5 text-sm font-semibold hover:opacity-90 active:scale-95 transition-all"
              >
                <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                  info
                </span>
                View Details
              </button>

              <button
                type="button"
                disabled={isToggling}
                onClick={handleToggleWatchlist}
                aria-label={isSaved ? 'Remove from Watchlist' : 'Add to Watchlist'}
                title={isSaved ? 'In Watchlist' : 'Add to Watchlist'}
                className={`inline-flex items-center justify-center w-11 h-11 rounded-full border backdrop-blur-md active:scale-95 transition-all ${
                  isSaved
                    ? 'bg-accent/25 border-accent text-accent'
                    : 'bg-white/10 border-white/25 text-white hover:bg-white/20'
                }`}
              >
                <span
                  className="material-symbols-outlined text-[20px]"
                  style={{ fontVariationSettings: isSaved ? "'FILL' 1" : "'FILL' 0" }}
                  aria-hidden="true"
                >
                  {isSaved ? 'bookmark_added' : 'bookmark_add'}
                </span>
              </button>
            </div>
          </div>

          {/* Slide indicator dots */}
          {slides.length > 1 && (
            <div className="flex items-center gap-1.5 self-start sm:self-end">
              {slides.map((slide, idx) => {
                const isCurrent = idx === safeIndex;
                return (
                  <button
                    key={`${slide.mediaType}:${slide.id}`}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Go to slide ${idx + 1}: ${slide.name}`}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      isCurrent ? 'w-7 bg-accent' : 'w-2 bg-white/35 hover:bg-white/60'
                    }`}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default ExploreBanner;

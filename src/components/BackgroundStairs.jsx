import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import api from '../utils/api';

const BATCH_SIZE = 6;
const VISIBLE_DURATION_SEC = 5.5;

const pickRandomBatch = (pool) => {
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, BATCH_SIZE);
};

const BackgroundStairs = () => {
  const containerRef = useRef(null);
  const [posters, setPosters] = useState([]);
  const [currentBatch, setCurrentBatch] = useState([]);
  const [nextBatch, setNextBatch] = useState([]);

  // Fetch cached trending posters once for the stairs backdrop
  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const { data } = await api.get('/tmdb/trending', {
          params: { mediaType: 'all', timeWindow: 'day', page: 1 },
        });
        if (!active) return;

        const urls = (data.results || []).map((item) => item.poster).filter(Boolean);
        if (urls.length >= BATCH_SIZE) {
          setPosters(urls);
          const first = pickRandomBatch(urls);
          setCurrentBatch(first);
          setNextBatch(pickRandomBatch(urls));
        }
      } catch {
        // Fallback gradient backdrop renders cleanly if TMDB is unreachable
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const advanceBatch = useCallback(
    (completedBatch) => {
      setCurrentBatch(completedBatch);
      setNextBatch(pickRandomBatch(posters));
    },
    [posters]
  );

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container || currentBatch.length === 0 || nextBatch.length === 0) return undefined;

    const incoming = container.querySelectorAll('.stairs-next');
    if (incoming.length === 0) return undefined;

    const tl = gsap.timeline({
      onComplete: () => advanceBatch(nextBatch),
    });

    tl.set(incoming, { yPercent: -100, autoAlpha: 0 });
    tl.to({}, { duration: VISIBLE_DURATION_SEC });
    tl.to(incoming, {
      yPercent: 0,
      autoAlpha: 1,
      duration: 1.15,
      ease: 'power3.out',
      stagger: {
        each: 0.14,
        from: 'end',
      },
    });

    return () => tl.kill();
  }, [currentBatch, nextBatch, advanceBatch]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 h-screen w-full overflow-hidden pointer-events-none bg-[#0E0E13]"
    >
      {/* Ambient fallback glow when no posters loaded */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(156,139,253,0.28),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(84,77,115,0.35),_transparent_55%)]" />

      {/* Current stair columns */}
      {currentBatch.map((src, i) => (
        <div
          key={`cur-${i}`}
          className="stairs-current absolute top-0 h-full bg-cover bg-center"
          style={{
            left: `${(100 / BATCH_SIZE) * i}%`,
            width: `${100 / BATCH_SIZE}%`,
            backgroundImage: `url(${src})`,
          }}
        />
      ))}

      {/* Incoming stair columns */}
      {nextBatch.map((src, i) => (
        <div
          key={`next-${i}`}
          className="stairs-next absolute top-0 h-full bg-cover bg-center will-change-transform"
          style={{
            left: `${(100 / BATCH_SIZE) * i}%`,
            width: `${100 / BATCH_SIZE}%`,
            backgroundImage: `url(${src})`,
          }}
        />
      ))}

      {/* Dark frosted scrim so glass auth forms always stay crisp and legible */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0E0E13]/70 via-[#0E0E13]/75 to-[#0E0E13]/88" />
    </div>
  );
};

export default BackgroundStairs;

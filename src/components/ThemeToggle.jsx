import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';

const THUMB_TRAVEL_PX = 26;

const SUN_RAYS = [
  { x1: 12, y1: 2.2, x2: 12, y2: 4.1 },
  { x1: 12, y1: 19.9, x2: 12, y2: 21.8 },
  { x1: 5.07, y1: 5.07, x2: 6.42, y2: 6.42 },
  { x1: 17.58, y1: 17.58, x2: 18.93, y2: 18.93 },
  { x1: 2.2, y1: 12, x2: 4.1, y2: 12 },
  { x1: 19.9, y1: 12, x2: 21.8, y2: 12 },
  { x1: 5.07, y1: 18.93, x2: 6.42, y2: 17.58 },
  { x1: 17.58, y1: 6.42, x2: 18.93, y2: 5.07 },
];

const ThemeToggle = () => {
  const eclipseGradId = useId();
  const [theme, setTheme] = useState(() => localStorage.getItem('bingex-theme') || 'dark');

  const thumbRef = useRef(null);
  const sunRef = useRef(null);
  const moonRef = useRef(null);
  const eclipseRef = useRef(null);
  const trackSunRef = useRef(null);
  const trackMoonRef = useRef(null);
  const hasMountedRef = useRef(false);
  const timelineRef = useRef(null);

  const isLight = theme === 'light';

  useEffect(() => {
    document.documentElement.classList.toggle('light', isLight);
    localStorage.setItem('bingex-theme', theme);
  }, [isLight, theme]);

  useLayoutEffect(() => {
    const thumb = thumbRef.current;
    const sun = sunRef.current;
    const moon = moonRef.current;
    const eclipse = eclipseRef.current;
    const trackSun = trackSunRef.current;
    const trackMoon = trackMoonRef.current;

    if (!thumb || !sun || !moon || !eclipse || !trackSun || !trackMoon) return;

    timelineRef.current?.kill();

    const targetX = isLight ? 0 : THUMB_TRAVEL_PX;

    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      gsap.set(thumb, { x: targetX, scaleX: 1, scaleY: 1, force3D: true });
      gsap.set(sun, { autoAlpha: isLight ? 1 : 0, scale: isLight ? 1 : 0.55, rotation: 0 });
      gsap.set(moon, { autoAlpha: isLight ? 0 : 1, scale: isLight ? 0.55 : 1, rotation: 0 });
      gsap.set(eclipse, { autoAlpha: 0, scale: 0.72 });
      gsap.set(trackSun, { autoAlpha: isLight ? 0 : 0.48, scale: isLight ? 0.8 : 1 });
      gsap.set(trackMoon, { autoAlpha: isLight ? 0.2 : 0, scale: isLight ? 1 : 0.8 });
      return undefined;
    }

    const tl = gsap.timeline({ defaults: { force3D: true } });
    timelineRef.current = tl;

    // 1. Glide the liquid-glass thumb across the track with subtle mid-slide stretch
    tl.to(
      thumb,
      {
        x: targetX,
        duration: 0.54,
        ease: 'power3.inOut',
      },
      0
    )
      .to(
        thumb,
        {
          scaleX: 1.09,
          scaleY: 0.94,
          duration: 0.24,
          ease: 'power2.out',
        },
        0
      )
      .to(
        thumb,
        {
          scaleX: 1,
          scaleY: 1,
          duration: 0.3,
          ease: 'back.out(1.7)',
        },
        0.24
      );

    // 2. Fade recessed background track glyphs cleanly
    tl.to(
      trackSun,
      {
        autoAlpha: isLight ? 0 : 0.48,
        scale: isLight ? 0.8 : 1,
        duration: 0.3,
        ease: 'power2.out',
      },
      isLight ? 0 : 0.22
    ).to(
      trackMoon,
      {
        autoAlpha: isLight ? 0.2 : 0,
        scale: isLight ? 1 : 0.8,
        duration: 0.3,
        ease: 'power2.out',
      },
      isLight ? 0.22 : 0
    );

    // 3. Outgoing celestial body shrinks -> Eclipse halo flares at midpoint -> Incoming appears
    const outgoing = isLight ? moon : sun;
    const incoming = isLight ? sun : moon;

    tl.to(
      outgoing,
      {
        autoAlpha: 0,
        scale: 0.5,
        rotation: isLight ? -35 : 45,
        duration: 0.16,
        ease: 'power2.in',
      },
      0
    )
      .fromTo(
        eclipse,
        { autoAlpha: 0, scale: 0.68 },
        { autoAlpha: 1, scale: 1.06, duration: 0.14, ease: 'power2.out' },
        0.13
      )
      .to(
        eclipse,
        { autoAlpha: 0, scale: 0.78, duration: 0.16, ease: 'power2.in' },
        0.27
      )
      .fromTo(
        incoming,
        { autoAlpha: 0, scale: 0.45, rotation: isLight ? -40 : 30 },
        { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.25, ease: 'back.out(1.8)' },
        0.31
      );

    return () => {
      tl.kill();
    };
  }, [isLight]);

  const handleToggle = () => {
    const root = document.documentElement;
    root.classList.add('theme-animating');
    window.setTimeout(() => root.classList.remove('theme-animating'), 560);
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isLight}
      aria-label={`Switch to ${isLight ? 'dark' : 'light'} mode`}
      title={`Switch to ${isLight ? 'dark' : 'light'} mode`}
      onClick={handleToggle}
      style={{
        width: 68,
        height: 36,
        padding: 3,
        background: isLight
          ? 'linear-gradient(155deg, rgba(255,255,255,0.92) 0%, rgba(224,221,234,0.78) 55%, rgba(246,244,252,0.92) 100%)'
          : 'linear-gradient(155deg, rgba(26,26,34,0.94) 0%, rgba(12,12,17,0.96) 55%, rgba(34,33,46,0.9) 100%)',
        border: isLight ? '1px solid rgba(130, 122, 168, 0.35)' : '1px solid rgba(255, 255, 255, 0.2)',
        boxShadow: isLight
          ? 'inset 0 1px 2px rgba(255,255,255,0.95), inset 0 -1px 3px rgba(105,96,148,0.18), 0 4px 12px rgba(32,26,64,0.12)'
          : 'inset 0 1px 1.5px rgba(255,255,255,0.22), inset 0 -1px 3px rgba(0,0,0,0.75), 0 4px 14px rgba(0,0,0,0.45)',
      }}
      className="group relative inline-flex shrink-0 items-center rounded-full cursor-pointer select-none overflow-hidden transition-[background,border-color,box-shadow] duration-300 hover:border-accent/65 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      {/* Subtle track sun glyph (visible on the left in dark mode) */}
      <svg
        ref={trackSunRef}
        viewBox="0 0 24 24"
        className="pointer-events-none absolute left-[10px] top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4.2" />
        {SUN_RAYS.map((ray) => (
          <line key={`track-${ray.x1}-${ray.y1}`} x1={ray.x1} y1={ray.y1} x2={ray.x2} y2={ray.y2} />
        ))}
      </svg>

      {/* Subtle track moon glyph (visible softly on the right in light mode) */}
      <svg
        ref={trackMoonRef}
        viewBox="0 0 24 24"
        className="pointer-events-none absolute right-[10px] top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#3b3654]"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
      </svg>

      {/* Sliding 3D Liquid-Glass Dome Thumb */}
      <span
        ref={thumbRef}
        style={{
          width: 34,
          height: 28,
          background: isLight
            ? 'radial-gradient(circle at 32% 24%, rgba(255,255,255,0.95) 0%, rgba(233,230,242,0.82) 55%, rgba(206,201,222,0.78) 100%)'
            : 'radial-gradient(circle at 30% 22%, rgba(86,82,108,0.48) 0%, rgba(28,28,36,0.86) 52%, rgba(12,12,17,0.94) 100%)',
          boxShadow: isLight
            ? 'inset 0 1.5px 2px rgba(255,255,255,0.98), inset 0 -1.5px 2.5px rgba(94,76,209,0.16), 0 2px 6px rgba(28,24,52,0.22)'
            : 'inset 0 1.5px 2px rgba(255,255,255,0.38), inset 0 -1.5px 2.5px rgba(255,236,195,0.22), 0 3px 8px rgba(0,0,0,0.72)',
          border: isLight
            ? '1px solid rgba(255, 255, 255, 0.9)'
            : '1px solid rgba(255, 255, 255, 0.28)',
        }}
        className="relative z-10 inline-flex items-center justify-center rounded-full overflow-hidden transition-[background,border-color,box-shadow] duration-300"
      >
        {/* Top specular refraction highlight */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1.5 top-[2px] h-[6px] rounded-full bg-gradient-to-b from-white/55 to-transparent"
        />

        {/* Sun (Light Mode) */}
        <svg
          ref={sunRef}
          viewBox="0 0 24 24"
          className="absolute h-4 w-4 text-[#1d1b24]"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4.5" fill="currentColor" stroke="none" />
          {SUN_RAYS.map((ray) => (
            <line key={`sun-${ray.x1}-${ray.y1}`} x1={ray.x1} y1={ray.y1} x2={ray.x2} y2={ray.y2} />
          ))}
        </svg>

        {/* Mid-transition Glowing Eclipse Ring */}
        <svg
          ref={eclipseRef}
          viewBox="0 0 24 24"
          className="absolute h-[18px] w-[18px]"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={eclipseGradId} cx="50%" cy="50%" r="50%">
              <stop offset="55%" stopColor="#09090d" stopOpacity="0.95" />
              <stop offset="82%" stopColor="#FFE9B5" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#FFE9B5" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="12" cy="12" r="8.5" fill={`url(#${eclipseGradId})`} />
          <circle cx="12" cy="12" r="6" fill="#0d0d12" stroke="#FFF2CC" strokeWidth="1.2" />
          <circle cx="16.4" cy="8.2" r="1.15" fill="#FFFDF5" />
        </svg>

        {/* Crescent Moon (Dark Mode) */}
        <svg
          ref={moonRef}
          viewBox="0 0 24 24"
          className="absolute h-3.5 w-3.5 text-[#F8F6FF] drop-shadow-[0_0_6px_rgba(255,255,255,0.45)]"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
        </svg>
      </span>
    </button>
  );
};

export default ThemeToggle;

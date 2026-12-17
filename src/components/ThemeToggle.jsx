import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';

const SUN_RAYS = [
  { x1: 12, y1: 1.5, x2: 12, y2: 3.5 },
  { x1: 12, y1: 20.5, x2: 12, y2: 22.5 },
  { x1: 4.22, y1: 4.22, x2: 5.64, y2: 5.64 },
  { x1: 18.36, y1: 18.36, x2: 19.78, y2: 19.78 },
  { x1: 1.5, y1: 12, x2: 3.5, y2: 12 },
  { x1: 20.5, y1: 12, x2: 22.5, y2: 12 },
  { x1: 4.22, y1: 19.78, x2: 5.64, y2: 18.36 },
  { x1: 18.36, y1: 5.64, x2: 19.78, y2: 4.22 },
];

const ThemeToggle = () => {
  const maskId = useId();
  const [theme, setTheme] = useState(() => localStorage.getItem('bingex-theme') || 'dark');
  const svgRef = useRef(null);
  const coreRef = useRef(null);
  const cutoutRef = useRef(null);
  const rayRefs = useRef([]);
  const hasMountedRef = useRef(false);

  const isLight = theme === 'light';

  useEffect(() => {
    document.documentElement.classList.toggle('light', isLight);
    localStorage.setItem('bingex-theme', theme);
  }, [isLight, theme]);

  useLayoutEffect(() => {
    const svg = svgRef.current;
    const core = coreRef.current;
    const cutout = cutoutRef.current;
    const rays = rayRefs.current.filter(Boolean);
    if (!svg || !core || !cutout) return;

    const animate = hasMountedRef.current;
    hasMountedRef.current = true;

    const dur = animate ? 0.45 : 0;
    const ease = 'back.out(1.7)';

    if (isLight) {
      // Morph into Sun
      gsap.to(svg, { rotation: 90, duration: dur, ease, transformOrigin: '50% 50%', overwrite: 'auto' });
      gsap.to(core, { attr: { r: 5 }, duration: dur, ease: 'power2.out', overwrite: 'auto' });
      gsap.to(cutout, {
        attr: { cx: 28, cy: 2, r: 0 },
        duration: dur * 0.7,
        ease: 'power2.out',
        overwrite: 'auto',
      });
      gsap.to(rays, {
        scale: 1,
        autoAlpha: 1,
        duration: animate ? 0.35 : 0,
        stagger: animate ? 0.025 : 0,
        ease: 'back.out(2)',
        transformOrigin: '12px 12px',
        overwrite: 'auto',
      });
    } else {
      // Morph into Moon
      gsap.to(rays, {
        scale: 0,
        autoAlpha: 0,
        duration: animate ? 0.2 : 0,
        ease: 'power2.in',
        transformOrigin: '12px 12px',
        overwrite: 'auto',
      });
      gsap.to(svg, { rotation: -20, duration: dur, ease, transformOrigin: '50% 50%', overwrite: 'auto' });
      gsap.to(core, { attr: { r: 8 }, duration: dur, ease: 'power2.out', overwrite: 'auto' });
      gsap.to(cutout, {
        attr: { cx: 17.5, cy: 6.5, r: 6.5 },
        duration: dur,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    }
  }, [isLight]);

  const handleToggle = () => {
    const root = document.documentElement;
    root.classList.add('theme-animating');
    window.setTimeout(() => root.classList.remove('theme-animating'), 420);
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={`Switch to ${isLight ? 'dark' : 'light'} mode`}
      className="inline-flex items-center justify-center w-9 h-9 rounded-full text-dark-on-surface hover:border-accent/60 active:scale-95 transition-transform glass-control"
    >
      <svg
        ref={svgRef}
        viewBox="0 0 24 24"
        className="w-[18px] h-[18px] text-dark-on-surface"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <mask id={maskId}>
          <rect x="0" y="0" width="24" height="24" fill="white" />
          <circle ref={cutoutRef} cx="17.5" cy="6.5" r="6.5" fill="black" />
        </mask>
        <circle
          ref={coreRef}
          cx="12"
          cy="12"
          r="8"
          fill="currentColor"
          stroke="none"
          mask={`url(#${maskId})`}
        />
        {SUN_RAYS.map((ray, index) => (
          <line
            key={`${ray.x1}-${ray.y1}`}
            ref={(el) => {
              rayRefs.current[index] = el;
            }}
            x1={ray.x1}
            y1={ray.y1}
            x2={ray.x2}
            y2={ray.y2}
          />
        ))}
      </svg>
    </button>
  );
};

export default ThemeToggle;

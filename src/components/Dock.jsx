import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { NavLink, matchPath, useLocation } from 'react-router-dom';
import gsap from 'gsap';

const DOCK_ITEMS = [
  { label: 'Explore', to: '/', icon: 'explore', end: true },
  { label: 'Watchlist', to: '/watchlist', icon: 'bookmarks' },
  { label: 'Playlists', to: '/playlists', icon: 'video_library' },
  { label: 'Profile', to: '/profile', icon: 'person' },
  { label: 'For You', to: '/for-you', icon: 'auto_awesome' },
];

const Dock = () => {
  const { pathname } = useLocation();
  const containerRef = useRef(null);
  const pillRef = useRef(null);
  const itemRefs = useRef([]);
  const iconRefs = useRef([]);
  const hasMountedRef = useRef(false);

  const activeIndex = DOCK_ITEMS.findIndex((item) =>
    Boolean(matchPath({ path: item.to, end: Boolean(item.end) }, pathname))
  );

  const positionPill = useCallback(
    (animate) => {
      const pillEl = pillRef.current;
      const activeEl = activeIndex >= 0 ? itemRefs.current[activeIndex] : null;
      if (!pillEl) return;

      if (!activeEl) {
        gsap.set(pillEl, { autoAlpha: 0 });
        return;
      }

      const target = {
        x: activeEl.offsetLeft,
        width: activeEl.offsetWidth,
        autoAlpha: 1,
      };

      if (!animate) {
        gsap.set(pillEl, target);
        return;
      }

      gsap.to(pillEl, {
        ...target,
        duration: 0.45,
        ease: 'back.out(1.4)',
        overwrite: 'auto',
      });

      const activeIcon = iconRefs.current[activeIndex];
      if (activeIcon) {
        gsap.fromTo(
          activeIcon,
          { scale: 0.85 },
          { scale: 1, duration: 0.35, ease: 'back.out(2)', overwrite: 'auto' }
        );
      }
    },
    [activeIndex]
  );

  useLayoutEffect(() => {
    positionPill(hasMountedRef.current);
    if (activeIndex >= 0) {
      hasMountedRef.current = true;
    }
  }, [activeIndex, positionPill]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const observer = new ResizeObserver(() => positionPill(false));
    observer.observe(container);
    return () => observer.disconnect();
  }, [positionPill]);

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-1rem)]"
    >
      <div
        ref={containerRef}
        className="relative flex items-center gap-1 sm:gap-2.5 rounded-full px-2 py-1.5 glass-dock"
      >
        <span
          ref={pillRef}
          aria-hidden="true"
          className="pointer-events-none invisible absolute top-1.5 bottom-1.5 left-0 z-0 rounded-full bg-[#9c8bfd]/90 backdrop-blur-md ring-1 ring-white/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_4px_20px_rgba(156,139,253,0.45)]"
        />

        {DOCK_ITEMS.map(({ label, to, icon, end }, index) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            ref={(el) => {
              itemRefs.current[index] = el;
            }}
            className={({ isActive }) =>
              `relative z-10 flex flex-col items-center justify-center gap-0.5 rounded-full px-3.5 sm:px-7 md:px-8 py-1.5 sm:py-2 min-w-[60px] sm:min-w-[88px] transition-colors duration-200 select-none ${
                isActive
                  ? 'text-[#17122b]'
                  : 'text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-on-surface/[0.06]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  ref={(el) => {
                    iconRefs.current[index] = el;
                  }}
                  className={`material-symbols-outlined text-[20px] sm:text-[22px] transition-colors duration-200 ${
                    isActive ? 'text-[#17122b]' : 'text-current'
                  }`}
                  style={{
                    fontVariationSettings: isActive
                      ? "'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 24"
                      : "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24",
                  }}
                  aria-hidden="true"
                >
                  {icon}
                </span>
                <span
                  className={`text-[11px] sm:text-xs leading-tight whitespace-nowrap ${
                    isActive ? 'font-bold text-[#17122b]' : 'font-medium'
                  }`}
                >
                  {label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
};

export default Dock;

import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';

const CHECK_PATH_LEN = 20;

const WatchedCheckMorph = ({ checked = false, sizeClass = 'h-4 w-4' }) => {
  const pathRef = useRef(null);
  const ringRef = useRef(null);
  const flareRef = useRef(null);
  const hasMountedRef = useRef(false);
  const prevCheckedRef = useRef(checked);
  const timelineRef = useRef(null);

  useLayoutEffect(() => {
    const pathEl = pathRef.current;
    const ringEl = ringRef.current;
    const flareEl = flareRef.current;
    if (!pathEl || !ringEl || !flareEl) return;

    const pathLength =
      typeof pathEl.getTotalLength === 'function' ? pathEl.getTotalLength() : CHECK_PATH_LEN;

    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      prevCheckedRef.current = checked;
      gsap.set(pathEl, {
        strokeDasharray: pathLength,
        strokeDashoffset: 0,
        scale: 1,
        autoAlpha: 1,
        rotation: 0,
        transformOrigin: '12px 12px',
      });
      gsap.set([ringEl, flareEl], {
        autoAlpha: 0,
        scale: 0.65,
        transformOrigin: '12px 12px',
      });
      return undefined;
    }

    if (prevCheckedRef.current === checked) return undefined;
    prevCheckedRef.current = checked;

    timelineRef.current?.kill();

    const tl = gsap.timeline({ defaults: { force3D: true } });
    timelineRef.current = tl;

    // Continuous unified motion: outgoing tick -> midpoint eclipse circle -> incoming tick
    tl.to(
      pathEl,
      {
        scale: 0.35,
        autoAlpha: 0,
        rotation: checked ? -18 : 18,
        duration: 0.13,
        ease: 'power2.in',
        transformOrigin: '12px 12px',
      },
      0
    )
      .fromTo(
        [ringEl, flareEl],
        {
          autoAlpha: 0,
          scale: 0.55,
          rotation: -24,
          transformOrigin: '12px 12px',
        },
        {
          autoAlpha: 1,
          scale: 1.08,
          rotation: 0,
          duration: 0.14,
          ease: 'power2.out',
        },
        0.1
      )
      .to(
        [ringEl, flareEl],
        {
          autoAlpha: 0,
          scale: 0.68,
          rotation: 20,
          duration: 0.15,
          ease: 'power2.in',
        },
        0.24
      )
      .fromTo(
        pathEl,
        {
          strokeDasharray: pathLength,
          strokeDashoffset: pathLength,
          scale: 0.68,
          autoAlpha: 0,
          rotation: checked ? 14 : -14,
          transformOrigin: '12px 12px',
        },
        {
          strokeDashoffset: 0,
          scale: 1,
          autoAlpha: 1,
          rotation: 0,
          duration: 0.24,
          ease: 'back.out(1.9)',
        },
        0.25
      );

    return () => {
      tl.kill();
    };
  }, [checked]);

  return (
    <svg
      viewBox="0 0 24 24"
      className={`relative z-10 ${sizeClass}`}
      fill="none"
      aria-hidden="true"
    >
      {/* Midpoint eclipse circle ring */}
      <circle
        ref={ringRef}
        cx="12"
        cy="12"
        r="7.2"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <circle ref={flareRef} cx="17.2" cy="7" r="1.25" fill="currentColor" />

      {/* Tick path */}
      <path
        ref={pathRef}
        d="M5.5 12.6L9.8 16.8L18.5 7.6"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export default WatchedCheckMorph;

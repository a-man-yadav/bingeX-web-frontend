import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';

/**
 * Shared GSAP state-toggle symbol that morphs continuously through a glowing
 * eclipse ring on state transitions (`active` false <-> true):
 * - variant="check"    : Checkmark -> Eclipse Ring -> Checkmark
 * - variant="plus"     : Plus -> Eclipse Ring -> Checkmark
 * - variant="bookmark" : Outline Bookmark -> Eclipse Ring -> Filled Bookmark
 * - variant="heart"    : Outline Heart -> Eclipse Ring -> Filled Heart
 */
const MorphSymbol = ({ active = false, variant = 'check', sizeClass = 'h-4 w-4' }) => {
  const inactiveRef = useRef(null);
  const activeRef = useRef(null);
  const ringRef = useRef(null);
  const flareRef = useRef(null);
  const hasMountedRef = useRef(false);
  const prevActiveRef = useRef(active);
  const timelineRef = useRef(null);

  useLayoutEffect(() => {
    const inactiveEl = inactiveRef.current;
    const activeEl = activeRef.current;
    const ringEl = ringRef.current;
    const flareEl = flareRef.current;
    if (!inactiveEl || !activeEl || !ringEl || !flareEl) return;

    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      prevActiveRef.current = active;
      gsap.set(inactiveEl, {
        autoAlpha: active ? 0 : 1,
        scale: active ? 0.55 : 1,
        rotation: 0,
        transformOrigin: '12px 12px',
      });
      gsap.set(activeEl, {
        autoAlpha: active ? 1 : 0,
        scale: active ? 1 : 0.55,
        rotation: 0,
        transformOrigin: '12px 12px',
      });
      gsap.set([ringEl, flareEl], {
        autoAlpha: 0,
        scale: 0.6,
        transformOrigin: '12px 12px',
      });
      return undefined;
    }

    if (prevActiveRef.current === active) return undefined;
    prevActiveRef.current = active;

    timelineRef.current?.kill();

    const tl = gsap.timeline({ defaults: { force3D: true } });
    timelineRef.current = tl;

    const outgoingEl = active ? inactiveEl : activeEl;
    const incomingEl = active ? activeEl : inactiveEl;

    tl.to(
      outgoingEl,
      {
        autoAlpha: 0,
        scale: 0.35,
        rotation: active ? -18 : 18,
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
        incomingEl,
        {
          autoAlpha: 0,
          scale: 0.55,
          rotation: active ? 16 : -16,
          transformOrigin: '12px 12px',
        },
        {
          autoAlpha: 1,
          scale: 1,
          rotation: 0,
          duration: 0.24,
          ease: 'back.out(1.9)',
        },
        0.25
      );

    return () => {
      tl.kill();
    };
  }, [active]);

  const renderGlyphs = () => {
    if (variant === 'plus') {
      return (
        <>
          <g ref={inactiveRef} stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
            <line x1="12" y1="6" x2="12" y2="18" />
            <line x1="6" y1="12" x2="18" y2="12" />
          </g>
          <path
            ref={activeRef}
            d="M5.5 12.6L9.8 16.8L18.5 7.6"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );
    }

    if (variant === 'bookmark') {
      return (
        <>
          <path
            ref={inactiveRef}
            d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            ref={activeRef}
            d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );
    }

    if (variant === 'heart') {
      return (
        <>
          <path
            ref={inactiveRef}
            d="M19.5 12.572l-7.5 7.428-7.5-7.428A5 5 0 1 1 12 6.006a5 5 0 1 1 7.5 6.572z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            ref={activeRef}
            d="M19.5 12.572l-7.5 7.428-7.5-7.428A5 5 0 1 1 12 6.006a5 5 0 1 1 7.5 6.572z"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );
    }

    // Default: 'check'
    return (
      <>
        <path
          ref={inactiveRef}
          d="M5.5 12.6L9.8 16.8L18.5 7.6"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          ref={activeRef}
          d="M5.5 12.6L9.8 16.8L18.5 7.6"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    );
  };

  return (
    <svg
      viewBox="0 0 24 24"
      className={`relative z-10 ${sizeClass}`}
      fill="none"
      aria-hidden="true"
    >
      <circle
        ref={ringRef}
        cx="12"
        cy="12"
        r="7.2"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <circle ref={flareRef} cx="17.2" cy="7" r="1.25" fill="currentColor" />
      {renderGlyphs()}
    </svg>
  );
};

export default MorphSymbol;

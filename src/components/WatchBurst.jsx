const PARTICLES = [
  { tx: '-20px', ty: '-18px', size: '6px', color: '#9D8CFF', delay: '0ms', ring: false },
  { tx: '2px', ty: '-24px', size: '5px', color: '#F5C518', delay: '25ms', ring: true },
  { tx: '20px', ty: '-16px', size: '6px', color: '#34D399', delay: '15ms', ring: false },
  { tx: '23px', ty: '4px', size: '5px', color: '#9D8CFF', delay: '35ms', ring: true },
  { tx: '15px', ty: '21px', size: '6px', color: '#F472B6', delay: '20ms', ring: false },
  { tx: '-4px', ty: '23px', size: '5px', color: '#F5C518', delay: '40ms', ring: false },
  { tx: '-21px', ty: '14px', size: '6px', color: '#34D399', delay: '10ms', ring: true },
  { tx: '-23px', ty: '-2px', size: '4px', color: '#E7DFFF', delay: '30ms', ring: false },
];

const WatchBurst = ({ burstKey = 0 }) => {
  if (!burstKey) return null;

  return (
    <span
      key={burstKey}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-visible"
    >
      <span className="watch-burst-ring" />
      {PARTICLES.map((p, idx) => (
        <span
          key={idx}
          className={p.ring ? 'watch-burst-bubble' : 'watch-burst-sparkle'}
          style={{
            '--tx': p.tx,
            '--ty': p.ty,
            width: p.size,
            height: p.size,
            color: p.color,
            animationDelay: p.delay,
          }}
        />
      ))}
    </span>
  );
};

export default WatchBurst;

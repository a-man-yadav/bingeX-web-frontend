const SeriesProgressBar = ({ progress }) => {
  if (!progress || !progress.watchedCount) return null;

  const { watchedCount, totalEpisodes = 0, isCompleted = false } = progress;
  const pct = isCompleted
    ? 100
    : totalEpisodes > 0
      ? Math.max(4, Math.min(100, Math.round((watchedCount / totalEpisodes) * 100)))
      : 15;

  const label = isCompleted
    ? `Completed (${watchedCount}/${totalEpisodes || watchedCount} eps)`
    : totalEpisodes > 0
      ? `${watchedCount}/${totalEpisodes} episodes (${pct}%)`
      : `${watchedCount} ${watchedCount === 1 ? 'episode' : 'episodes'} watched`;

  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1.5 bg-black/65 backdrop-blur-[2px]"
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      title={label}
    >
      <div
        className={`h-full transition-all duration-300 ${
          isCompleted
            ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]'
            : 'bg-accent shadow-[0_0_8px_rgba(157,140,255,0.8)]'
        }`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
};

export default SeriesProgressBar;

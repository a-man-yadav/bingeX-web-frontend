import { Clock, Film, Hourglass, Tv } from 'lucide-react';

const STAT_CARDS = [
  {
    key: 'moviesWatchedCount',
    label: 'Movies Watched',
    fallback: '0',
    icon: Film,
  },
  {
    key: 'movieWatchTime',
    label: 'Movie Watch Time',
    fallback: '0 min',
    icon: Clock,
  },
  {
    key: 'episodesWatchedCount',
    label: 'Episodes Watched',
    fallback: '0',
    icon: Tv,
  },
  {
    key: 'seriesWatchTime',
    label: 'Series Watch Time',
    fallback: '0 min',
    icon: Hourglass,
  },
];

const Stats = ({ stats, loading = false }) => {
  return (
    <section className="space-y-4">
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-dark-on-surface">
        Your Watch Stats
      </h2>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 rounded-2xl bg-dark-surface-container border border-dark-outline-variant/25 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STAT_CARDS.map((card) => {
            const Icon = card.icon;
            const rawValue = stats?.[card.key];
            const resolved =
              rawValue && typeof rawValue === 'object' ? rawValue.label : rawValue;
            const displayValue =
              resolved !== undefined && resolved !== null && resolved !== ''
                ? resolved
                : card.fallback;

            return (
              <div
                key={card.key}
                className="glass-panel flex items-start justify-between gap-3 rounded-2xl p-5"
              >
                <div className="min-w-0 space-y-1.5">
                  <p className="text-xs font-medium uppercase tracking-wider text-dark-on-surface-variant">
                    {card.label}
                  </p>
                  <p className="text-xl sm:text-2xl font-bold tracking-tight text-dark-on-surface break-words">
                    {displayValue}
                  </p>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent/30 bg-accent/15 text-accent">
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default Stats;

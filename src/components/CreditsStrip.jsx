import { Link } from 'react-router-dom';
import { User } from 'lucide-react';

const CreditsStrip = ({ title, people = [], emptyText }) => {
  if (!people || people.length === 0) {
    if (!emptyText) return null;
    return (
      <section className="space-y-3">
        <h2 className="text-lg sm:text-xl font-bold tracking-tight text-dark-on-surface">
          {title}
        </h2>
        <p className="text-sm text-dark-on-surface-variant">{emptyText}</p>
      </section>
    );
  }

  return (
    <section className="space-y-3.5">
      <h2 className="text-lg sm:text-xl font-bold tracking-tight text-dark-on-surface">
        {title}
      </h2>

      <div className="no-scrollbar flex items-start gap-4 overflow-x-auto pb-2">
        {people.map((person, index) => {
          const subtitle = person.character || person.role || '';
          return (
            <Link
              key={`${person.id}-${subtitle}-${index}`}
              to={`/person/${person.id}`}
              className="group flex w-24 sm:w-28 shrink-0 flex-col items-center text-center focus-visible:outline-none"
            >
              <div className="h-16 w-16 sm:h-18 sm:w-18 overflow-hidden rounded-full border-2 border-dark-outline-variant/50 bg-dark-surface-container-high shadow-md transition-all group-hover:border-accent group-hover:scale-105">
                {person.profile ? (
                  <img
                    src={person.profile}
                    alt={person.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-dark-on-surface-variant">
                    <User className="h-6 w-6 opacity-70" />
                  </div>
                )}
              </div>

              <span className="mt-2 line-clamp-2 text-xs font-semibold leading-snug text-dark-on-surface group-hover:text-accent transition-colors">
                {person.name}
              </span>

              {subtitle && (
                <span className="mt-0.5 line-clamp-2 text-[11px] leading-tight text-dark-on-surface-variant">
                  {subtitle}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </section>
  );
};

export default CreditsStrip;

import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, ExternalLink, MapPin, User } from 'lucide-react';
import api from '../utils/api';
import Card from '../components/Card';

const formatBirthday = (dateValue) => {
  if (!dateValue) return null;
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return dateValue;
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
};

const CreditGridSection = ({ title, items = [] }) => {
  const [expanded, setExpanded] = useState(false);

  if (!items || items.length === 0) return null;

  const visibleItems = expanded ? items : items.slice(0, 10);

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-dark-on-surface">
          {title}{' '}
          <span className="ml-1 text-sm font-mono text-dark-on-surface-variant">
            ({items.length})
          </span>
        </h2>

        {items.length > 10 && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="text-xs sm:text-sm font-semibold text-accent hover:opacity-80"
          >
            {expanded ? 'Show Less' : `View All ${items.length}`}
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
        {visibleItems.map((item) => (
          <Card key={`${item.mediaType}:${item.id}`} item={item} />
        ))}
      </div>
    </section>
  );
};

const PersonDetailInner = ({ id }) => {
  const navigate = useNavigate();

  const [person, setPerson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bioExpanded, setBioExpanded] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const { data } = await api.get(`/tmdb/person/${id}`);
        if (active) {
          setPerson(data);
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load person details.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [id, reloadTick]);

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        <div className="h-9 w-24 rounded-full bg-dark-surface-container animate-pulse" />
        <div className="h-64 w-full rounded-3xl bg-dark-surface-container animate-pulse" />
      </main>
    );
  }

  if (error || !person) {
    return (
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="glass-panel rounded-3xl p-8 text-center space-y-4">
          <p className="text-sm text-dark-on-surface-variant">{error || 'Person not found.'}</p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="glass-control rounded-full px-5 py-2 text-xs font-semibold text-dark-on-surface"
            >
              Go Back
            </button>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setReloadTick((t) => t + 1);
              }}
              className="rounded-full bg-accent px-5 py-2 text-xs font-semibold text-[#17122b]"
            >
              Retry
            </button>
          </div>
        </div>
      </main>
    );
  }

  const birthdayText = formatBirthday(person.birthday);
  const bio = person.biography || '';
  const isLongBio = bio.length > 420;
  const shownBio = isLongBio && !bioExpanded ? `${bio.slice(0, 420)}...` : bio;

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8 space-y-10">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="glass-control inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium text-dark-on-surface-variant transition hover:text-dark-on-surface"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back
      </button>

      <section className="glass-panel flex flex-col sm:flex-row gap-6 sm:gap-8 items-start rounded-3xl p-6 sm:p-8">
        <div className="h-36 w-36 sm:h-44 sm:w-44 shrink-0 mx-auto sm:mx-0 overflow-hidden rounded-full border-2 border-accent/40 bg-dark-surface-container-high shadow-xl">
          {person.profile ? (
            <img
              src={person.profile}
              alt={person.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-dark-on-surface-variant">
              <User className="h-12 w-12 opacity-60" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-4">
          <div className="space-y-1.5">
            {person.knownFor && (
              <span className="inline-block rounded-full border border-accent/35 bg-accent/15 px-3 py-0.5 text-[11px] font-semibold text-accent">
                {person.knownFor}
              </span>
            )}
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-dark-on-surface">
              {person.name}
            </h1>
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-dark-on-surface-variant">
            {birthdayText && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-accent" />
                Born {birthdayText}
              </span>
            )}
            {person.placeOfBirth && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-accent" />
                {person.placeOfBirth}
              </span>
            )}
          </div>

          {(person.wikipediaUrl || person.imdbUrl) && (
            <div className="flex flex-wrap items-center gap-2.5">
              {person.wikipediaUrl && (
                <a
                  href={person.wikipediaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-dark-outline-variant/50 bg-dark-surface-container-high/80 px-3 py-1.5 text-xs font-semibold text-dark-on-surface transition hover:border-accent/60 hover:text-accent"
                  title="Read Wikipedia article"
                >
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-white text-[11px] font-serif font-bold text-black leading-none">
                    W
                  </span>
                  <span>Wikipedia</span>
                  <ExternalLink className="h-3 w-3 opacity-75" />
                </a>
              )}

              {person.imdbUrl && (
                <a
                  href={person.imdbUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#f5c518]/35 bg-[#f5c518]/15 px-3 py-1.5 text-xs font-semibold text-[#f5c518] transition hover:bg-[#f5c518]/25"
                  title="View on IMDb"
                >
                  <span className="rounded bg-[#f5c518] px-1.5 py-0.5 text-[10px] font-black tracking-tight text-black leading-none">
                    IMDb
                  </span>
                  <span>Profile</span>
                  <ExternalLink className="h-3 w-3 opacity-75" />
                </a>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <p className="text-sm leading-relaxed text-dark-on-surface-variant whitespace-pre-line">
              {shownBio || 'No biography available.'}
            </p>
            {isLongBio && (
              <button
                type="button"
                onClick={() => setBioExpanded((prev) => !prev)}
                className="text-xs font-semibold text-accent hover:underline"
              >
                {bioExpanded ? 'Show less' : 'Read full bio'}
              </button>
            )}
          </div>
        </div>
      </section>

      <CreditGridSection title="Acted In" items={person.actedIn} />
      <CreditGridSection title="Directed" items={person.directed} />
    </main>
  );
};

const PersonDetail = () => {
  const { id } = useParams();
  return <PersonDetailInner key={id} id={id} />;
};

export default PersonDetail;

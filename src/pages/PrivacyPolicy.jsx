import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Cookie, Database, Film, Lock, ShieldCheck } from 'lucide-react';

const SECTIONS = [
  {
    icon: Database,
    title: '1. Information We Collect',
    items: [
      'Account details you provide during registration: username, email address, optional bio, and a salted bcrypt hash of your password (passwords are never stored in plain text).',
      'If you choose Google Sign-In, we verify your Google identity token and store your Google account ID, email, and profile picture URL (unless you upload your own).',
      'Optional avatar and banner images you upload are hosted on Cloudinary.',
    ],
  },
  {
    icon: Film,
    title: '2. Watch Activity, Playlists & AI Picks',
    items: [
      'We store your watchlists, watched movies, episode progress, watch-time totals, and custom playlists so your history stays synced across sessions.',
      'Playlists default to Private and are visible only to you unless you set them to Public.',
      'When you use the "For You" assistant, your favorite genres, recent watched titles, and watchlist are used solely to generate tailored movie/series suggestions.',
    ],
  },
  {
    icon: Cookie,
    title: '3. Cookies & Session Security',
    items: [
      'BingeX uses strictly essential httpOnly cookies (authentication token and CSRF protection secret) to keep you signed in and protect state-changing actions.',
      'We do not use third-party advertising trackers, behavioral ad networks, or cross-site tracking pixels.',
    ],
  },
  {
    icon: ShieldCheck,
    title: '4. Third-Party Services & Attribution',
    items: [
      'This product uses the TMDB API for movie, series, episode, and cast metadata, but is not endorsed or certified by TMDB.',
      'OMDb API is used to display IMDb and Rotten Tomatoes ratings, and Wikipedia links are fetched for actor/crew biographies.',
      'Transactional verification and password-reset OTP emails are delivered via Brevo/SMTP with short-lived encrypted codes cached in Redis.',
    ],
  },
  {
    icon: Lock,
    title: '5. Your Controls',
    items: [
      'You can update your username, bio, avatar, and banner anytime from your Profile.',
      'You can remove items from your Watchlist or Watched History, switch playlists between Public and Private, delete playlists, or reset your password (which invalidates all prior sessions).',
    ],
  },
];

const PrivacyPolicy = () => {
  const navigate = useNavigate();

  return (
    <main className="mx-auto  max-w-4xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="glass-tick inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium text-dark-on-surface-variant transition hover:text-dark-on-surface active:scale-95"
        >
          <ArrowLeft className="relative z-10 h-3.5 w-3.5" />
          <span className="relative z-10">Back</span>
        </button>

        <Link
          to="/"
          className="text-xs font-semibold text-accent hover:underline"
        >
          Go to Explore
        </Link>
      </div>

      <section className="glass-panel rounded-3xl p-6 sm:p-9 space-y-4">
        {/* <div className="inline-flex items-center gap-2 rounded-full border border-accent/35 bg-accent/15 px-3 py-1 text-xs font-semibold text-accent">
          <ShieldCheck className="h-3.5 w-3.5" />
          Privacy &amp; Data Notice
        </div> */}

        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-dark-on-surface">
          BingeX Privacy Policy
        </h1>

        <p className="text-sm leading-relaxed text-dark-on-surface-variant">
          Last updated: December 2026. BingeX collects only the data needed to run your watch
          tracker, personalized recommendations, and playlists cleanly and securely.
        </p>
      </section>

      <div className="space-y-4">
        {SECTIONS.map((section) => (
          <section key={section.title} className="glass-panel rounded-3xl p-6 sm:p-7 space-y-3">
            <div className="flex items-center gap-2.5">
              {/* <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-accent/35 bg-accent/15 text-accent">
                <section.icon className="h-4 w-4" />
              </span> */}
              <h2 className="text-base sm:text-lg font-bold text-dark-on-surface">
                {section.title}
              </h2>
            </div>

            <ul className="space-y-2 pl-1 text-xs sm:text-sm leading-relaxed text-dark-on-surface-variant">
              {section.items.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent/80" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
};

export default PrivacyPolicy;

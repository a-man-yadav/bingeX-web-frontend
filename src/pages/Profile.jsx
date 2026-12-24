import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Bookmark, ListVideo } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import ProfileBanner from '../components/ProfileBanner';
import Stats from '../components/Stats';
import WatchedRow from '../components/WatchedRow';
import EditProfileModal from '../components/EditProfileModal';
import ContinueWatchingRow from '../components/ContinueWatchingRow';

const Profile = () => {
  const navigate = useNavigate();
  const { user: authUser, logout, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [editOpen, setEditOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const { data } = await api.get('/user/profile');
        if (active) {
          setProfileData(data);
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load profile details.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [reloadTick]);

  const handleProfileSaved = async (updatedPayload) => {
    setProfileData((prev) => ({
      ...(prev || {}),
      user: updatedPayload.user,
      stats: updatedPayload.stats,
      recentMovies: updatedPayload.recentMovies,
      recentSeries: updatedPayload.recentSeries,
    }));
    await refreshUser();
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      showToast({ message: 'Logged out successfully.' });
      navigate('/');
    } finally {
      setLoggingOut(false);
    }
  };

  const displayUser = profileData?.user || authUser;

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8 space-y-10">
      {error && (
        <div className="glass-panel flex items-center justify-between gap-4 rounded-2xl p-4 text-sm text-rose-300">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setReloadTick((t) => t + 1);
            }}
            className="rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-[#17122b]"
          >
            Retry
          </button>
        </div>
      )}

      <ProfileBanner
        user={displayUser}
        loading={loading && !displayUser}
        onEdit={() => setEditOpen(true)}
        onLogout={handleLogout}
        loggingOut={loggingOut}
      />

      <Stats stats={profileData?.stats} loading={loading} />

      <ContinueWatchingRow onMarked={() => setReloadTick((t) => t + 1)} />

      <WatchedRow
        title="Recently Watched Movies"
        items={profileData?.recentMovies || []}
        loading={loading}
        seeAllTo="/watched/movies"
        emptyMessage="You haven't marked any movies as watched yet."
      />

      <WatchedRow
        title="Recently Watched Series"
        items={profileData?.recentSeries || []}
        loading={loading}
        seeAllTo="/watched/series"
        emptyMessage="You haven't marked any series episodes as watched yet."
        showEpisodeCount
      />

      {/* Quick Shortcuts to Watchlist & Playlists */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link
          to="/watchlist"
          className="group glass-panel flex items-center justify-between gap-4 rounded-3xl p-6 transition hover:border-accent/60"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-accent/35 bg-accent/15 text-accent">
              <Bookmark className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-dark-on-surface group-hover:text-accent transition-colors">
                Your Watchlist
              </h3>
              <p className="mt-0.5 text-xs sm:text-sm text-dark-on-surface-variant">
                Saved movies &amp; series queued for your next binge.
              </p>
            </div>
          </div>
          <ArrowRight className="h-5 w-5 shrink-0 text-dark-on-surface-variant transition-transform group-hover:translate-x-1 group-hover:text-accent" />
        </Link>

        <Link
          to="/playlists"
          className="group glass-panel flex items-center justify-between gap-4 rounded-3xl p-6 transition hover:border-accent/60"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-accent/35 bg-accent/15 text-accent">
              <ListVideo className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-dark-on-surface group-hover:text-accent transition-colors">
                Your Playlists
              </h3>
              <p className="mt-0.5 text-xs sm:text-sm text-dark-on-surface-variant">
                Curated public and private collections you&apos;ve built.
              </p>
            </div>
          </div>
          <ArrowRight className="h-5 w-5 shrink-0 text-dark-on-surface-variant transition-transform group-hover:translate-x-1 group-hover:text-accent" />
        </Link>
      </section>

      {editOpen && displayUser && (
        <EditProfileModal
          user={displayUser}
          onClose={() => setEditOpen(false)}
          onSaved={handleProfileSaved}
        />
      )}

      <footer className="pt-2 pb-4 text-center text-xs text-dark-on-surface-variant">
        <Link to="/privacy" className="font-medium text-accent hover:underline">
          Privacy Policy
        </Link>
        <span className="mx-2 opacity-50" aria-hidden="true">
          ·
        </span>
        <span className="opacity-75">Metadata powered by TMDB &amp; OMDb</span>
      </footer>
    </main>
  );
};

export default Profile;

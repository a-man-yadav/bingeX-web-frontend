import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Dock from './components/Dock';
import BackgroundStairs from './components/BackgroundStairs';
import ErrorBoundary from './components/ErrorBoundary';
import ProtectedRoute from './components/ProtectedRoute';
import Explore from './pages/Explore';

const AuthPortal = lazy(() => import('./components/AuthPortal'));
const Watchlist = lazy(() => import('./pages/Watchlist'));
const YourLists = lazy(() => import('./pages/YourLists'));
const PlaylistDetail = lazy(() => import('./pages/PlaylistDetail'));
const Profile = lazy(() => import('./pages/Profile'));
const AllWatchedMovies = lazy(() => import('./pages/AllWatchedMovies'));
const AllWatchedSeries = lazy(() => import('./pages/AllWatchedSeries'));
const GetSuggestions = lazy(() => import('./pages/GetSuggestions'));
const VerifyOTP = lazy(() => import('./pages/VerifyOTP'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const TopMovies = lazy(() => import('./pages/TopMovies'));
const TopSeries = lazy(() => import('./pages/TopSeries'));
const MediaDetail = lazy(() => import('./pages/MediaDetail'));
const PersonDetail = lazy(() => import('./pages/PersonDetail'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const NotFound = lazy(() => import('./pages/NotFound'));

const AUTH_ROUTES = new Set(['/login', '/signup', '/verify-otp', '/forgot-password']);

const RouteSkeleton = () => (
  <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8 space-y-6">
    <div className="h-48 sm:h-64 w-full rounded-3xl bg-dark-surface-container border border-dark-outline-variant/25 animate-pulse" />
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
      {Array.from({ length: 10 }).map((_, index) => (
        <div
          key={index}
          className="aspect-[2/3] rounded-2xl bg-dark-surface-container border border-dark-outline-variant/25 animate-pulse"
        />
      ))}
    </div>
  </main>
);

const App = () => {
  const { pathname } = useLocation();
  const isAuthPage = AUTH_ROUTES.has(pathname);

  return (
    <div className={`min-h-screen bg-dark-background text-dark-on-background ${isAuthPage ? '' : 'pb-28'}`}>
      {isAuthPage && <BackgroundStairs />}
      {!isAuthPage && <Header />}

      <ErrorBoundary key={isAuthPage ? 'auth' : pathname}>
        <Suspense fallback={<RouteSkeleton />}>
          <Routes>
            <Route path="/" element={<Explore />} />
            <Route path="/explore" element={<Navigate to="/" replace />} />
            <Route
              path="/watchlist"
              element={
                <ProtectedRoute>
                  <Watchlist />
                </ProtectedRoute>
              }
            />
            <Route path="/playlists" element={<YourLists />} />
            <Route path="/playlists/:id" element={<PlaylistDetail />} />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/watched/movies"
              element={
                <ProtectedRoute>
                  <AllWatchedMovies />
                </ProtectedRoute>
              }
            />
            <Route
              path="/watched/series"
              element={
                <ProtectedRoute>
                  <AllWatchedSeries />
                </ProtectedRoute>
              }
            />
            <Route
              path="/for-you"
              element={
                <ProtectedRoute>
                  <GetSuggestions />
                </ProtectedRoute>
              }
            />
            <Route path="/top-movies" element={<TopMovies />} />
            <Route path="/top-series" element={<TopSeries />} />
            <Route path="/movie/:id" element={<MediaDetail mediaType="movie" />} />
            <Route path="/tv/:id" element={<MediaDetail mediaType="tv" />} />
            <Route path="/person/:id" element={<PersonDetail />} />
            <Route path="/login" element={<AuthPortal />} />
            <Route path="/signup" element={<AuthPortal />} />
            <Route path="/verify-otp" element={<VerifyOTP />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>

      {!isAuthPage && <Dock />}
    </div>
  );
};

export default App;

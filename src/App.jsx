import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Dock from './components/Dock';
import BackgroundStairs from './components/BackgroundStairs';
import AuthPortal from './components/AuthPortal';
import ProtectedRoute from './components/ProtectedRoute';
import Explore from './pages/Explore';
import Watchlist from './pages/Watchlist';
import YourLists from './pages/YourLists';
import PlaylistDetail from './pages/PlaylistDetail';
import Profile from './pages/Profile';
import AllWatchedMovies from './pages/AllWatchedMovies';
import AllWatchedSeries from './pages/AllWatchedSeries';
import GetSuggestions from './pages/GetSuggestions';
import VerifyOTP from './pages/VerifyOTP';
import ForgotPassword from './pages/ForgotPassword';
import TopMovies from './pages/TopMovies';
import TopSeries from './pages/TopSeries';
import MediaDetail from './pages/MediaDetail';
import PersonDetail from './pages/PersonDetail';

const AUTH_ROUTES = new Set(['/login', '/signup', '/verify-otp', '/forgot-password']);

const App = () => {
  const { pathname } = useLocation();
  const isAuthPage = AUTH_ROUTES.has(pathname);

  return (
    <div className={`min-h-screen bg-dark-background text-dark-on-background ${isAuthPage ? '' : 'pb-28'}`}>
      {isAuthPage && <BackgroundStairs />}
      {!isAuthPage && <Header />}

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
      </Routes>

      {!isAuthPage && <Dock />}
    </div>
  );
};

export default App;

import { useCallback, useEffect, useState } from 'react';
import api from '../utils/api';
import { AuthContext } from './useAuth';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [watchlistKeys, setWatchlistKeys] = useState(() => new Set());
  const [togglingKeys, setTogglingKeys] = useState(() => new Set());

  const loadWatchlistKeys = useCallback(async () => {
    try {
      const { data } = await api.get('/watchlist/ids');
      setWatchlistKeys(new Set(data.keys || []));
    } catch {
      setWatchlistKeys(new Set());
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      const nextUser = data.user || null;
      setUser(nextUser);
      if (nextUser) {
        await loadWatchlistKeys();
      } else {
        setWatchlistKeys(new Set());
      }
      return nextUser;
    } catch {
      setUser(null);
      setWatchlistKeys(new Set());
      return null;
    } finally {
      setLoading(false);
    }
  }, [loadWatchlistKeys]);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const { data } = await api.get('/auth/me');
        const nextUser = data.user || null;
        if (!active) return;
        setUser(nextUser);
        if (nextUser) {
          try {
            const wl = await api.get('/watchlist/ids');
            if (active) setWatchlistKeys(new Set(wl.data.keys || []));
          } catch {
            if (active) setWatchlistKeys(new Set());
          }
        }
      } catch {
        if (active) {
          setUser(null);
          setWatchlistKeys(new Set());
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
      setWatchlistKeys(new Set());
    }
  }, []);

  const isInWatchlist = useCallback(
    (mediaType, tmdbId) => watchlistKeys.has(`${mediaType}:${tmdbId}`),
    [watchlistKeys]
  );

  const isTogglingWatchlist = useCallback(
    (mediaType, tmdbId) => togglingKeys.has(`${mediaType}:${tmdbId}`),
    [togglingKeys]
  );

  const addWatchlistItem = useCallback(async (mediaType, tmdbId) => {
    const key = `${mediaType}:${tmdbId}`;
    setTogglingKeys((prev) => new Set(prev).add(key));
    try {
      await api.post(`/watchlist/${mediaType}/${tmdbId}`);
      setWatchlistKeys((prev) => new Set(prev).add(key));
      return true;
    } finally {
      setTogglingKeys((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  }, []);

  const removeWatchlistItem = useCallback(async (mediaType, tmdbId) => {
    const key = `${mediaType}:${tmdbId}`;
    setTogglingKeys((prev) => new Set(prev).add(key));
    try {
      await api.delete(`/watchlist/${mediaType}/${tmdbId}`);
      setWatchlistKeys((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
      return false;
    } finally {
      setTogglingKeys((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  }, []);

  const toggleWatchlist = useCallback(
    async (mediaType, tmdbId) => {
      const key = `${mediaType}:${tmdbId}`;
      if (watchlistKeys.has(key)) {
        return removeWatchlistItem(mediaType, tmdbId);
      }
      return addWatchlistItem(mediaType, tmdbId);
    },
    [watchlistKeys, addWatchlistItem, removeWatchlistItem]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        refreshUser,
        logout,
        isInWatchlist,
        isTogglingWatchlist,
        toggleWatchlist,
        addWatchlistItem,
        removeWatchlistItem,
        refreshWatchlistKeys: loadWatchlistKeys,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

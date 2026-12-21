import { useCallback, useEffect, useState } from 'react';
import api from '../utils/api';
import { AuthContext } from './useAuth';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [watchlistKeys, setWatchlistKeys] = useState(() => new Set());
  const [seriesProgress, setSeriesProgress] = useState({});
  const [togglingKeys, setTogglingKeys] = useState(() => new Set());

  const loadWatchlistKeys = useCallback(async () => {
    try {
      const { data } = await api.get('/watchlist/ids');
      setWatchlistKeys(new Set(data.keys || []));
    } catch {
      setWatchlistKeys(new Set());
    }
  }, []);

  const loadSeriesProgress = useCallback(async () => {
    try {
      const { data } = await api.get('/watched/progress');
      setSeriesProgress(data.progress || {});
    } catch {
      setSeriesProgress({});
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      const nextUser = data.user || null;
      setUser(nextUser);
      if (nextUser) {
        await Promise.all([loadWatchlistKeys(), loadSeriesProgress()]);
      } else {
        setWatchlistKeys(new Set());
        setSeriesProgress({});
      }
      return nextUser;
    } catch {
      setUser(null);
      setWatchlistKeys(new Set());
      setSeriesProgress({});
      return null;
    } finally {
      setLoading(false);
    }
  }, [loadWatchlistKeys, loadSeriesProgress]);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const { data } = await api.get('/auth/me');
        const nextUser = data.user || null;
        if (!active) return;
        setUser(nextUser);
        if (nextUser) {
          const [wlRes, progressRes] = await Promise.allSettled([
            api.get('/watchlist/ids'),
            api.get('/watched/progress'),
          ]);
          if (!active) return;
          setWatchlistKeys(
            wlRes.status === 'fulfilled' ? new Set(wlRes.value.data.keys || []) : new Set()
          );
          setSeriesProgress(
            progressRes.status === 'fulfilled' ? progressRes.value.data.progress || {} : {}
          );
        } else {
          setWatchlistKeys(new Set());
          setSeriesProgress({});
        }
      } catch {
        if (active) {
          setUser(null);
          setWatchlistKeys(new Set());
          setSeriesProgress({});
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
      setSeriesProgress({});
    }
  }, []);

  const getSeriesProgress = useCallback(
    (tmdbId) => seriesProgress[String(tmdbId)] || null,
    [seriesProgress]
  );

  const updateSeriesProgress = useCallback((tmdbId, watchedDoc, fallbackTotalEpisodes = 0) => {
    const key = String(tmdbId);
    const watchedCount = watchedDoc?.watchedEpisodes?.length || 0;
    setSeriesProgress((prev) => {
      if (!watchedDoc || watchedCount === 0) {
        if (!prev[key]) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      }
      const totalEpisodes =
        Number(watchedDoc.totalEpisodes) ||
        Number(fallbackTotalEpisodes) ||
        prev[key]?.totalEpisodes ||
        0;
      const isCompleted =
        Boolean(watchedDoc.isCompleted) ||
        (totalEpisodes > 0 && watchedCount >= totalEpisodes);
      return {
        ...prev,
        [key]: { watchedCount, totalEpisodes, isCompleted },
      };
    });
  }, []);

  const removeSeriesProgress = useCallback((tmdbId) => {
    const key = String(tmdbId);
    setSeriesProgress((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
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
        getSeriesProgress,
        updateSeriesProgress,
        removeSeriesProgress,
        refreshSeriesProgress: loadSeriesProgress,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

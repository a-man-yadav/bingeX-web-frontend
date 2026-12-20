import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

export const useUrlPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawPage = searchParams.get('page');

  const isInvalidPage =
    rawPage !== null && (!/^\d+$/.test(rawPage.trim()) || Number(rawPage.trim()) < 1);

  const page = rawPage === null || isInvalidPage ? 1 : Number(rawPage.trim());

  const setUrlPage = useCallback(
    (nextPage, extraUpdater) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (extraUpdater) extraUpdater(next);
          if (!nextPage || nextPage <= 1) {
            next.delete('page');
          } else {
            next.set('page', String(nextPage));
          }
          return next;
        },
        { replace: false }
      );
    },
    [setSearchParams]
  );

  return {
    page,
    rawPage,
    isInvalidPage,
    setUrlPage,
    searchParams,
    setSearchParams,
  };
};

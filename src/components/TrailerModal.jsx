import { useEffect } from 'react';
import { X } from 'lucide-react';

const TrailerModal = ({ trailer, title, onClose }) => {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!trailer?.key) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 py-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${title} trailer`}
        className="glass-panel w-full max-w-4xl overflow-hidden rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-dark-outline-variant/30">
          <div className="min-w-0">
            <h3 className="truncate text-sm sm:text-base font-bold text-dark-on-surface">
              {title}
            </h3>
            {trailer.name && (
              <p className="truncate text-xs text-dark-on-surface-variant">{trailer.name}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close trailer"
            className="glass-control inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-dark-on-surface-variant hover:text-dark-on-surface"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative aspect-video w-full bg-black">
          <iframe
            src={`https://www.youtube.com/embed/${trailer.key}?autoplay=1&rel=0`}
            title={trailer.name || title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        </div>
      </div>
    </div>
  );
};

export default TrailerModal;

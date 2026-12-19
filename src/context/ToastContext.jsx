import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ToastContext } from './useToast';

const TOAST_DURATION_MS = 4000;

export const ToastProvider = ({ children }) => {
  const navigate = useNavigate();
  const [toast, setToast] = useState(null);
  const toastRef = useRef(null);
  const timerRef = useRef(null);

  const dismissToast = useCallback(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    ({ message, actionLabel, actionTo, onAction, icon, durationMs = TOAST_DURATION_MS }) => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }

      setToast({
        id: Date.now(),
        message,
        actionLabel,
        actionTo,
        onAction,
        icon: icon || (actionTo === '/login' ? 'lock' : 'check_circle'),
      });

      timerRef.current = window.setTimeout(() => {
        setToast(null);
        timerRef.current = null;
      }, durationMs);
    },
    []
  );

  const showLoginPrompt = useCallback(() => {
    showToast({
      message: 'You need to login first',
      actionLabel: 'Log in',
      actionTo: '/login',
      icon: 'lock',
    });
  }, [showToast]);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    []
  );

  useLayoutEffect(() => {
    if (!toast || !toastRef.current) return;
    gsap.fromTo(
      toastRef.current,
      { y: -14, autoAlpha: 0, scale: 0.96 },
      { y: 0, autoAlpha: 1, scale: 1, duration: 0.3, ease: 'back.out(1.6)', overwrite: 'auto' }
    );
  }, [toast]);

  return (
    <ToastContext.Provider value={{ showToast, showLoginPrompt, dismissToast }}>
      {children}

      {toast && (
        <div
          ref={toastRef}
          role="status"
          aria-live="polite"
          className="fixed top-16 right-4 sm:right-6 z-50 flex items-center gap-3 rounded-2xl px-4 py-3 glass-panel max-w-[calc(100vw-2rem)]"
        >
          <span
            className="material-symbols-outlined text-[20px] text-accent shrink-0"
            aria-hidden="true"
          >
            {toast.icon}
          </span>
          <span className="text-sm font-medium text-dark-on-surface">{toast.message}</span>
          {toast.actionLabel && (toast.actionTo || toast.onAction) && (
            <button
              type="button"
              onClick={async () => {
                const target = toast.actionTo;
                const callback = toast.onAction;
                dismissToast();
                if (callback) {
                  try {
                    await callback();
                  } catch {
                    // Caller handles errors if needed
                  }
                } else if (target) {
                  navigate(target);
                }
              }}
              className="px-3.5 py-1 rounded-full text-xs font-semibold bg-accent text-[#17122b] hover:opacity-90 active:scale-95 transition-all shrink-0"
            >
              {toast.actionLabel}
            </button>
          )}
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="text-dark-on-surface-variant hover:text-dark-on-surface flex items-center shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}
    </ToastContext.Provider>
  );
};

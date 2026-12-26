'use client';

import { CheckCircle2, Info, X, AlertCircle } from 'lucide-react';
import { createContext, ReactNode, useCallback, useContext, useState } from 'react';

interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info';
}

interface ToastContextValue {
  showToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

const ToastContext = createContext<ToastContextValue>({ showToast: () => {} });

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback(
    (message: string, tone: 'success' | 'error' | 'info' = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      setToasts((prev) => [...prev, { id, message, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    [],
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto bg-charcoal text-ivory border border-champagne/60 rounded-[4px] px-4 py-3 shadow-xl flex items-center justify-between gap-3 text-xs"
          >
            <div className="flex items-center gap-2.5">
              {t.tone === 'success' && <CheckCircle2 className="w-4 h-4 text-champagne shrink-0" />}
              {t.tone === 'error' && <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />}
              {t.tone === 'info' && <Info className="w-4 h-4 text-champagne shrink-0" />}
              <span>{t.message}</span>
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              className="text-ivory/60 hover:text-ivory p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

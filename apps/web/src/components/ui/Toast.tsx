'use client';

import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
  duration: number;
}

interface ToastContextType {
  toast: {
    success: (title: string, description?: string) => void;
    error: (title: string, description?: string) => void;
    warning: (title: string, description?: string) => void;
    info: (title: string, description?: string) => void;
  };
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

const variantStyles: Record<
  ToastVariant,
  { container: string; icon: React.ReactNode; iconWrap: string }
> = {
  success: {
    container: 'border-emerald-200 dark:border-emerald-800/80 bg-white dark:bg-slate-900',
    iconWrap: 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400',
    icon: <CheckCircle2 className="w-4 h-4" aria-hidden="true" />,
  },
  error: {
    container: 'border-rose-200 dark:border-rose-800/80 bg-white dark:bg-slate-900',
    iconWrap: 'bg-rose-50 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400',
    icon: <AlertCircle className="w-4 h-4" aria-hidden="true" />,
  },
  warning: {
    container: 'border-amber-200 dark:border-amber-800/80 bg-white dark:bg-slate-900',
    iconWrap: 'bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400',
    icon: <AlertTriangle className="w-4 h-4" aria-hidden="true" />,
  },
  info: {
    container: 'border-blue-200 dark:border-blue-800/80 bg-white dark:bg-slate-900',
    iconWrap: 'bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400',
    icon: <Info className="w-4 h-4" aria-hidden="true" />,
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    const existingTimer = timersRef.current.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const scheduleDismiss = useCallback(
    (id: string, duration: number) => {
      const existingTimer = timersRef.current.get(id);
      if (existingTimer) clearTimeout(existingTimer);
      const timer = setTimeout(() => dismiss(id), duration);
      timersRef.current.set(id, timer);
    },
    [dismiss]
  );

  const pushToast = useCallback(
    (variant: ToastVariant, title: string, description?: string, duration?: number) => {
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const ms = duration ?? (variant === 'error' ? 5000 : 3500);

      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant, duration: ms }]);
      scheduleDismiss(id, ms);
    },
    [scheduleDismiss]
  );

  const pauseTimer = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const toast = useMemo(
    () => ({
      success: (title: string, description?: string) => pushToast('success', title, description),
      error: (title: string, description?: string) => pushToast('error', title, description),
      warning: (title: string, description?: string) => pushToast('warning', title, description),
      info: (title: string, description?: string) => pushToast('info', title, description),
    }),
    [pushToast]
  );

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-relevant="additions"
        className="fixed top-4 left-1/2 -translate-x-1/2 sm:top-auto sm:left-auto sm:translate-x-0 sm:bottom-5 sm:right-5 z-60 flex flex-col gap-2.5 w-[calc(100vw-2rem)] sm:w-full sm:max-w-sm pointer-events-none print:hidden"
      >
        {toasts.map((item) => {
          const style = variantStyles[item.variant];
          return (
            <div
              key={item.id}
              role={item.variant === 'error' ? 'alert' : 'status'}
              onMouseEnter={() => pauseTimer(item.id)}
              onMouseLeave={() => scheduleDismiss(item.id, 1800)}
              className={cn(
                'pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-lg shadow-slate-900/10 animate-in slide-in-from-bottom-2',
                style.container
              )}
            >
              <div className={cn('p-1.5 rounded-lg shrink-0 mt-0.5', style.iconWrap)}>
                {style.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">{item.title}</p>
                {item.description && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {item.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Dismiss notification"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500/40 transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx.toast;
}

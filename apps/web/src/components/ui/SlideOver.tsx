'use client';

import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  acquireScrollLock,
  getFocusableElements,
  isTopOverlay,
  registerEscapeHandler,
} from '@/lib/overlayStack';

export interface SlideOverProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: 'md' | 'lg' | 'xl' | '2xl';
  closeOnBackdropClick?: boolean;
  closeOnEsc?: boolean;
}

const widthMap = {
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
};

export function SlideOver({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  width = 'lg',
  closeOnBackdropClick = true,
  closeOnEsc = true,
}: SlideOverProps) {
  const titleId = useId();
  const descriptionId = useId();
  const overlayIdRef = useRef<symbol | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const previousActiveRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;

    if (!overlayIdRef.current) {
      overlayIdRef.current = Symbol('slideover');
    }
    const overlayId = overlayIdRef.current;

    previousActiveRef.current = document.activeElement as HTMLElement | null;
    const releaseScroll = acquireScrollLock();
    const unregisterEsc = closeOnEsc
      ? registerEscapeHandler(overlayId, () => onCloseRef.current())
      : () => {};

    const rafId = window.requestAnimationFrame(() => {
      const container = panelRef.current;
      if (!container) return;
      if (container.contains(document.activeElement)) return;
      const focusables = getFocusableElements(container);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        container.focus();
      }
    });

    const handleTabTrap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !isTopOverlay(overlayId)) return;
      const container = panelRef.current;
      if (!container) return;
      const focusables = getFocusableElements(container);
      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleTabTrap);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleTabTrap);
      unregisterEsc();
      releaseScroll();
      if (previousActiveRef.current && typeof previousActiveRef.current.focus === 'function') {
        previousActiveRef.current.focus();
      }
    };
  }, [isOpen, closeOnEsc]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-hidden print:hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs animate-in fade-in"
        aria-hidden="true"
        onClick={closeOnBackdropClick ? onClose : undefined}
      />

      <div className="fixed inset-y-0 right-0 flex max-w-full sm:pl-10">
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={description ? descriptionId : undefined}
          tabIndex={-1}
          className={cn(
            'w-full max-w-[100vw] bg-white dark:bg-slate-900 shadow-2xl border-l border-slate-200/80 dark:border-slate-800 flex flex-col animate-in slide-in-from-right focus:outline-hidden',
            widthMap[width]
          )}
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/90 shrink-0">
            <div className="min-w-0">
              <h2 id={titleId} className="text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                {title}
              </h2>
              {description && (
                <p id={descriptionId} className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  {description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="p-2 -mr-1 -mt-0.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500/40 transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Body */}
          <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">{children}</div>

          {/* Sticky Wrapping Footer */}
          {footer && (
            <div className="px-5 sm:px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/90 flex flex-wrap items-center justify-end gap-2.5 shrink-0">
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

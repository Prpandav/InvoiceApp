'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Menu, Plus, RefreshCw, WifiOff, CheckCircle2 } from 'lucide-react';
import { Breadcrumbs } from './Breadcrumbs';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useStoreContext } from '@/context/StoreContext';
import { cn } from '@/lib/utils';

interface HeaderProps {
  onOpenMobileMenu: () => void;
  isMobileMenuOpen: boolean;
}

export function Header({ onOpenMobileMenu, isMobileMenuOpen }: HeaderProps) {
  const { isSyncing, syncError, refresh } = useStoreContext();
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const syncState = !isOnline
    ? 'offline'
    : syncError
      ? 'error'
      : isSyncing
        ? 'syncing'
        : 'synced';

  return (
    <header className="h-16 border-b border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md sticky top-0 z-20 flex items-center justify-between gap-3 px-4 sm:px-6 shrink-0 print:hidden transition-colors">
      {/* Left: Mobile menu toggle + Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          aria-expanded={isMobileMenuOpen}
          className="md:hidden p-2 -ml-1 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>
        <div className="min-w-0">
          <Breadcrumbs />
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <ThemeToggle />

        {/* Live Sync Status Button */}
        <button
          type="button"
          onClick={() => refresh()}
          disabled={isSyncing}
          title={
            syncState === 'offline'
              ? 'Browser is offline. Showing cached data.'
              : syncState === 'error'
                ? `${syncError}. Click to retry.`
                : syncState === 'syncing'
                  ? 'Syncing latest store data...'
                  : 'Click to refresh store data'
          }
          className={cn(
            'hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer disabled:cursor-wait focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500/40',
            syncState === 'synced' &&
              'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200/80 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/60',
            syncState === 'syncing' &&
              'bg-blue-50 dark:bg-blue-950/60 border-blue-200/80 dark:border-blue-800/70 text-blue-700 dark:text-blue-300',
            syncState === 'offline' &&
              'bg-amber-50 dark:bg-amber-950/60 border-amber-200/80 dark:border-amber-800/70 text-amber-800 dark:text-amber-300 hover:bg-amber-100/80 dark:hover:bg-amber-900/60',
            syncState === 'error' &&
              'bg-rose-50 dark:bg-rose-950/60 border-rose-200/80 dark:border-rose-800/70 text-rose-700 dark:text-rose-300 hover:bg-rose-100/80 dark:hover:bg-rose-900/60'
          )}
        >
          {syncState === 'syncing' ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          ) : syncState === 'offline' || syncState === 'error' ? (
            <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>
            {syncState === 'syncing'
              ? 'Syncing...'
              : syncState === 'offline'
                ? 'Offline'
                : syncState === 'error'
                  ? 'Retry Sync'
                  : 'Synced'}
          </span>
        </button>

        {/* Action: New Invoice (styled Link, no nested button) */}
        <Link
          href="/invoices/new"
          className="inline-flex items-center justify-center gap-1.5 h-9 px-3 sm:px-3.5 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-medium hover:bg-blue-700 active:bg-blue-800 active:scale-[0.98] shadow-sm shadow-blue-500/20 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 transition-all duration-150 whitespace-nowrap"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>New Bill</span>
        </Link>
      </div>
    </header>
  );
}

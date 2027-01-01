'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Menu, Plus, RefreshCw, WifiOff, CheckCircle2 } from 'lucide-react';
import { Breadcrumbs } from './Breadcrumbs';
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
    <header className="h-16 border-b border-slate-200/80 bg-white/95 backdrop-blur-md sticky top-0 z-20 flex items-center justify-between gap-3 px-4 sm:px-6 shrink-0 print:hidden">
      {/* Left: Mobile menu toggle + Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          aria-expanded={isMobileMenuOpen}
          className="md:hidden p-2 -ml-1 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>
        <div className="min-w-0">
          <Breadcrumbs />
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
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
              'bg-emerald-50 border-emerald-200/80 text-emerald-700 hover:bg-emerald-100/80',
            syncState === 'syncing' && 'bg-blue-50 border-blue-200/80 text-blue-700',
            syncState === 'offline' &&
              'bg-amber-50 border-amber-200/80 text-amber-800 hover:bg-amber-100/80',
            syncState === 'error' &&
              'bg-rose-50 border-rose-200/80 text-rose-700 hover:bg-rose-100/80'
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

'use client';

import React from 'react';
import Link from 'next/link';
import { Search, Plus } from 'lucide-react';
import { Breadcrumbs } from './Breadcrumbs';
import { Button } from '@/components/ui/Button';

export function Header() {
  return (
    <header className="h-16 border-b border-slate-200/80 bg-white/90 backdrop-blur-md sticky top-0 z-20 flex items-center justify-between px-6">
      {/* Left: Breadcrumbs */}
      <div className="flex items-center gap-4">
        <Breadcrumbs />
      </div>

      {/* Center: Command Search Launcher */}
      <div className="hidden md:flex items-center w-full max-w-md mx-6">
        <div className="relative w-full">
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Search invoices, items, customers... (Ctrl + K)"
            className="w-full h-9 pl-9 pr-14 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all"
          />
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
            <kbd className="px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-slate-200/60 rounded border border-slate-300/60">
              ⌘K
            </kbd>
          </div>
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-3">
        {/* Real-time Cloud Sync Pulse */}
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-[11px] font-semibold text-emerald-700">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span>Cloud Synced</span>
        </div>

        {/* Action: New Invoice */}
        <Link href="/invoices/new">
          <Button size="sm" variant="primary" leftIcon={<Plus className="w-4 h-4" />}>
            New Bill
          </Button>
        </Link>
      </div>
    </header>
  );
}


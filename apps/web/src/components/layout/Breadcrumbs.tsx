'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, Home } from 'lucide-react';

const SEGMENT_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  invoices: 'Invoices',
  new: 'New Bill',
  inventory: 'Inventory',
  parties: 'Khata / Contacts',
  expenses: 'Expenses',
  reports: 'Reports',
  settings: 'Settings',
};

export function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length === 0) return null;

  // Avoid redundant "Home > Dashboard" on the root dashboard page
  if (segments.length === 1 && segments[0] === 'dashboard') {
    return (
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
        <Home className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
        <span aria-current="page">Dashboard</span>
      </nav>
    );
  }

  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 font-medium min-w-0">
        <li className="shrink-0">
          <Link
            href="/dashboard"
            aria-label="Home"
            className="flex items-center p-1 -ml-1 rounded-md hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500/40 transition-colors"
          >
            <Home className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </li>
        {segments.map((segment, index) => {
          const href = `/${segments.slice(0, index + 1).join('/')}`;
          const isLast = index === segments.length - 1;
          const formatted =
            SEGMENT_LABELS[segment] ||
            segment.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

          return (
            <li key={href} className="flex items-center gap-1.5 min-w-0">
              <ChevronRight className="w-3 h-3 text-slate-400 dark:text-slate-500 shrink-0" aria-hidden="true" />
              {isLast ? (
                <span aria-current="page" className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {formatted}
                </span>
              ) : (
                <Link
                  href={href}
                  className="hover:text-slate-900 dark:hover:text-white transition-colors truncate focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500/40 rounded-sm"
                >
                  {formatted}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

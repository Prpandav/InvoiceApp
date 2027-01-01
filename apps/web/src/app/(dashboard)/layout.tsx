'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '@/components/layout/Sidebar';
import { Header } from '@/components/layout/Header';
import { useAuth } from '@/context/AuthContext';
import { StoreProvider, useStoreContext } from '@/context/StoreContext';
import { Loader2 } from 'lucide-react';

import { SkeletonCard, SkeletonTable } from '@/components/ui/Skeleton';

function DashboardContent({ children }: { children: React.ReactNode }) {
  const { isLoading } = useStoreContext();

  if (isLoading) {
    return (
      <div role="status" aria-live="polite" aria-label="Syncing store records" className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <SkeletonTable rows={6} cols={5} />
      </div>
    );
  }

  return <div className="animate-page-in">{children}</div>;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleCloseMobile = useCallback(() => setIsMobileMenuOpen(false), []);
  const handleOpenMobile = useCallback(() => setIsMobileMenuOpen(true), []);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="h-dvh w-full flex items-center justify-center bg-slate-50 dark:bg-slate-950"
      >
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <span className="text-sm font-medium text-slate-600 dark:text-slate-400">Loading InvoiceApp Workspace...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <StoreProvider>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-60 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-blue-600 focus:text-white focus:text-xs focus:font-bold focus:shadow-lg print:hidden"
      >
        Skip to main content
      </a>

      <div className="flex h-dvh w-full overflow-hidden bg-slate-50 dark:bg-slate-950 transition-colors print:block print:h-auto print:overflow-visible print:bg-white">
        {/* Persistent Desktop Sidebar + Mobile Off-Canvas Drawer */}
        <Sidebar isMobileOpen={isMobileMenuOpen} onCloseMobile={handleCloseMobile} />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 h-dvh overflow-hidden print:block print:h-auto print:overflow-visible">
          <Header onOpenMobileMenu={handleOpenMobile} isMobileMenuOpen={isMobileMenuOpen} />
          <main
            id="main-content"
            className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 md:p-8 print:overflow-visible print:p-0"
          >
            <div className="max-w-7xl 2xl:max-w-[1600px] mx-auto w-full">
              <DashboardContent>{children}</DashboardContent>
            </div>
          </main>
        </div>
      </div>
    </StoreProvider>
  );
}

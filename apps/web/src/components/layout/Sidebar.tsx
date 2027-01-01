'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Receipt,
  Package,
  Users,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Building2,
  Wallet,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { acquireScrollLock, registerEscapeHandler } from '@/lib/overlayStack';

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
}

const navItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Invoices', href: '/invoices', icon: Receipt },
  { label: 'Inventory', href: '/inventory', icon: Package },
  { label: 'Khata / Contacts', href: '/parties', icon: Users },
  { label: 'Expenses', href: '/expenses', icon: Wallet },
  { label: 'Reports', href: '/reports', icon: BarChart3 },
  { label: 'Settings', href: '/settings', icon: Settings },
];

const COLLAPSE_STORAGE_KEY = 'invoice_ui_sidebar_collapsed';

interface SidebarProps {
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ isMobileOpen, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const { user, business, logout } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const mobileOverlayIdRef = useRef<symbol | null>(null);
  const prevPathnameRef = useRef(pathname);

  // Restore saved desktop preference after mount (SSR-safe)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(COLLAPSE_STORAGE_KEY);
      if (saved === 'true') {
        setIsCollapsed(true);
      } else if (saved === null && window.innerWidth < 1024) {
        // Auto-collapse on tablet widths by default
        setIsCollapsed(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Auto-close mobile drawer on route change
  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      if (isMobileOpen) onCloseMobile();
    }
  }, [pathname, isMobileOpen, onCloseMobile]);

  // Lock scroll & support Escape when mobile drawer is open
  useEffect(() => {
    if (!isMobileOpen) return;
    if (!mobileOverlayIdRef.current) {
      mobileOverlayIdRef.current = Symbol('mobile-sidebar');
    }
    const releaseScroll = acquireScrollLock();
    const unregisterEsc = registerEscapeHandler(mobileOverlayIdRef.current, onCloseMobile);
    return () => {
      unregisterEsc();
      releaseScroll();
    };
  }, [isMobileOpen, onCloseMobile]);

  const toggleCollapsed = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(COLLAPSE_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const renderSidebarInner = (collapsed: boolean, mobileMode: boolean) => (
    <div className="flex flex-col h-full min-h-0">
      {/* Top Header / Branding */}
      <div
        className={cn(
          'border-b border-slate-800 shrink-0',
          collapsed ? 'flex flex-col items-center gap-2 py-3 px-2' : 'h-16 flex items-center justify-between px-4'
        )}
      >
        <Link
          href="/dashboard"
          className={cn(
            'flex items-center gap-3 min-w-0 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500 rounded-xl',
            collapsed ? 'justify-center' : 'overflow-hidden'
          )}
          aria-label="InvoiceApp Dashboard"
        >
          <div className="w-9 h-9 rounded-xl bg-linear-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shrink-0 shadow-md shadow-blue-500/20">
            <Receipt className="w-5 h-5 text-white" aria-hidden="true" />
          </div>
          {!collapsed && (
            <div className="flex flex-col min-w-0">
              <span className="font-bold text-sm tracking-tight text-white leading-tight truncate">
                InvoiceApp
              </span>
              <span className="text-[11px] text-blue-400 font-semibold uppercase tracking-wider truncate">
                GST &amp; Khata Suite
              </span>
            </div>
          )}
        </Link>

        {mobileMode ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {/* Business Badge */}
      {!collapsed && business && (
        <div className="mx-3 mt-4 p-3 rounded-xl bg-slate-800/60 border border-slate-700/60 flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4 text-blue-400" aria-hidden="true" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-bold text-slate-100 truncate">
              {business.businessName}
            </div>
            <div className="text-[11px] text-slate-400 font-mono truncate">
              {business.gstin ? `GST: ${business.gstin}` : 'Unregistered MSME'}
            </div>
          </div>
        </div>
      )}

      {/* Scrollable Navigation Items */}
      <nav
        aria-label="Primary navigation"
        className="flex-1 min-h-0 overflow-y-auto p-3 space-y-1 mt-1"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== '/dashboard' && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              title={collapsed ? item.label : undefined}
              className={cn(
                'flex items-center rounded-xl text-sm font-medium transition-all duration-150 group relative focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500',
                collapsed ? 'justify-center p-2.5' : 'gap-3 px-3 py-2.5',
                isActive
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
              )}
            >
              <Icon
                className={cn(
                  'w-5 h-5 shrink-0 transition-colors',
                  isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-100'
                )}
                aria-hidden="true"
              />
              {!collapsed && <span className="truncate flex-1">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Bottom User / Logout Section */}
      <div className="p-3 border-t border-slate-800 shrink-0">
        <div
          className={cn(
            'flex rounded-xl bg-slate-800/50 border border-slate-800',
            collapsed ? 'flex-col items-center gap-2 p-2' : 'items-center justify-between gap-2 p-2.5'
          )}
        >
          <div className={cn('flex items-center gap-2.5 min-w-0', collapsed && 'justify-center')}>
            <div
              className="w-8 h-8 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 font-bold text-xs flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              {user?.name ? user.name.slice(0, 2).toUpperCase() : 'ME'}
            </div>
            {!collapsed && (
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-semibold text-slate-100 truncate">
                  {user?.name || 'Store Owner'}
                </span>
                <span className="text-[11px] text-slate-400 truncate">
                  {user?.email || 'merchant@store'}
                </span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setIsLogoutOpen(true)}
            aria-label="Log out"
            title="Log out"
            className="p-2 text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 rounded-lg focus:outline-hidden focus-visible:ring-2 focus-visible:ring-rose-500 transition-colors shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop / Tablet Persistent Sidebar */}
      <aside
        className={cn(
          'hidden md:flex flex-col h-dvh sticky top-0 bg-slate-900 text-white border-r border-slate-800/80 transition-[width] duration-200 z-30 select-none shrink-0 print:hidden',
          isCollapsed ? 'w-18' : 'w-64'
        )}
      >
        {renderSidebarInner(isCollapsed, false)}
      </aside>

      {/* Mobile Off-Canvas Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden print:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs animate-in fade-in"
            aria-hidden="true"
            onClick={onCloseMobile}
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-slate-900 text-white shadow-2xl border-r border-slate-800 animate-in slide-in-from-left flex flex-col">
            {renderSidebarInner(false, true)}
          </aside>
        </div>
      )}

      {/* Confirm Sign Out */}
      <ConfirmDialog
        isOpen={isLogoutOpen}
        onClose={() => setIsLogoutOpen(false)}
        onConfirm={() => {
          setIsLogoutOpen(false);
          logout();
        }}
        title="Sign out of InvoiceApp?"
        description="Your synced store records remain safely stored in the cloud. Local browser cache on this device will be cleared."
        confirmLabel="Sign Out"
        cancelLabel="Stay Signed In"
        variant="danger"
      />
    </>
  );
}

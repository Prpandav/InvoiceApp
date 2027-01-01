'use client';

import { Smartphone, RefreshCw, Database, WifiOff, CheckCircle2 } from 'lucide-react';

export function MobileCompanionSection() {
  return (
    <section id="mobile-sync" className="py-16 md:py-24 bg-linear-to-b from-slate-50 to-white border-t border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          
          {/* Left Column: Text & Architecture Points */}
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Bi-Directional Cloud Delta Sync</span>
            </div>

            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
              Your Counter on Desktop, Your Pocket on Mobile
            </h2>

            <p className="text-slate-600 text-base sm:text-lg leading-relaxed">
              Never let spotty Wi-Fi slow down your store. InvoiceApp includes a companion Android mobile app built with native SQLite storage.
            </p>

            <div className="space-y-4 pt-2">
              <div className="flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                  <WifiOff className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Zero Internet Dependency On Mobile</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Create invoices, record payments, and deduct inventory locally on your phone even when network connectivity drops completely.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 mt-0.5">
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Automated Delta Batch Sync</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Only modified records are transferred during sync cycles, keeping mobile data usage minimal and fast.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0 mt-0.5">
                  <Database className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Shared Integer-Paise Financial Engine</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Web and mobile share the identical integer-paise calculation engine, eliminating discrepancies down to the single paisa.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Architectural Sync Diagram / Visual Card */}
          <div className="bg-slate-900 rounded-3xl p-6 sm:p-8 text-white border border-slate-800 shadow-2xl relative">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-blue-400" />
                <span className="font-bold text-sm">Synchronized Ecosystem</span>
              </div>
              <span className="text-xs font-mono text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800">
                LIVE SYNC
              </span>
            </div>

            <div className="py-6 space-y-4 font-mono text-xs">
              {/* Node 1: Mobile Phone */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-950 text-emerald-400 flex items-center justify-center">
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-bold text-white font-sans text-xs">Android Mobile App</p>
                    <p className="text-[11px] text-slate-400">Local SQLite DB • Offline Active</p>
                  </div>
                </div>
                <span className="text-[10px] text-emerald-400 font-sans font-semibold">Instant Writes</span>
              </div>

              {/* Sync Arrows */}
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-slate-300 text-[11px]">
                <span>▲ Push offline changes</span>
                <span aria-hidden="true">•</span>
                <span>▼ Pull latest updates</span>
              </div>

              {/* Node 2: PostgreSQL Cloud API */}
              <div className="p-4 rounded-xl bg-blue-950/40 border border-blue-800/80 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-900 text-blue-300 flex items-center justify-center">
                    <Database className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-bold text-white font-sans text-xs">Central Cloud Backend</p>
                    <p className="text-[11px] text-blue-200/80">Express API + Prisma + PostgreSQL</p>
                  </div>
                </div>
                <span className="text-[10px] text-blue-300 font-sans font-semibold">Single Source of Truth</span>
              </div>

              {/* Sync Arrows */}
              <div className="flex items-center justify-center text-slate-500">
                <span>▲▼ Real-Time State Hydration & Queries</span>
              </div>

              {/* Node 3: Next.js Web POS */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-950 text-indigo-400 flex items-center justify-center">
                    <RefreshCw className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-bold text-white font-sans text-xs">Web POS Dashboard</p>
                    <p className="text-[11px] text-slate-400">Next.js 15 • Counter Terminal & Reports</p>
                  </div>
                </div>
                <span className="text-[10px] text-indigo-300 font-sans font-semibold">Counter Terminal</span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
              <span>All monetary nodes run in Integer-Paise</span>
              <span className="text-white font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Zero Math Discrepancies
              </span>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}


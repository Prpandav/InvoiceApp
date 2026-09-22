'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { Zap, ArrowRight, ShieldCheck } from 'lucide-react';

export function LandingCta() {
  const { isAuthenticated } = useAuth();

  return (
    <section className="py-16 md:py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl bg-linear-to-tr from-slate-900 via-slate-900 to-blue-950 p-8 sm:p-12 md:p-16 text-center text-white overflow-hidden shadow-2xl border border-slate-800">
          
          {/* Subtle Ambient Glow */}
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-3xl mx-auto space-y-6">
            <span className="inline-block text-xs font-bold uppercase tracking-widest text-blue-400 bg-blue-950/80 border border-blue-800/80 px-3 py-1 rounded-full">
              Get Started in Under 60 Seconds
            </span>

            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-tight">
              Modernize Your Counter & Protect Your Cash Flow
            </h2>

            <p className="text-slate-300 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
              Join retail store owners who have cut customer checkout times in half, eliminated cash drawer discrepancies, and recovered outstanding Udhar on time.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <Link
                href={isAuthenticated ? '/dashboard' : '/register'}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-base shadow-lg shadow-blue-600/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Zap className="w-5 h-5 fill-white" />
                <span>{isAuthenticated ? 'Open POS Dashboard' : 'Start Billing Free'}</span>
                <ArrowRight className="w-5 h-5" />
              </Link>

              {!isAuthenticated && (
                <Link
                  href="/login"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-base border border-slate-700 transition-colors"
                >
                  <span>Sign In to Account</span>
                </Link>
              )}
            </div>

            <div className="pt-6 flex items-center justify-center gap-6 text-xs text-slate-400 font-medium">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                No Credit Card Required
              </span>
              <span>•</span>
              <span>Instant Cloud & Offline Setup</span>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}


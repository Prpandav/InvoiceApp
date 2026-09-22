'use client';

import React from 'react';
import { PackagePlus, ShoppingBag, BarChart3, ArrowRight } from 'lucide-react';

export function HowItWorks() {
  const steps = [
    {
      num: '01',
      icon: PackagePlus,
      title: 'Setup Products & Tax Rates',
      description:
        'Add items with sale prices, stock counts, HSN codes, and GST slabs (0%, 5%, 12%, 18%, 28%). Configure your store GSTIN, state code, and UPI ID.'
    },
    {
      num: '02',
      icon: ShoppingBag,
      title: 'Counter Billing In < 5s',
      description:
        'Select customers, scan barcodes or search items. Split tender across Cash, UPI, or Udhar (credit). Instantly fire 58mm thermal or A4 prints.'
    },
    {
      num: '03',
      icon: BarChart3,
      title: 'Reconcile Drawer & File GST',
      description:
        'At store closing, open the Z-Report to verify net cash drawer against expenses. Send WhatsApp debt reminders and export monthly GSTR-1 CSV for your CA.'
    }
  ];

  return (
    <section className="py-16 md:py-24 bg-white border-t border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-600">
            Simple 3-Step Setup
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            How It Works in Your Daily Routine
          </h2>
          <p className="text-slate-600 text-base sm:text-lg">
            No steep learning curves or complicated training required for your shop staff.
          </p>
        </div>

        {/* 3 Step Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div 
                key={idx}
                className="relative bg-slate-50 rounded-2xl p-7 border border-slate-200 flex flex-col justify-between hover:border-blue-300 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-600/20">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-3xl font-black text-slate-300 font-mono">
                      {step.num}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">
                    {step.title}
                  </h3>
                  <p className="text-slate-600 text-sm leading-relaxed">
                    {step.description}
                  </p>
                </div>

                <div className="pt-6 mt-6 border-t border-slate-200/80 text-xs font-semibold text-blue-600 flex items-center gap-1.5">
                  <span>Step {idx + 1} of 3</span>
                  {idx < 2 && <ArrowRight className="w-3.5 h-3.5 hidden md:inline" />}
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}


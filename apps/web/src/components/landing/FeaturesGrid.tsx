'use client';

import React from 'react';
import { 
  Zap, 
  BookOpenCheck, 
  Printer, 
  Smartphone, 
  Wallet, 
  ShieldCheck,
  FileSpreadsheet
} from 'lucide-react';

const features = [
  {
    icon: Zap,
    color: 'text-blue-600 bg-blue-50 border-blue-200',
    title: 'Sub-5-Second POS Checkout',
    description:
      'Engineered for long checkout lines. Fast barcode search, full keyboard shortcuts, multi-tier pricing, and instant print trigger in under 5 seconds.'
  },
  {
    icon: BookOpenCheck,
    color: 'text-amber-600 bg-amber-50 border-amber-200',
    title: 'In-Place Udhar & Credit Khata',
    description:
      'Manage partial payments without fake invoices. Settlements update the original bill in-place with full installment history and 1-click WhatsApp payment reminders.'
  },
  {
    icon: Printer,
    color: 'text-indigo-600 bg-indigo-50 border-indigo-200',
    title: 'Dual Print Engine (58mm + A4)',
    description:
      'Switch between compact 58mm/80mm ESC/POS thermal receipts for retail counters and GST Rule-46 compliant full A4 tax invoices with HSN summaries.'
  },
  {
    icon: Smartphone,
    color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    title: 'Offline-First Mobile Companion',
    description:
      'Bill in remote warehouses or during internet outages with zero lag using SQLite on Android. Seamlessly pushes delta batches to PostgreSQL when reconnected.'
  },
  {
    icon: Wallet,
    color: 'text-rose-600 bg-rose-50 border-rose-200',
    title: 'Day-End Cash Drawer (Z-Report)',
    description:
      'Eliminate cash register discrepancies. Automatically calculates cash sales, Udhar collected, minus shop petty cash expenses to verify physical drawer cash.'
  },
  {
    icon: ShieldCheck,
    color: 'text-purple-600 bg-purple-50 border-purple-200',
    title: 'Serial, IMEI & Warranty Tracking',
    description:
      'Ideal for electronics, mobile phones, and appliances. Record serial/IMEI numbers and warranty terms directly on line items and printed receipts.'
  }
];

export function FeaturesGrid() {
  return (
    <section id="features" className="py-16 md:py-24 bg-slate-50 border-t border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Title */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-600">
            Engineered For Indian Retail
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Everything Your Store Needs to Run Smoothly
          </h2>
          <p className="text-slate-600 text-base sm:text-lg">
            No bloated enterprise software or complex menus. Just the critical tools to bill fast, avoid cash losses, and stay 100% tax compliant.
          </p>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {features.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <div 
                key={idx}
                className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200/80 shadow-xs hover:shadow-md transition-all hover:-translate-y-0.5 group"
              >
                <div className={`w-12 h-12 rounded-xl border flex items-center justify-center mb-5 ${feature.color} transition-transform group-hover:scale-105`}>
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2.5">
                  {feature.title}
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Extra Value Banner */}
        <div className="mt-12 bg-blue-600 rounded-2xl p-6 sm:p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl shadow-blue-600/15">
          <div className="space-y-1 text-center md:text-left">
            <h4 className="text-xl font-bold">1-Click GSTR-1 Monthly Tax CSV Export</h4>
            <p className="text-blue-100 text-sm max-w-2xl">
              Export government-compliant B2B, B2CS, and HSN-classified sales reports directly into CSV format for effortless filing with your CA.
            </p>
          </div>
          <div className="shrink-0">
            <a
              href="#showcase"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-blue-700 font-bold text-sm hover:bg-blue-50 transition-colors shadow-xs"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>See Tax Report Format</span>
            </a>
          </div>
        </div>

      </div>
    </section>
  );
}


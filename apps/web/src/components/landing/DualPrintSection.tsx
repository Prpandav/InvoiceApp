'use client';

import React from 'react';
import { Printer, FileText, Check } from 'lucide-react';

export function DualPrintSection() {

  return (
    <section id="dual-print" className="py-16 md:py-24 bg-white border-t border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
          <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
            Hardware & Format Flexibility
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Dual Print Engine: 58mm Thermal & Rule-46 A4
          </h2>
          <p className="text-slate-600 text-base sm:text-lg">
            Print high-speed roll receipts for retail rush hours or formal GST-compliant A4 invoices for corporate and wholesale buyers.
          </p>
        </div>

        {/* Dual Card Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
          
          {/* Card 1: Thermal Receipts */}
          <div className="rounded-2xl p-7 border-2 border-slate-200 hover:border-blue-500 transition-all bg-slate-50/50 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center">
                  <Printer className="w-6 h-6" />
                </div>
                <span className="text-xs font-bold bg-blue-100 text-blue-800 px-3 py-1 rounded-full">
                  58mm & 80mm ESC/POS
                </span>
              </div>

              <h3 className="text-xl font-bold text-slate-900 mb-2">
                Fast Thermal POS Counter Receipts
              </h3>
              <p className="text-slate-600 text-sm leading-relaxed mb-6">
                Designed for retail speed. Works with standard USB, Bluetooth, and network thermal roll printers with instant receipt firing.
              </p>

              <ul className="space-y-2.5 text-xs text-slate-700">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Sub-second instant printing with clean monospace layout</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Itemized lines with rates, quantities, and GST breakdown</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Displays Advance Paid & Remaining Udhar (Credit) balance</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Zero ink or ribbon costs; standard thermal paper support</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200 text-xs font-semibold text-slate-500">
              Ideal for: Kirana, supermarkets, bakeries, cafes & mobile shops
            </div>
          </div>

          {/* Card 2: A4 Tax Invoice */}
          <div className="rounded-2xl p-7 border-2 border-slate-200 hover:border-indigo-500 transition-all bg-slate-50/50 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200 flex items-center justify-center">
                  <FileText className="w-6 h-6" />
                </div>
                <span className="text-xs font-bold bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full">
                  Rule-46 GST Compliant
                </span>
              </div>

              <h3 className="text-xl font-bold text-slate-900 mb-2">
                Official A4 GST Tax Invoices
              </h3>
              <p className="text-slate-600 text-sm leading-relaxed mb-6">
                Full-page professional invoices complying with Indian GST rules, complete with supplier/buyer details and HSN summary.
              </p>

              <ul className="space-y-2.5 text-xs text-slate-700">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Intra-state (CGST + SGST) and Inter-state (IGST) splitting</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Complete HSN/SAC summary table with tax breakdown</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Store bank account, IFSC, and UPI ID for direct transfer</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Serial number / IMEI & warranty details printed on items</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200 text-xs font-semibold text-slate-500">
              Ideal for: B2B sales, wholesale traders, electronics & corporate orders
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}


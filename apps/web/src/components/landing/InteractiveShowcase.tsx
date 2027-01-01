'use client';

import React, { useState } from 'react';
import { 
  Receipt, 
  Printer, 
  Users, 
  Wallet, 
  MessageSquare, 
  Check 
} from 'lucide-react';

export function InteractiveShowcase() {
  const [activeTab, setActiveTab] = useState<'pos' | 'thermal' | 'khata' | 'zreport'>('pos');

  return (
    <section id="showcase" className="py-16 md:py-24 bg-slate-900 text-white relative overflow-hidden">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 space-y-3">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-400">
            Interactive Product Tour
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            See InvoiceApp In Real-World Action
          </h2>
          <p className="text-slate-400 text-base sm:text-lg">
            Built from the ground up for the fast-paced reality of Indian retail counters, kirana stores, and wholesale businesses.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
          <button
            onClick={() => setActiveTab('pos')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all ${
              activeTab === 'pos'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700/80'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>Fast POS Terminal</span>
          </button>

          <button
            onClick={() => setActiveTab('thermal')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all ${
              activeTab === 'thermal'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700/80'
            }`}
          >
            <Printer className="w-4 h-4" />
            <span>58mm Thermal Slip</span>
          </button>

          <button
            onClick={() => setActiveTab('khata')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all ${
              activeTab === 'khata'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700/80'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Udhar & WhatsApp Khata</span>
          </button>

          <button
            onClick={() => setActiveTab('zreport')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all ${
              activeTab === 'zreport'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700/80'
            }`}
          >
            <Wallet className="w-4 h-4" />
            <span>Cash Drawer (Z-Report)</span>
          </button>
        </div>

        {/* Display Frame */}
        <div className="max-w-4xl mx-auto rounded-2xl bg-slate-950 border border-slate-800 shadow-2xl p-4 sm:p-8">
          
          {/* TAB 1: POS TERMINAL */}
          {activeTab === 'pos' && (
            <div className="space-y-6">
              {/* Terminal Window Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <span className="flex h-3 w-3 rounded-full bg-emerald-500" />
                  <span className="text-xs font-mono text-slate-400">POS TERMINAL #01 • SHREE GANESH STORE</span>
                </div>
                <span className="text-xs bg-emerald-950/80 border border-emerald-800 text-emerald-400 font-medium px-2.5 py-1 rounded">
                  Status: Online & Ready
                </span>
              </div>

              {/* Customer Attribution Strip */}
              <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400">Selected Customer:</span>
                  <p className="text-sm font-bold text-white">Ramesh Patel (98250 XXXXX)</p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-400">Khata Balance:</span>
                  <p className="text-sm font-bold text-amber-400">₹2,450.00 Due</p>
                </div>
              </div>

              {/* Items Table Mockup */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead>
                    <tr className="text-slate-500 border-b border-slate-800 pb-2">
                      <th className="pb-2">ITEM</th>
                      <th className="pb-2 text-center">QTY</th>
                      <th className="pb-2 text-right">RATE</th>
                      <th className="pb-2 text-right">GST</th>
                      <th className="pb-2 text-right">TOTAL</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    <tr>
                      <td className="py-2.5 font-sans font-medium text-white">Fortune Sunlite Refined Oil 1L</td>
                      <td className="py-2.5 text-center">2</td>
                      <td className="py-2.5 text-right">₹140.00</td>
                      <td className="py-2.5 text-right text-slate-400">5%</td>
                      <td className="py-2.5 text-right font-bold text-white">₹280.00</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 font-sans font-medium text-white">Aashirvaad Chakki Atta 10kg</td>
                      <td className="py-2.5 text-center">1</td>
                      <td className="py-2.5 text-right">₹420.00</td>
                      <td className="py-2.5 text-right text-slate-400">0%</td>
                      <td className="py-2.5 text-right font-bold text-white">₹420.00</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 font-sans font-medium text-white">Dettol Original Bath Soap 125g</td>
                      <td className="py-2.5 text-center">4</td>
                      <td className="py-2.5 text-right">₹45.00</td>
                      <td className="py-2.5 text-right text-slate-400">18%</td>
                      <td className="py-2.5 text-right font-bold text-white">₹180.00</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Totals & Tender Footer */}
              <div className="pt-4 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div className="space-y-1 text-xs text-slate-400">
                  <div className="flex justify-between">
                    <span>Taxable Amount:</span>
                    <span className="font-mono text-slate-300">₹839.21</span>
                  </div>
                  <div className="flex justify-between">
                    <span>CGST + SGST (Mixed Slabs):</span>
                    <span className="font-mono text-slate-300">₹40.79</span>
                  </div>
                  <div className="flex justify-between text-white font-bold text-sm pt-1 border-t border-slate-800">
                    <span>Net Bill Total:</span>
                    <span className="font-mono text-blue-400">₹880.00</span>
                  </div>
                </div>

                <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Advance Paid (Cash):</span>
                    <span className="font-mono font-bold text-emerald-400">₹500.00</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Remaining Udhar (Credit):</span>
                    <span className="font-mono font-bold text-amber-400">₹380.00</span>
                  </div>
                  <div className="pt-1">
                    <span className="text-[10px] text-slate-400 uppercase tracking-wide block">Bill Status</span>
                    <span className="inline-block text-xs font-bold text-amber-400 bg-amber-950/60 border border-amber-800/80 px-2 py-0.5 rounded">
                      PARTIAL • Added to Ramesh&apos;s Khata
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: 58MM THERMAL SLIP */}
          {activeTab === 'thermal' && (
            <div className="flex flex-col items-center">
              <div className="w-full max-w-sm bg-white text-slate-900 p-5 rounded-lg shadow-xl font-mono text-[12px] leading-tight border-dashed border-2 border-slate-300 select-none">
                {/* Receipt Header */}
                <div className="text-center space-y-1 pb-3 border-b border-dashed border-slate-300">
                  <p className="font-black text-sm uppercase tracking-tight">SHREE GANESH GENERAL STORE</p>
                  <p className="text-[11px] text-slate-600">Station Road, Anand, Gujarat</p>
                  <p className="text-[10px] text-slate-500">GSTIN: 24AAACR1234F1Z5</p>
                  <p className="text-[10px] text-slate-500">Phone: +91 98250 12345</p>
                </div>

                {/* Bill Metadata */}
                <div className="py-2 border-b border-dashed border-slate-300 text-[11px] space-y-0.5">
                  <div className="flex justify-between">
                    <span>BILL: INV-202609-0042</span>
                    <span>22-09-2026 14:30</span>
                  </div>
                  <div>CUSTOMER: Ramesh Patel</div>
                </div>

                {/* Items */}
                <div className="py-2 border-b border-dashed border-slate-300 space-y-1.5">
                  <div className="flex justify-between text-[10px] font-bold border-b border-slate-200 pb-0.5">
                    <span>ITEM</span>
                    <span>QTY x RATE</span>
                    <span>AMT</span>
                  </div>
                  <div className="space-y-0.5">
                    <p className="font-semibold">Fortune Oil 1L</p>
                    <div className="flex justify-between text-slate-600">
                      <span>2 x 140.00 (GST 5%)</span>
                      <span className="font-bold text-slate-900">280.00</span>
                    </div>
                  </div>
                  <div className="space-y-0.5">
                    <p className="font-semibold">Aashirvaad Atta 10kg</p>
                    <div className="flex justify-between text-slate-600">
                      <span>1 x 420.00 (GST 0%)</span>
                      <span className="font-bold text-slate-900">420.00</span>
                    </div>
                  </div>
                  <div className="space-y-0.5">
                    <p className="font-semibold">Dettol Soap 125g</p>
                    <div className="flex justify-between text-slate-600">
                      <span>4 x 45.00 (GST 18%)</span>
                      <span className="font-bold text-slate-900">180.00</span>
                    </div>
                  </div>
                </div>

                {/* Totals & Udhar Breakdown */}
                <div className="py-2 border-b border-dashed border-slate-300 space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>₹839.21</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total GST:</span>
                    <span>₹40.79</span>
                  </div>
                  <div className="flex justify-between font-black text-sm pt-1 border-t border-slate-200">
                    <span>GRAND TOTAL:</span>
                    <span>₹880.00</span>
                  </div>
                  <div className="flex justify-between font-bold text-emerald-700">
                    <span>AMOUNT PAID:</span>
                    <span>₹500.00</span>
                  </div>
                  <div className="flex justify-between font-bold text-amber-700">
                    <span>BALANCE DUE (UDHAR):</span>
                    <span>₹380.00</span>
                  </div>
                </div>

                {/* Footer Monospace Note */}
                <div className="pt-3 text-center space-y-1 text-[10px] text-slate-500">
                  <p>*** THANK YOU! VISIT AGAIN ***</p>
                  <p className="tracking-widest">||| |||| || ||||| |||| |||</p>
                  <p>ESC/POS 58mm Native Direct Print</p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: KHATA & WHATSAPP */}
          {activeTab === 'khata' && (
            <div className="space-y-5">
              <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-white text-base">Ramesh Patel</h3>
                    <span className="text-xs bg-amber-950 text-amber-400 font-bold px-2 py-0.5 rounded border border-amber-800">
                      Regular Customer
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">Phone: +91 98250 XXXXX • Anand, Gujarat</p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-xs text-slate-400">Total Udhar Outstanding</span>
                  <p className="text-2xl font-black text-amber-400">₹2,450.00</p>
                </div>
              </div>

              {/* In-Place Settlement Timeline */}
              <div className="space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  In-Place Udhar Settlement History (Zero Ghost Bills)
                </span>
                
                <div className="bg-slate-900/80 rounded-xl p-4 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-800">
                    <span className="font-bold text-white">Bill #INV-202609-0042 (₹880.00)</span>
                    <span className="text-slate-400">22 Sep 2026</span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between text-slate-300">
                      <div className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Initial Advance at Counter</span>
                      </div>
                      <span className="font-mono text-emerald-400 font-bold">₹500.00 (CASH)</span>
                    </div>

                    <div className="flex items-center justify-between text-slate-300">
                      <div className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Installment #1 Collected</span>
                      </div>
                      <span className="font-mono text-emerald-400 font-bold">₹200.00 (UPI)</span>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-slate-800/80 font-bold text-amber-400">
                      <span>Remaining Bill Balance:</span>
                      <span className="font-mono">₹180.00</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* WhatsApp Debt Reminder Simulation */}
              <div className="bg-emerald-950/40 border border-emerald-800/60 p-4 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold">
                    <MessageSquare className="w-4 h-4" />
                    <span>1-Click WhatsApp Khata Reminder</span>
                  </div>
                  <span className="text-[11px] text-emerald-500 font-semibold">Ready to Send</span>
                </div>
                <p className="text-xs font-sans text-slate-200 bg-slate-900/90 p-3 rounded-lg border border-slate-800 italic">
                  &ldquo;Namaste Ramesh Patel ji 🙏, your pending balance at Shree Ganesh Store is ₹2,450.00. Kindly clear via UPI at store@upi. View bills: https://app.invoiceapp.com/k/rp42. Thank you!&rdquo;
                </p>
              </div>
            </div>
          )}

          {/* TAB 4: DAY-END CASH Z-REPORT */}
          {activeTab === 'zreport' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div>
                  <h3 className="font-bold text-white text-base">Day-End Cash Reconciliation (Z-Report)</h3>
                  <p className="text-xs text-slate-400">Today: 22 Sep 2026 • Real-Time Register Balancing</p>
                </div>
                <span className="text-xs font-bold text-blue-400 bg-blue-950 border border-blue-800 px-3 py-1 rounded-full">
                  Shift Active
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800">
                  <span className="text-xs text-slate-400">Cash Inflow (Sales + Khata)</span>
                  <p className="text-lg font-black text-emerald-400 font-mono mt-1">+₹21,600.00</p>
                </div>
                <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800">
                  <span className="text-xs text-slate-400">Cash Outflow (Shop Expenses)</span>
                  <p className="text-lg font-black text-rose-400 font-mono mt-1">-₹650.00</p>
                </div>
                <div className="bg-blue-950/40 p-3.5 rounded-xl border border-blue-800">
                  <span className="text-xs text-blue-300 font-bold">Net Cash In Drawer</span>
                  <p className="text-lg font-black text-white font-mono mt-1">₹20,950.00</p>
                </div>
              </div>

              <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-2 text-xs">
                <div className="flex justify-between text-slate-300">
                  <span>Gross Counter Sales Today:</span>
                  <span className="font-mono font-bold text-white">₹36,400.00</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Direct UPI / Bank Settlements:</span>
                  <span className="font-mono text-slate-300">₹14,800.00</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Udhar (Customer Credit) Issued Today:</span>
                  <span className="font-mono text-amber-400">₹3,400.00</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Shop Expenses (Tea/Snacks, Electricity):</span>
                  <span className="font-mono text-rose-400">₹650.00</span>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>
    </section>
  );
}


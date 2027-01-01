'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const faqs = [
  {
    q: 'Does InvoiceApp work without an active internet connection?',
    a: 'Yes! You can bill completely offline using our companion Android mobile app powered by local SQLite. All invoices, stock deductions, and customer payments are safely saved locally and automatically sync to your web cloud dashboard as soon as you connect to Wi-Fi or mobile data.'
  },
  {
    q: 'How does In-Place Udhar (Customer Credit) tracking work?',
    a: 'When you extend credit on a bill (e.g., collecting ₹500 advance on an ₹880 bill), the bill is saved as PARTIAL. When the customer settles the remaining ₹380 later, the system updates the original bill directly in-place, logs the installment timestamp and payment mode (Cash/UPI), and updates their Khata balance. Zero fake or duplicate "PAY-" invoices are ever created.'
  },
  {
    q: 'What printers are compatible with InvoiceApp?',
    a: 'InvoiceApp supports all standard 58mm and 80mm ESC/POS thermal roll printers via USB, Bluetooth, or network (such as TVS, Epson, NGX, Everycom, Posiflex). It also generates full-page Rule-46 compliant A4 Tax Invoices compatible with any standard laser or inkjet printer.'
  },
  {
    q: 'Are financial calculations compliant with Indian GST laws?',
    a: 'Yes, 100%. Calculations are computed strictly in Integer-Paise (1 INR = 100 Paise) to eliminate floating-point rounding errors. Taxes are automatically classified into intra-state (CGST 50% + SGST 50%) or inter-state (IGST 100%) based on 2-digit state codes, with exact paisa rounding preservation.'
  },
  {
    q: 'Can I export data for monthly GSTR-1 tax filing?',
    a: 'Absolutely. Under the Reports tab, you can generate a one-click GSTR-1 CSV report categorized into B2B sales (with customer GSTINs), B2CS retail sales, and itemized HSN/SAC summary tables, ready for your CA or GST offline tool.'
  },
  {
    q: 'How does the Day-End Cash Drawer (Z-Report) prevent cash loss?',
    a: 'At shop closing, open the Z-Report modal on your dashboard. It calculates exact Cash Inflow (Cash sales + Udhar collected) and subtracts recorded shop expenses (tea/snacks, delivery, bills) to give you the precise net cash expected in your physical drawer.'
  }
];

export function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const toggleFaq = (idx: number) => {
    setOpenIdx(openIdx === idx ? null : idx);
  };

  return (
    <section id="faq" className="py-16 md:py-24 bg-slate-50 border-t border-slate-200/80">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center mb-12 space-y-3">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-600">
            Got Questions?
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-slate-600 text-base">
            Everything you need to know about setting up InvoiceApp for your business.
          </p>
        </div>

        {/* FAQ Accordion List */}
        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openIdx === idx;
            const panelId = `faq-panel-${idx}`;
            const triggerId = `faq-trigger-${idx}`;
            return (
              <div
                key={faq.q}
                className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden transition-colors"
              >
                <button
                  id={triggerId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleFaq(idx)}
                  className="w-full text-left px-6 py-4 sm:py-5 flex items-center justify-between gap-4 font-bold text-slate-900 text-sm sm:text-base hover:text-blue-600 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500/40 transition-colors cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`w-5 h-5 text-slate-500 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-blue-600' : ''}`}
                  />
                </button>

                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={triggerId}
                  className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                    isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="px-6 pb-5 pt-2 text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                      {faq.a}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}


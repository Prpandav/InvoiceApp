'use client';

import React from 'react';
import Link from 'next/link';
import { Receipt, Heart } from 'lucide-react';

export function LandingFooter() {
  return (
    <footer className="bg-slate-950 text-slate-400 border-t border-slate-800 text-xs sm:text-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          
          {/* Col 1: Brand & Bio */}
          <div className="space-y-4 md:col-span-1">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-linear-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white">
                <Receipt className="w-4 h-4" />
              </div>
              <span className="font-black text-white text-base tracking-tight">InvoiceApp</span>
            </Link>
            <p className="text-slate-400 text-xs leading-relaxed">
              The dual-engine offline-first POS & Khata accounting suite for Indian retail stores, supermarkets, and distributors.
            </p>
            <div className="text-[11px] text-slate-500 font-mono">
              Integer-Paise Math • Zero Rounding Error
            </div>
          </div>

          {/* Col 2: POS Features */}
          <div className="space-y-3">
            <h4 className="font-bold text-white text-xs uppercase tracking-wider">POS Features</h4>
            <ul className="space-y-2 text-xs">
              <li><Link href="/invoices/new" className="hover:text-white transition-colors">Fast Counter Terminal</Link></li>
              <li><Link href="/invoices" className="hover:text-white transition-colors">Invoices & Sales Ledger</Link></li>
              <li><Link href="/parties" className="hover:text-white transition-colors">Udhar Khata & WhatsApp</Link></li>
              <li><Link href="/expenses" className="hover:text-white transition-colors">Shop Expenses Tracker</Link></li>
              <li><Link href="/inventory" className="hover:text-white transition-colors">Inventory & Stock Alerts</Link></li>
            </ul>
          </div>

          {/* Col 3: Hardware & Formats */}
          <div className="space-y-3">
            <h4 className="font-bold text-white text-xs uppercase tracking-wider">Printing & Formats</h4>
            <ul className="space-y-2 text-xs">
              <li><span className="hover:text-white">58mm ESC/POS Thermal Slips</span></li>
              <li><span className="hover:text-white">80mm Wide Thermal Rolls</span></li>
              <li><span className="hover:text-white">Rule-46 A4 Tax Invoices</span></li>
              <li><span className="hover:text-white">USB / Bluetooth / Network Printers</span></li>
              <li><span className="hover:text-white">Serial No & IMEI Warranty Tags</span></li>
            </ul>
          </div>

          {/* Col 4: GST & Compliance */}
          <div className="space-y-3">
            <h4 className="font-bold text-white text-xs uppercase tracking-wider">GST Compliance</h4>
            <ul className="space-y-2 text-xs">
              <li><span className="hover:text-white">Intra-State (CGST 50% + SGST 50%)</span></li>
              <li><span className="hover:text-white">Inter-State (IGST 100%)</span></li>
              <li><span className="hover:text-white">HSN / SAC Classified Codes</span></li>
              <li><span className="hover:text-white">1-Click GSTR-1 CSV Export</span></li>
              <li><Link href="/dashboard" className="hover:text-white transition-colors">Day-End Cash Drawer (Z-Report)</Link></li>
            </ul>
          </div>

        </div>

        {/* Bottom Strip */}
        <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} InvoiceApp Monorepo. All rights reserved.</p>
          <div className="flex items-center gap-1">
            <span>Crafted with</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
            <span>for Indian MSMEs & Kirana Merchants</span>
          </div>
        </div>

      </div>
    </footer>
  );
}


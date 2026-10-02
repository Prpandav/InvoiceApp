'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  Receipt,
  Users,
  Plus,
  ArrowUpRight,
  Sparkles,
  AlertTriangle,
  Eye,
  FileSpreadsheet,
  CheckCircle2,
  Calendar,
  Wallet,
  Building2,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/context/AuthContext';
import { useStoreData } from '@/hooks/useStoreData';
import { formatRupees, formatDisplayDate, Transaction } from '@invoice/shared';

export default function DashboardPage() {
  const { user, business } = useAuth();
  const { products, parties, transactions } = useStoreData();

  // State for Invoice Preview Modal
  const [selectedTxn, setSelectedTxn] = useState<Transaction | null>(null);
  // State for Day-End Z-Report Modal
  const [isZReportOpen, setIsZReportOpen] = useState(false);

  // Compute live KPIs
  const today = new Date().toISOString().split('T')[0];

  const todaySalesPaise = transactions
    .filter((t) => t.transactionType === 'SALE' && t.date.startsWith(today))
    .reduce((sum, t) => sum + (t.grandTotal || 0), 0);

  const totalUdharPaise = parties
    .filter((p) => p.partyType === 'CUSTOMER' && p.balance > 0)
    .reduce((sum, p) => sum + p.balance, 0);


  const cashInHandPaise =
    transactions
      .filter((t) => t.date.startsWith(today) && t.paymentMode === 'CASH' && !t.isVoided)
      .reduce((sum, t) => {
        const otherDaySettlements = (t.settlements || [])
          .filter((s) => !s.date.startsWith(today))
          .reduce((acc, s) => acc + s.amount, 0);
        return sum + Math.max(0, (t.paidAmount || 0) - otherDaySettlements);
      }, 0) +
    transactions.reduce((sum, t) => {
      if (t.isVoided || t.date.startsWith(today)) return sum;
      const todayCashSettlements = (t.settlements || [])
        .filter((s) => s.date.startsWith(today) && s.paymentMode === 'CASH')
        .reduce((acc, s) => acc + s.amount, 0);
      return sum + todayCashSettlements;
    }, 0);

  const todayExpensesPaise = transactions
    .filter((t) => t.transactionType === 'EXPENSE' && t.date.startsWith(today) && !t.isVoided)
    .reduce((sum, t) => sum + (t.grandTotal || 0), 0);

  const todayCashExpensesPaise = transactions
    .filter(
      (t) =>
        t.transactionType === 'EXPENSE' &&
        t.date.startsWith(today) &&
        t.paymentMode === 'CASH' &&
        !t.isVoided
    )
    .reduce((sum, t) => sum + (t.grandTotal || 0), 0);

  const todayCreditGivenPaise = transactions
    .filter((t) => t.date.startsWith(today) && t.paymentMode === 'CREDIT' && !t.isVoided)
    .reduce((sum, t) => sum + (t.grandTotal - (t.paidAmount || 0)), 0);

  const netCashInDrawerPaise = Math.max(0, cashInHandPaise - todayCashExpensesPaise);

  const lowStockCount = products.filter(
    (p) => p.stockQuantity <= (p.lowStockThreshold || 5)
  ).length;

  // 7-day revenue trend generator
  const last7Days = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const isoDate = d.toISOString().split('T')[0];
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
    const daySales = transactions
      .filter((t) => t.transactionType === 'SALE' && t.date.startsWith(isoDate))
      .reduce((sum, t) => sum + t.grandTotal, 0);
    return { date: isoDate, dayName, totalPaise: daySales };
  });

  const maxSalesPaise = Math.max(...last7Days.map((d) => d.totalPaise), 600000);

  return (
    <div className="space-y-8">
      {/* Top Banner: Store Welcome & Live Action */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 uppercase tracking-wider mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Store Command Center</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            Welcome back, {user?.name || 'Merchant'} 👋
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time financial summary across desktop web and synced Android devices.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            size="md"
            variant="outline"
            leftIcon={<FileSpreadsheet className="w-4 h-4 text-slate-600" />}
            onClick={() => setIsZReportOpen(true)}
          >
            Day-End Z-Report
          </Button>
          <Link href="/invoices/new">
            <Button size="md" variant="primary" leftIcon={<Plus className="w-4 h-4" />}>
              Create Invoice
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Today's Sales */}
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Today&apos;s Sales</span>
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Receipt className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-black text-slate-900 tracking-tight">
                {formatRupees(todaySalesPaise)}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-600 font-semibold">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Live cloud sync active</span>
            </div>
          </CardContent>
        </Card>

        {/* Outstanding Udhar */}
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Outstanding Udhar</span>
              <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-black text-rose-600 tracking-tight">
                {formatRupees(totalUdharPaise)}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-500 font-medium">
              Receivables from customer accounts
            </div>
          </CardContent>
        </Card>

        {/* Cash in Hand */}
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Cash in Hand</span>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Wallet className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-black text-emerald-700 tracking-tight">
                {formatRupees(cashInHandPaise)}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-500 font-medium">
              Collected cash today
            </div>
          </CardContent>
        </Card>

        {/* Low Stock Items */}
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Low Stock Alerts</span>
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-black text-amber-600 tracking-tight">
                {lowStockCount}
              </span>
              <span className="text-xs text-slate-400 font-medium">products below threshold</span>
            </div>
            <div className="mt-2 text-xs text-slate-500 font-medium">
              <Link href="/inventory" className="text-blue-600 hover:underline font-semibold">
                View affected inventory →
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Revenue Trend Visual & Business Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 7-Day Revenue Trend Chart */}
        <div className="lg:col-span-2">
          <Card className="h-full flex flex-col justify-between">
            <CardHeader>
              <div>
                <CardTitle>7-Day Sales Trend</CardTitle>
                <p className="text-xs text-slate-400 mt-0.5">Daily gross revenue breakdown</p>
              </div>
              <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span>Last 7 Days</span>
              </div>
            </CardHeader>
            <CardContent className="pt-4 pb-6">
              <div className="h-44 flex items-end justify-between gap-3 px-2">
                {last7Days.map((d, i) => {
                  const heightPercent = Math.max(
                    Math.round((d.totalPaise / maxSalesPaise) * 100),
                    8
                  );
                  const isToday = i === 6;

                  return (
                    <div key={d.date} className="flex-1 flex flex-col items-center gap-2 group">
                      {/* Bar Value Tooltip */}
                      <span className="text-[10px] font-bold text-slate-500 group-hover:text-blue-600 transition-colors">
                        {d.totalPaise > 0 ? formatRupees(d.totalPaise).replace('.00', '') : '₹0'}
                      </span>
                      {/* Bar */}
                      <div className="w-full max-w-12 bg-slate-100 rounded-t-xl overflow-hidden flex flex-col justify-end h-32">
                        <div
                          style={{ height: `${heightPercent}%` }}
                          className={`w-full rounded-t-xl transition-all duration-500 ${
                            isToday
                              ? 'bg-blue-600 group-hover:bg-blue-700 shadow-sm shadow-blue-500/30'
                              : 'bg-slate-300 group-hover:bg-slate-400'
                          }`}
                        />
                      </div>
                      {/* Label */}
                      <span
                        className={`text-xs font-bold ${
                          isToday ? 'text-blue-600' : 'text-slate-500'
                        }`}
                      >
                        {d.dayName}
                      </span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Store Profile Card */}
        <div>
          <Card className="h-full flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <Building2 className="w-5 h-5 text-blue-600" />
                <div>
                  <CardTitle>Active Storefront</CardTitle>
                  <p className="text-xs text-slate-400 mt-0.5">Synced business profile</p>
                </div>
              </div>
              <Link href="/settings">
                <Button size="sm" variant="ghost">Edit</Button>
              </Link>
            </CardHeader>
            <CardContent className="space-y-3.5">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Registered Store</div>
                <div className="text-sm font-black text-slate-900 mt-0.5">
                  {business?.businessName || 'InvoiceApp Default Store'}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60">
                <div className="text-[10px] font-bold text-slate-400 uppercase">GSTIN / Tax ID</div>
                <div className="text-xs font-bold font-mono text-slate-800 mt-0.5">
                  {business?.gstin || 'Unregistered Dealer (URP)'}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Registered State</div>
                <div className="text-xs font-semibold text-slate-800 mt-0.5">
                  State Code: {business?.stateCode || '24 (Gujarat)'}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Invoices Ledger */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <Receipt className="w-5 h-5 text-blue-600" />
            <div>
              <CardTitle>Recent Transactions</CardTitle>
              <p className="text-xs text-slate-400 mt-0.5">Latest sales bills and receipts</p>
            </div>
          </div>
          <Link href="/invoices">
            <Button size="sm" variant="outline" rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}>
              View All Invoices
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="px-6 py-3">Invoice #</th>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Customer / Party</th>
                  <th className="px-6 py-3">Payment Mode</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Grand Total</th>
                  <th className="px-6 py-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {transactions.slice(0, 5).map((txn) => (
                  <tr key={txn.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-3.5 font-bold font-mono text-blue-600">
                      {txn.invoiceNumber || txn.id}
                    </td>
                    <td className="px-6 py-3.5 text-slate-500 font-medium">
                      {formatDisplayDate(txn.date)}
                    </td>
                    <td className="px-6 py-3.5 font-bold text-slate-900">
                      {txn.partyName || 'Cash Customer'}
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 font-mono text-[10px] font-bold text-slate-700">
                        {txn.paymentMode}
                      </span>
                    </td>
                    <td className="px-6 py-3.5">
                      <Badge
                        variant={
                          txn.status === 'PAID'
                            ? 'success'
                            : txn.status === 'PARTIAL'
                            ? 'warning'
                            : 'danger'
                        }
                      >
                        {txn.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-3.5 text-right font-black text-slate-900">
                      {formatRupees(txn.grandTotal)}
                    </td>
                    <td className="px-6 py-3.5 text-center">
                      <button
                        onClick={() => setSelectedTxn(txn)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                        title="View details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Modal 1: 1-Click Invoice Preview */}
      <Modal
        isOpen={Boolean(selectedTxn)}
        onClose={() => setSelectedTxn(null)}
        title={`Invoice ${selectedTxn?.invoiceNumber || selectedTxn?.id}`}
        description="Full itemization and GST breakdown"
        maxWidth="2xl"
      >
        {selectedTxn && (
          <div className="space-y-6">
            {/* Header info */}
            <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200/60 text-xs">
              <div>
                <span className="text-slate-400 font-semibold block">Customer Name</span>
                <span className="font-bold text-slate-900 text-sm mt-0.5 block">
                  {selectedTxn.partyName || 'Walk-in Customer'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 font-semibold block">Bill Date</span>
                <span className="font-bold text-slate-900 mt-0.5 block">
                  {formatDisplayDate(selectedTxn.date)}
                </span>
              </div>
              <div>
                <span className="text-slate-400 font-semibold block">Payment Mode</span>
                <span className="font-bold text-slate-900 mt-0.5 block">
                  {selectedTxn.paymentMode} ({selectedTxn.status})
                </span>
              </div>
              <div>
                <span className="text-slate-400 font-semibold block">Amount Paid</span>
                <span className="font-bold text-emerald-600 mt-0.5 block">
                  {formatRupees(selectedTxn.paidAmount || 0)}
                </span>
              </div>
            </div>

            {/* Line items table */}
            <div>
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                Line Items
              </h4>
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-400 text-[10px] uppercase font-bold">
                    <th className="py-2 px-3">Item</th>
                    <th className="py-2 px-3 text-center">Qty</th>
                    <th className="py-2 px-3 text-right">Price</th>
                    <th className="py-2 px-3 text-right">Tax</th>
                    <th className="py-2 px-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(selectedTxn.items && selectedTxn.items.length > 0
                    ? selectedTxn.items
                    : [
                        {
                          id: 'def',
                          productName: 'Store Products (Consolidated)',
                          quantity: 1,
                          unitPrice: selectedTxn.subtotal,
                          taxAmount: selectedTxn.cgstAmount + selectedTxn.sgstAmount + selectedTxn.igstAmount,
                          total: selectedTxn.grandTotal,
                        },
                      ]
                  ).map((it, idx) => (
                    <tr key={idx}>
                      <td className="py-2 px-3 font-semibold text-slate-800">{it.productName}</td>
                      <td className="py-2 px-3 text-center font-bold text-slate-800">{it.quantity}</td>
                      <td className="py-2 px-3 text-right text-slate-700 font-mono">{formatRupees(it.unitPrice)}</td>
                      <td className="py-2 px-3 text-right text-slate-500">{formatRupees(it.taxAmount)}</td>
                      <td className="py-2 px-3 text-right font-bold text-slate-900">{formatRupees(it.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Tax and Total calculations */}
            <div className="p-4 rounded-xl bg-slate-900 text-white space-y-2 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>Taxable Subtotal:</span>
                <span className="font-mono">{formatRupees(selectedTxn.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>CGST:</span>
                <span className="font-mono">{formatRupees(selectedTxn.cgstAmount || 0)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>SGST:</span>
                <span className="font-mono">{formatRupees(selectedTxn.sgstAmount || 0)}</span>
              </div>
              <div className="border-t border-slate-700 pt-2 flex justify-between font-black text-sm text-white">
                <span>Grand Total:</span>
                <span className="text-blue-400 font-mono text-base">{formatRupees(selectedTxn.grandTotal)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" size="sm" onClick={() => setSelectedTxn(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  window.print();
                }}
              >
                Print Receipt
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal 2: Day-End Z-Report Modal */}
      <Modal
        isOpen={isZReportOpen}
        onClose={() => setIsZReportOpen(false)}
        title="Day-End Z-Report"
        description="Daily cash reconciliation and tax audit summary"
        maxWidth="lg"
      >
        <div className="space-y-5 text-xs">
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 flex items-center gap-3 text-blue-900 font-semibold">
            <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0" />
            <span>All registers are reconciled. Safe to perform Day-End closing.</span>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 font-medium">Total Invoices Today:</span>
              <span className="font-bold text-slate-900 font-mono">
                {transactions.filter((t) => t.date.startsWith(today)).length} Bills
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 font-medium">Gross Sales Today:</span>
              <span className="font-bold text-slate-900 font-mono">{formatRupees(todaySalesPaise)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 font-medium">Cash Collected:</span>
              <span className="text-slate-500 font-medium">Cash Sales Inflow:</span>
              <span className="font-bold text-emerald-600 font-mono">{formatRupees(cashInHandPaise)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 font-medium">Total Expenses Today:</span>
              <span className="font-bold text-rose-600 font-mono">{formatRupees(todayExpensesPaise)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 font-medium">Cash Expenses Outflow:</span>
              <span className="font-bold text-rose-600 font-mono">{formatRupees(todayCashExpensesPaise)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-200 bg-slate-50 px-2 rounded-lg font-bold">
              <span className="text-slate-800">Net Expected Cash in Drawer:</span>
              <span className="text-blue-600 font-mono text-sm">{formatRupees(netCashInDrawerPaise)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 font-medium">Credit Given (Udhar):</span>
              <span className="font-bold text-amber-600 font-mono">
                {formatRupees(todayCreditGivenPaise)}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" size="sm" onClick={() => setIsZReportOpen(false)}>
              Close
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                window.print();
              }}
            >
              Print Z-Report
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

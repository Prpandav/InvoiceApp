'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  Receipt,
  Users,
  Plus,
  ArrowUpRight,
  AlertTriangle,
  Eye,
  FileSpreadsheet,
  Calendar,
  Wallet,
  Building2,
  WifiOff,
  RefreshCw,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { InvoicePrintModal } from '@/components/invoice/InvoicePrintModal';
import { ZReportModal } from '@/components/reports/ZReportModal';
import { useAuth } from '@/context/AuthContext';
import { useStoreData } from '@/hooks/useStoreData';
import { formatRupees, formatDisplayDate, Transaction } from '@invoice/shared';
import { getLastNDaysLocal, getLocalIsoDate, isSameLocalDate } from '@/lib/dates';

export default function DashboardPage() {
  const { user, business } = useAuth();
  const { products, parties, transactions, isSyncing, syncError } = useStoreData();

  const [selectedTxn, setSelectedTxn] = useState<Transaction | null>(null);
  const [isZReportOpen, setIsZReportOpen] = useState(false);

  const today = getLocalIsoDate();

  const metrics = useMemo(() => {
    const activeTodaySales = transactions.filter(
      (t) => t.transactionType === 'SALE' && !t.isVoided && isSameLocalDate(t.date, today)
    );

    const todaySalesPaise = activeTodaySales.reduce((sum, t) => sum + (t.grandTotal || 0), 0);

    // Include BOTH classification alongside CUSTOMER for receivables
    const totalUdharPaise = parties
      .filter((p) => (p.partyType === 'CUSTOMER' || p.partyType === 'BOTH') && p.balance > 0)
      .reduce((sum, p) => sum + p.balance, 0);

    // Strict cash inflow (SALE cash + today's cash settlements + PAYMENT_IN cash) minus cash outflow (EXPENSE + PAYMENT_OUT cash)
    const cashSalesInflow =
      activeTodaySales
        .filter((t) => t.paymentMode === 'CASH')
        .reduce((sum, t) => {
          const otherDaySettlements = (t.settlements || [])
            .filter((s) => !isSameLocalDate(s.date, today))
            .reduce((acc, s) => acc + s.amount, 0);
          return sum + Math.max(0, (t.paidAmount || 0) - otherDaySettlements);
        }, 0) +
      transactions.reduce((sum, t) => {
        if (t.isVoided || t.transactionType !== 'SALE' || isSameLocalDate(t.date, today)) {
          return sum;
        }
        const todayCashSettlements = (t.settlements || [])
          .filter((s) => isSameLocalDate(s.date, today) && s.paymentMode === 'CASH')
          .reduce((acc, s) => acc + s.amount, 0);
        return sum + todayCashSettlements;
      }, 0) +
      transactions
        .filter(
          (t) =>
            t.transactionType === 'PAYMENT_IN' &&
            t.paymentMode === 'CASH' &&
            !t.isVoided &&
            isSameLocalDate(t.date, today)
        )
        .reduce((sum, t) => sum + (t.grandTotal || 0), 0);

    const cashOutflow = transactions
      .filter(
        (t) =>
          (t.transactionType === 'EXPENSE' || t.transactionType === 'PAYMENT_OUT') &&
          t.paymentMode === 'CASH' &&
          !t.isVoided &&
          isSameLocalDate(t.date, today)
      )
      .reduce((sum, t) => sum + (t.grandTotal || 0), 0);

    const netCashInDrawerPaise = Math.max(0, cashSalesInflow - cashOutflow);

    const lowStockCount = products.filter(
      (p) => p.stockQuantity <= (p.lowStockThreshold ?? 5)
    ).length;

    const last7Days = getLastNDaysLocal(7).map(({ dateStr, label }) => {
      const totalPaise = transactions
        .filter(
          (t) => t.transactionType === 'SALE' && !t.isVoided && isSameLocalDate(t.date, dateStr)
        )
        .reduce((sum, t) => sum + (t.grandTotal || 0), 0);
      return { date: dateStr, dayName: label, totalPaise };
    });

    const maxSalesPaise = Math.max(...last7Days.map((d) => d.totalPaise), 100000);

    const recentSales = transactions
      .filter((t) => t.transactionType === 'SALE')
      .slice(0, 6);

    return {
      todaySalesCount: activeTodaySales.length,
      todaySalesPaise,
      totalUdharPaise,
      netCashInDrawerPaise,
      cashSalesInflow,
      cashOutflow,
      lowStockCount,
      last7Days,
      maxSalesPaise,
      recentSales,
    };
  }, [transactions, parties, products, today]);

  const selectedPartyPhone = useMemo(() => {
    if (!selectedTxn?.partyId) return null;
    return parties.find((p) => p.id === selectedTxn.partyId)?.phoneNumber || null;
  }, [selectedTxn, parties]);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-slate-200/80">
        <div>
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-1">
            Store Command Center
          </p>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
            Welcome back, {user?.name || 'Merchant'}
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Daily sales, cash drawer reconciliation, and pending Udhar for {today}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            size="md"
            variant="outline"
            leftIcon={<FileSpreadsheet className="w-4 h-4 text-slate-600" aria-hidden="true" />}
            onClick={() => setIsZReportOpen(true)}
          >
            Day-End Z-Report
          </Button>
          <Link
            href="/invoices/new"
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 active:bg-blue-800 active:scale-[0.98] shadow-sm shadow-blue-500/20 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 transition-all duration-150"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Create Invoice</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Today&apos;s Sales
              </span>
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Receipt className="w-5 h-5" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums tracking-tight">
                {formatRupees(metrics.todaySalesPaise)}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-slate-600">
              {isSyncing ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600" aria-hidden="true" />
                  <span className="text-blue-700">Syncing records...</span>
                </>
              ) : syncError ? (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                  <span className="text-amber-700">Showing cached data</span>
                </>
              ) : (
                <>
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  <span>{metrics.todaySalesCount} active bills today</span>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Outstanding Udhar
              </span>
              <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold text-rose-600 font-mono tabular-nums tracking-tight">
                {formatRupees(metrics.totalUdharPaise)}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-600 font-medium">
              <Link href="/parties" className="text-blue-600 hover:underline font-semibold">
                Open Khata ledger →
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Net Cash in Drawer
              </span>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Wallet className="w-5 h-5" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold text-emerald-700 font-mono tabular-nums tracking-tight">
                {formatRupees(metrics.netCashInDrawerPaise)}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-600 font-medium tabular-nums">
              In {formatRupees(metrics.cashSalesInflow)} · Out {formatRupees(metrics.cashOutflow)}
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Low Stock Alerts
              </span>
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-amber-700 font-mono tabular-nums tracking-tight">
                {metrics.lowStockCount}
              </span>
              <span className="text-xs text-slate-600 font-medium">at or below limit</span>
            </div>
            <div className="mt-2 text-xs font-medium">
              <Link href="/inventory" className="text-blue-600 hover:underline font-semibold">
                View affected inventory →
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Revenue Trend Visual & Business Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="h-full flex flex-col justify-between">
            <CardHeader>
              <div>
                <CardTitle>7-Day Sales Trend</CardTitle>
                <p className="text-xs text-slate-500 mt-0.5">
                  Daily non-voided sales revenue (local time)
                </p>
              </div>
              <div className="text-xs font-semibold text-slate-600 flex items-center gap-1.5 shrink-0">
                <Calendar className="w-4 h-4 text-slate-500" aria-hidden="true" />
                <span>Last 7 Days</span>
              </div>
            </CardHeader>
            <CardContent className="pt-4 pb-6">
              <div
                role="img"
                aria-label="Bar chart showing daily sales totals for the last 7 days"
                className="h-48 flex items-end justify-between gap-2 sm:gap-3 px-1 sm:px-2"
              >
                {metrics.last7Days.map((d, i) => {
                  const rawPercent =
                    d.totalPaise > 0 ? Math.round((d.totalPaise / metrics.maxSalesPaise) * 100) : 0;
                  const heightPercent = d.totalPaise > 0 ? Math.max(rawPercent, 8) : 4;
                  const isToday = i === 6;

                  return (
                    <div
                      key={d.date}
                      title={`${d.date}: ${formatRupees(d.totalPaise)}`}
                      className="flex-1 min-w-0 flex flex-col items-center gap-2 group"
                    >
                      <span className="text-[11px] font-semibold font-mono tabular-nums text-slate-600 group-hover:text-blue-700 transition-colors truncate max-w-full">
                        {d.totalPaise > 0 ? formatRupees(d.totalPaise).replace('.00', '') : '₹0'}
                      </span>
                      <div className="w-full max-w-12 bg-slate-100 rounded-t-xl overflow-hidden flex flex-col justify-end h-32">
                        <div
                          style={{ height: `${heightPercent}%` }}
                          className={`w-full rounded-t-xl transition-all duration-500 ${
                            d.totalPaise === 0
                              ? 'bg-slate-200'
                              : isToday
                                ? 'bg-blue-600 group-hover:bg-blue-700 shadow-sm shadow-blue-500/30'
                                : 'bg-slate-400 group-hover:bg-slate-500'
                          }`}
                        />
                      </div>
                      <span
                        className={`text-xs font-semibold ${
                          isToday ? 'text-blue-700' : 'text-slate-600'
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

        <div>
          <Card className="h-full flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-center gap-2.5 min-w-0">
                <Building2 className="w-5 h-5 text-blue-600 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <CardTitle>Active Storefront</CardTitle>
                  <p className="text-xs text-slate-500 mt-0.5">Synced business profile</p>
                </div>
              </div>
              <Link
                href="/settings"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline px-2 py-1 rounded-lg shrink-0"
              >
                Edit
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Registered Store
                </div>
                <div className="text-sm font-bold text-slate-900 mt-0.5 truncate">
                  {business?.businessName || 'Complete Store Setup in Settings'}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  GSTIN / Tax ID
                </div>
                <div className="text-xs font-bold font-mono text-slate-800 mt-0.5">
                  {business?.gstin || 'Unregistered Dealer (URP)'}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Registered State
                </div>
                <div className="text-xs font-semibold text-slate-800 mt-0.5">
                  State Code: {business?.stateCode || '24'}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Sales Ledger */}
      <Card>
        <CardHeader className="flex-col sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <Receipt className="w-5 h-5 text-blue-600 shrink-0" aria-hidden="true" />
            <div>
              <CardTitle>Recent Sales Invoices</CardTitle>
              <p className="text-xs text-slate-500 mt-0.5">Latest 6 sales bills across devices</p>
            </div>
          </div>
          <Link
            href="/invoices"
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors w-fit"
          >
            <span>View All Invoices</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {metrics.recentSales.length === 0 ? (
            <div className="py-12 px-6 text-center">
              <Receipt className="w-9 h-9 text-slate-300 mx-auto mb-2.5" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-700">No sales invoices yet</p>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Create your first GST bill to see live metrics and recent activity here.
              </p>
              <Link
                href="/invoices/new"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Create First Bill</span>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="px-6 py-3">Invoice #</th>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Customer</th>
                    <th className="px-6 py-3">Mode</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Grand Total</th>
                    <th className="px-6 py-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {metrics.recentSales.map((txn) => (
                    <tr key={txn.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-3.5 font-bold font-mono text-blue-700">
                        {txn.invoiceNumber || txn.id}
                      </td>
                      <td className="px-6 py-3.5 text-slate-600 font-medium whitespace-nowrap">
                        {formatDisplayDate(txn.date)}
                      </td>
                      <td className="px-6 py-3.5 font-semibold text-slate-900">
                        {txn.partyName || 'Customer'}
                      </td>
                      <td className="px-6 py-3.5">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 font-mono text-[11px] font-semibold text-slate-700">
                          {txn.paymentMode || 'CASH'}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        <Badge
                          variant={
                            txn.isVoided
                              ? 'danger'
                              : txn.status === 'PAID'
                                ? 'success'
                                : txn.status === 'PARTIAL'
                                  ? 'warning'
                                  : 'danger'
                          }
                        >
                          {txn.isVoided ? 'VOIDED' : txn.status}
                        </Badge>
                      </td>
                      <td className="px-6 py-3.5 text-right font-bold font-mono tabular-nums text-slate-900">
                        {formatRupees(txn.grandTotal)}
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedTxn(txn)}
                          aria-label={`Preview invoice ${txn.invoiceNumber || txn.id}`}
                          title="Preview & print invoice"
                          className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500/40 transition-colors cursor-pointer"
                        >
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Unified Print & Preview Modal */}
      <InvoicePrintModal
        isOpen={Boolean(selectedTxn)}
        onClose={() => setSelectedTxn(null)}
        invoice={selectedTxn}
        business={business}
        partyPhone={selectedPartyPhone}
      />

      {/* Unified Day-End Z-Report Modal */}
      <ZReportModal
        isOpen={isZReportOpen}
        onClose={() => setIsZReportOpen(false)}
        transactions={transactions}
        business={business}
      />
    </div>
  );
}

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
import { SalesTrendChart } from '@/components/charts/SalesTrendChart';
import { Tabs } from '@/components/ui/Tabs';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/context/AuthContext';
import { useStoreData } from '@/hooks/useStoreData';
import { formatRupees, formatDisplayDate, Transaction } from '@invoice/shared';
import { getLastNDaysLocal, getLocalIsoDate, isSameLocalDate } from '@/lib/dates';

export default function DashboardPage() {
  const { user, business } = useAuth();
  const { products, parties, transactions, isSyncing, syncError } = useStoreData();

  const [selectedTxn, setSelectedTxn] = useState<Transaction | null>(null);
  const [isZReportOpen, setIsZReportOpen] = useState(false);
  const [trendRange, setTrendRange] = useState<'7' | '14' | '30'>('7');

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

    const daysCount = Number(trendRange);
    const trendData = getLastNDaysLocal(daysCount).map(({ dateStr, label }) => {
      const totalPaise = transactions
        .filter(
          (t) => t.transactionType === 'SALE' && !t.isVoided && isSameLocalDate(t.date, dateStr)
        )
        .reduce((sum, t) => sum + (t.grandTotal || 0), 0);
      return {
        date: dateStr,
        label: daysCount === 7 ? label : dateStr.slice(5),
        totalPaise,
      };
    });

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
      trendData,
      recentSales,
    };
  }, [transactions, parties, products, today, trendRange]);

  const selectedPartyPhone = useMemo(() => {
    if (!selectedTxn?.partyId) return null;
    return parties.find((p) => p.id === selectedTxn.partyId)?.phoneNumber || null;
  }, [selectedTxn, parties]);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-1">
            Store Command Center
          </p>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Welcome back, {user?.name || 'Merchant'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Daily sales, cash drawer reconciliation, and pending Udhar for {today}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            size="md"
            variant="outline"
            leftIcon={<FileSpreadsheet className="w-4 h-4 text-slate-600 dark:text-slate-400" aria-hidden="true" />}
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
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Today&apos;s Sales
              </span>
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <Receipt className="w-5 h-5" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums tracking-tight">
                {formatRupees(metrics.todaySalesPaise)}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
              {isSyncing ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600 dark:text-blue-400" aria-hidden="true" />
                  <span className="text-blue-700 dark:text-blue-300">Syncing records...</span>
                </>
              ) : syncError ? (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  <span className="text-amber-700 dark:text-amber-300">Showing cached data</span>
                </>
              ) : (
                <>
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>{metrics.todaySalesCount} active bills today</span>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Outstanding Udhar
              </span>
              <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold text-rose-600 dark:text-rose-400 tabular-nums tracking-tight">
                {formatRupees(metrics.totalUdharPaise)}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-600 dark:text-slate-400 font-medium">
              <Link href="/parties" className="text-blue-600 dark:text-blue-400 hover:underline font-semibold">
                Open Khata ledger →
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Net Cash in Drawer
              </span>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Wallet className="w-5 h-5" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums tracking-tight">
                {formatRupees(metrics.netCashInDrawerPaise)}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-600 dark:text-slate-400 font-medium tabular-nums">
              In {formatRupees(metrics.cashSalesInflow)} · Out {formatRupees(metrics.cashOutflow)}
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Low Stock Alerts
              </span>
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-amber-700 dark:text-amber-400 tabular-nums tracking-tight">
                {metrics.lowStockCount}
              </span>
              <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">at or below limit</span>
            </div>
            <div className="mt-2 text-xs font-medium">
              <Link href="/inventory" className="text-blue-600 dark:text-blue-400 hover:underline font-semibold">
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
            <CardHeader className="flex-col sm:flex-row sm:items-center">
              <div>
                <CardTitle>{trendRange}-Day Sales Trend</CardTitle>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Daily non-voided sales revenue (local time)
                </p>
              </div>
              <Tabs
                ariaLabel="Sales trend timeframe"
                value={trendRange}
                onChange={setTrendRange}
                options={[
                  { value: '7', label: '7D' },
                  { value: '14', label: '14D' },
                  { value: '30', label: '30D' },
                ]}
              />
            </CardHeader>
            <CardContent className="pt-4 pb-5">
              <SalesTrendChart data={metrics.trendData} />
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
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Synced business profile</p>
                </div>
              </div>
              <Link
                href="/settings"
                className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 hover:underline px-2 py-1 rounded-lg shrink-0"
              >
                Edit
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/80">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Registered Store
                </div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1 truncate">
                  {business?.businessName || 'Complete Store Setup in Settings'}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/80">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  GSTIN / Tax ID
                </div>
                <div className="text-sm font-semibold font-mono text-slate-800 dark:text-slate-200 mt-1">
                  {business?.gstin || 'Unregistered Dealer (URP)'}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/80">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Registered State
                </div>
                <div className="text-sm font-medium text-slate-800 dark:text-slate-200 mt-1">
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
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Latest 6 sales bills across devices</p>
            </div>
          </div>
          <Link
            href="/invoices"
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors w-fit"
          >
            <span>View All Invoices</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {metrics.recentSales.length === 0 ? (
            <EmptyState
              icon={<Receipt className="w-6 h-6" aria-hidden="true" />}
              title="No sales invoices yet"
              description="Create your first GST bill to see live metrics and recent activity here."
              action={
                <Link
                  href="/invoices/new"
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Create First Bill</span>
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <th className="px-6 py-3.5">Invoice #</th>
                    <th className="px-6 py-3.5">Date</th>
                    <th className="px-6 py-3.5">Customer</th>
                    <th className="px-6 py-3.5">Mode</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Grand Total</th>
                    <th className="px-6 py-3.5 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {metrics.recentSales.map((txn) => (
                    <tr key={txn.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors">
                      <td className="px-6 py-3.5 font-semibold font-mono text-blue-700 dark:text-blue-400">
                        {txn.invoiceNumber || txn.id}
                      </td>
                      <td className="px-6 py-3.5 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {formatDisplayDate(txn.date)}
                      </td>
                      <td className="px-6 py-3.5 font-medium text-slate-900 dark:text-slate-100">
                        {txn.partyName || 'Customer'}
                      </td>
                      <td className="px-6 py-3.5">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono text-xs font-medium text-slate-700 dark:text-slate-300">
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
                      <td className="px-6 py-3.5 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatRupees(txn.grandTotal)}
                      </td>
                      <td className="px-6 py-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedTxn(txn)}
                          aria-label={`Preview invoice ${txn.invoiceNumber || txn.id}`}
                          title="Preview & print invoice"
                          className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500/40 transition-colors cursor-pointer"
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

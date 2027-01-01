'use client';

import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  Printer,
  Calendar,
  CreditCard,
  Building2,
  TrendingUp,
  Percent,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ZReportModal } from '@/components/reports/ZReportModal';
import { PaymentSplitChart } from '@/components/charts/PaymentSplitChart';
import { useToast } from '@/components/ui/Toast';
import { useStoreData } from '@/hooks/useStoreData';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { formatRupees, formatDisplayDate } from '@invoice/shared';
import { downloadCsv } from '@/lib/csv';
import { getLocalIsoDate } from '@/lib/dates';

export default function ReportsPage() {
  const { business } = useAuth();
  const { transactions, parties } = useStoreData();
  const toast = useToast();

  const currentMonth = getLocalIsoDate().slice(0, 7); // YYYY-MM
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);
  const [isExporting, setIsExporting] = useState(false);
  const [isZReportOpen, setIsZReportOpen] = useState(false);

  const partyById = useMemo(() => {
    const map = new Map<string, (typeof parties)[number]>();
    parties.forEach((p) => map.set(p.id, p));
    return map;
  }, [parties]);

  const stats = useMemo(() => {
    const activeSales = transactions.filter((t) => {
      if (t.transactionType !== 'SALE' || t.isVoided) return false;
      if (selectedMonth === 'ALL') return true;
      return getLocalIsoDate(t.date).startsWith(selectedMonth);
    });

    const totalSalesPaise = activeSales.reduce((sum, t) => sum + (t.grandTotal || 0), 0);
    const totalCgstPaise = activeSales.reduce((sum, t) => sum + (t.cgstAmount || 0), 0);
    const totalSgstPaise = activeSales.reduce((sum, t) => sum + (t.sgstAmount || 0), 0);
    const totalIgstPaise = activeSales.reduce((sum, t) => sum + (t.igstAmount || 0), 0);
    const totalGstPaise = totalCgstPaise + totalSgstPaise + totalIgstPaise;

    const byMode = {
      UPI: 0,
      CASH: 0,
      CARD: 0,
      BANK_TRANSFER: 0,
      CREDIT: 0,
    };

    activeSales.forEach((t) => {
      const mode = t.paymentMode || 'CASH';
      if (mode in byMode) {
        byMode[mode as keyof typeof byMode] += t.grandTotal || 0;
      } else {
        byMode.CASH += t.grandTotal || 0;
      }
    });

    return {
      activeSales,
      totalSalesPaise,
      totalCgstPaise,
      totalSgstPaise,
      totalIgstPaise,
      totalGstPaise,
      byMode,
    };
  }, [transactions, selectedMonth]);

  const handleLocalFallbackExport = () => {
    const headers = [
      'Category',
      'GSTIN/UIN of Recipient',
      'Receiver Name',
      'Invoice Number',
      'Invoice Date',
      'Place Of Supply',
      'Taxable Value (Rs)',
      'Effective GST Rate (%)',
      'CGST (Rs)',
      'SGST (Rs)',
      'IGST (Rs)',
      'Invoice Value (Rs)',
    ];

    const rows = stats.activeSales.map((t) => {
      const party = t.partyId ? partyById.get(t.partyId) : undefined;
      const gstin = party?.gstin || 'URP';
      const category = party?.gstin ? 'B2B' : 'B2CS';
      const posCode = t.placeOfSupplyStateCode || party?.stateCode || business?.stateCode || '24';
      const totalTax = (t.cgstAmount || 0) + (t.sgstAmount || 0) + (t.igstAmount || 0);
      const effectiveRate = t.subtotal > 0 ? ((totalTax / t.subtotal) * 100).toFixed(2) : '0.00';

      return [
        category,
        gstin,
        t.partyName || party?.name || 'Customer',
        t.invoiceNumber || t.id,
        formatDisplayDate(t.date),
        posCode,
        ((t.subtotal || 0) / 100).toFixed(2),
        effectiveRate,
        ((t.cgstAmount || 0) / 100).toFixed(2),
        ((t.sgstAmount || 0) / 100).toFixed(2),
        ((t.igstAmount || 0) / 100).toFixed(2),
        ((t.grandTotal || 0) / 100).toFixed(2),
      ];
    });

    const safeName = (business?.businessName || 'Business').replace(/[^a-zA-Z0-9_-]/g, '_');
    const suffix = selectedMonth === 'ALL' ? 'ALL' : selectedMonth;
    downloadCsv(`GSTR1_${safeName}_${suffix}.csv`, headers, rows);
  };

  const handleExportGstr1 = async () => {
    if (stats.activeSales.length === 0) {
      toast.warning('No sales to export', 'No active invoices exist in the selected period.');
      return;
    }

    // Use real server-side GSTR-1 export (includes HSN summary) when a specific month is selected
    if (business?.id && selectedMonth !== 'ALL') {
      const [year, month] = selectedMonth.split('-');
      try {
        setIsExporting(true);
        const res = await api.get(`/reports/gstr1/${business.id}?month=${month}&year=${year}`, {
          responseType: 'blob',
        });
        const url = URL.createObjectURL(res.data);
        const link = document.createElement('a');
        link.href = url;
        link.download = `GSTR1_${month}_${year}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        toast.success('Official GSTR-1 CSV exported', `Downloaded GSTR1_${month}_${year}.csv with HSN summary.`);
        return;
      } catch (err) {
        console.warn('Server GSTR-1 export unavailable, using local export:', err);
      } finally {
        setIsExporting(false);
      }
    }

    handleLocalFallbackExport();
    toast.success('GSTR-1 CSV exported', `${stats.activeSales.length} active sales invoices included.`);
  };

  const paymentChannels = [
    { label: 'UPI Payments', amount: stats.byMode.UPI, color: '#10b981', barClass: 'bg-emerald-500' },
    { label: 'Cash Sales', amount: stats.byMode.CASH, color: '#3b82f6', barClass: 'bg-blue-500' },
    { label: 'Card Payments', amount: stats.byMode.CARD, color: '#6366f1', barClass: 'bg-indigo-500' },
    { label: 'Bank Transfer', amount: stats.byMode.BANK_TRANSFER, color: '#8b5cf6', barClass: 'bg-violet-500' },
    { label: 'Customer Credit (Udhar)', amount: stats.byMode.CREDIT, color: '#f43f5e', barClass: 'bg-rose-500' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Reports &amp; Tax Compliance
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Period analytics, payment channel split, Day-End Z-Reports, and GSTR-1 CSV export.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 h-9">
            <Calendar className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
            <input
              type="month"
              aria-label="Filter reports by month"
              value={selectedMonth === 'ALL' ? '' : selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value || 'ALL')}
              className="bg-transparent text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-hidden"
            />
            {selectedMonth !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSelectedMonth('ALL')}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                All
              </button>
            )}
          </div>
          <Button
            size="sm"
            variant="outline"
            isLoading={isExporting}
            leftIcon={<Download className="w-4 h-4" aria-hidden="true" />}
            onClick={handleExportGstr1}
          >
            Export GSTR-1 CSV
          </Button>
          <Button
            size="sm"
            variant="primary"
            leftIcon={<Printer className="w-4 h-4" aria-hidden="true" />}
            onClick={() => setIsZReportOpen(true)}
          >
            Day-End Z-Report
          </Button>
        </div>
      </div>

      {/* Aggregate KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Gross Turnover
              </span>
              <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100 tracking-tight">
                {formatRupees(stats.totalSalesPaise)}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-600 dark:text-slate-400 font-medium">
              {stats.activeSales.length} active bills · {selectedMonth === 'ALL' ? 'All time' : selectedMonth}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Total GST Collected
              </span>
              <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                <Percent className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold tabular-nums text-purple-700 dark:text-purple-400 tracking-tight">
                {formatRupees(stats.totalGstPaise)}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-600 dark:text-slate-400 font-medium">
              CGST + SGST + IGST liability
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Digital Collections
              </span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CreditCard className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400 tracking-tight">
                {formatRupees(
                  stats.byMode.UPI + stats.byMode.CARD + stats.byMode.BANK_TRANSFER
                )}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-600 dark:text-slate-400 font-medium">
              UPI, Card &amp; Bank transfers
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Credit Sales (Udhar)
              </span>
              <div className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400 tracking-tight">
                {formatRupees(stats.byMode.CREDIT)}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-600 dark:text-slate-400 font-medium">
              Billed on customer credit mode
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
              <div>
                <CardTitle>Government GST Breakdown</CardTitle>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Audit summary for GST portal tax remittance
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 text-sm">
              <span className="font-medium text-slate-700 dark:text-slate-200">Central Tax (CGST)</span>
              <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {formatRupees(stats.totalCgstPaise)}
              </span>
            </div>
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 text-sm">
              <span className="font-medium text-slate-700 dark:text-slate-200">State Tax (SGST)</span>
              <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {formatRupees(stats.totalSgstPaise)}
              </span>
            </div>
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 text-sm">
              <span className="font-medium text-slate-700 dark:text-slate-200">Integrated Tax (IGST - Interstate)</span>
              <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {formatRupees(stats.totalIgstPaise)}
              </span>
            </div>
            <div className="flex items-center justify-between p-4 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-sm font-semibold text-blue-900 dark:text-blue-200">
              <span>Total Tax Payable</span>
              <span className="tabular-nums text-base font-bold text-blue-700 dark:text-blue-300">
                {formatRupees(stats.totalGstPaise)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <BarChart3 className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0" aria-hidden="true" />
              <div>
                <CardTitle>Payment Mode Distribution</CardTitle>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  All 5 payment channels across selected period
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <PaymentSplitChart data={paymentChannels} />

            <div className="space-y-3 pt-1">
              {paymentChannels.map((ch) => {
                const pct =
                  stats.totalSalesPaise > 0
                    ? Math.round((ch.amount / stats.totalSalesPaise) * 100)
                    : 0;
                return (
                  <div key={ch.label} className="space-y-1">
                    <div className="flex justify-between gap-2 text-xs font-semibold">
                      <span className="text-slate-700 dark:text-slate-300 flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${ch.barClass}`} aria-hidden="true" />
                        {ch.label}
                      </span>
                      <span className="text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                        {formatRupees(ch.amount)}{' '}
                        <span className="text-slate-500 dark:text-slate-400 font-normal">({pct}%)</span>
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={ch.label}
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden"
                    >
                      <div
                        className={`${ch.barClass} h-2 rounded-full transition-all duration-500`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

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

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
import { useToast } from '@/components/ui/Toast';
import { useStoreData } from '@/hooks/useStoreData';
import { useAuth } from '@/context/AuthContext';
import { formatRupees, formatDisplayDate } from '@invoice/shared';
import { downloadCsv } from '@/lib/csv';
import { getLocalIsoDate } from '@/lib/dates';

export default function ReportsPage() {
  const { business } = useAuth();
  const { transactions, parties } = useStoreData();
  const toast = useToast();

  const [isZReportOpen, setIsZReportOpen] = useState(false);

  const partyById = useMemo(() => {
    const map = new Map<string, (typeof parties)[number]>();
    parties.forEach((p) => map.set(p.id, p));
    return map;
  }, [parties]);

  const stats = useMemo(() => {
    const activeSales = transactions.filter(
      (t) => t.transactionType === 'SALE' && !t.isVoided
    );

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
  }, [transactions]);

  const handleExportGstr1 = () => {
    if (stats.activeSales.length === 0) {
      toast.warning('No sales to export', 'Create an active sales invoice before exporting GSTR-1.');
      return;
    }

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
    downloadCsv(`GSTR1_${safeName}_${getLocalIsoDate()}.csv`, headers, rows);
    toast.success('GSTR-1 CSV exported', `${stats.activeSales.length} active sales invoices included.`);
  };

  const paymentChannels = [
    { label: 'UPI Payments', amount: stats.byMode.UPI, color: 'bg-emerald-500' },
    { label: 'Cash Sales', amount: stats.byMode.CASH, color: 'bg-blue-500' },
    { label: 'Card Payments', amount: stats.byMode.CARD, color: 'bg-indigo-500' },
    { label: 'Bank Transfer', amount: stats.byMode.BANK_TRANSFER, color: 'bg-violet-500' },
    { label: 'Customer Credit (Udhar)', amount: stats.byMode.CREDIT, color: 'bg-rose-500' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200/80">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Reports &amp; Tax Compliance
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Day-End Z-Reports, payment channel share, and GSTR-1 CSV export.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            size="sm"
            variant="outline"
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
            Run Day-End Z-Report
          </Button>
        </div>
      </div>

      {/* Aggregate KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Gross Turnover
              </span>
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 tracking-tight">
                {formatRupees(stats.totalSalesPaise)}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-600 font-medium">
              {stats.activeSales.length} active sales invoices
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Total GST Collected
              </span>
              <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                <Percent className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold font-mono tabular-nums text-purple-700 tracking-tight">
                {formatRupees(stats.totalGstPaise)}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-600 font-medium">
              CGST + SGST + IGST liability
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Digital Collections
              </span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CreditCard className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold font-mono tabular-nums text-emerald-700 tracking-tight">
                {formatRupees(
                  stats.byMode.UPI + stats.byMode.CARD + stats.byMode.BANK_TRANSFER
                )}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-600 font-medium">
              UPI, Card &amp; Bank transfers
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Credit Sales (Udhar)
              </span>
              <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold font-mono tabular-nums text-rose-600 tracking-tight">
                {formatRupees(stats.byMode.CREDIT)}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-600 font-medium">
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
              <Building2 className="w-5 h-5 text-blue-600 shrink-0" aria-hidden="true" />
              <div>
                <CardTitle>Government GST Breakdown</CardTitle>
                <p className="text-xs text-slate-500 mt-0.5">
                  Audit summary for GST portal tax remittance
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs">
              <span className="font-semibold text-slate-700">Central Tax (CGST)</span>
              <span className="font-mono tabular-nums font-bold text-slate-900">
                {formatRupees(stats.totalCgstPaise)}
              </span>
            </div>
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs">
              <span className="font-semibold text-slate-700">State Tax (SGST)</span>
              <span className="font-mono tabular-nums font-bold text-slate-900">
                {formatRupees(stats.totalSgstPaise)}
              </span>
            </div>
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs">
              <span className="font-semibold text-slate-700">Integrated Tax (IGST - Interstate)</span>
              <span className="font-mono tabular-nums font-bold text-slate-900">
                {formatRupees(stats.totalIgstPaise)}
              </span>
            </div>
            <div className="flex items-center justify-between p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs font-bold text-blue-900">
              <span>Total Tax Payable</span>
              <span className="font-mono tabular-nums text-sm text-blue-700">
                {formatRupees(stats.totalGstPaise)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <BarChart3 className="w-5 h-5 text-purple-600 shrink-0" aria-hidden="true" />
              <div>
                <CardTitle>Payment Mode Distribution</CardTitle>
                <p className="text-xs text-slate-500 mt-0.5">
                  All 5 payment channels across active sales
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {paymentChannels.map((ch) => {
              const pct =
                stats.totalSalesPaise > 0
                  ? Math.round((ch.amount / stats.totalSalesPaise) * 100)
                  : 0;
              return (
                <div key={ch.label} className="space-y-1.5">
                  <div className="flex justify-between gap-2 text-xs font-semibold">
                    <span className="text-slate-700">{ch.label}</span>
                    <span className="text-slate-900 font-mono tabular-nums">
                      {formatRupees(ch.amount)}{' '}
                      <span className="text-slate-500 font-normal">({pct}%)</span>
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={ch.label}
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden"
                  >
                    <div
                      className={`${ch.color} h-2.5 rounded-full transition-all duration-500`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Unified Day-End Z-Report Modal (today only, matching Dashboard) */}
      <ZReportModal
        isOpen={isZReportOpen}
        onClose={() => setIsZReportOpen(false)}
        transactions={transactions}
        business={business}
      />
    </div>
  );
}

'use client';

import React, { useState } from 'react';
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
import { Modal } from '@/components/ui/Modal';
import { useStoreData } from '@/hooks/useStoreData';
import { useAuth } from '@/context/AuthContext';
import { formatRupees, formatDisplayDate } from '@invoice/shared';

export default function ReportsPage() {
  const { business } = useAuth();
  const { transactions } = useStoreData();

  const [isZReportOpen, setIsZReportOpen] = useState(false);

  // Financial aggregates (Strictly active non-voided sales)
  const activeSales = transactions.filter(
    (t) => t.transactionType === 'SALE' && !t.isVoided
  );

  const totalSalesPaise = activeSales.reduce((sum, t) => sum + t.grandTotal, 0);

  const totalCgstPaise = activeSales.reduce((sum, t) => sum + (t.cgstAmount || 0), 0);
  const totalSgstPaise = activeSales.reduce((sum, t) => sum + (t.sgstAmount || 0), 0);
  const totalIgstPaise = activeSales.reduce((sum, t) => sum + (t.igstAmount || 0), 0);
  const totalGstPaise = totalCgstPaise + totalSgstPaise + totalIgstPaise;

  const cashSalesPaise = activeSales
    .filter((t) => t.paymentMode === 'CASH')
    .reduce((sum, t) => sum + t.grandTotal, 0);

  const upiSalesPaise = activeSales
    .filter((t) => t.paymentMode === 'UPI')
    .reduce((sum, t) => sum + t.grandTotal, 0);

  const creditSalesPaise = activeSales
    .filter((t) => t.paymentMode === 'CREDIT')
    .reduce((sum, t) => sum + t.grandTotal, 0);

  // GSTR-1 CSV Export compliant with Indian GST portal
  const handleExportGstr1 = () => {
    const headers = [
      'GSTIN/UIN of Recipient',
      'Receiver Name',
      'Invoice Number',
      'Invoice Date',
      'Invoice Value',
      'Place Of Supply',
      'Reverse Charge',
      'Applicable % of Tax Rate',
      'Invoice Type',
      'E-Commerce GSTIN',
      'Rate',
      'Taxable Value',
      'Cess Amount',
    ];

    const rows = activeSales.map((t) => [
        'URP', // Unregistered Person or party GSTIN
        `"${t.partyName || 'Consumer'}"`,
        t.invoiceNumber || t.id,
        formatDisplayDate(t.date),
        (t.grandTotal / 100).toFixed(2),
        business?.stateCode ? `${business.stateCode}-State` : '24-Gujarat',
        'N',
        '',
        'Regular',
        '',
        '18.00',
        (t.subtotal / 100).toFixed(2),
        '0.00',
      ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `GSTR1_${business?.businessName || 'Business'}_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Reports & Tax Compliance
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Day-End Z-Reports, cash reconciliation, and GSTR-1 filing export.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            size="sm"
            variant="outline"
            leftIcon={<Download className="w-4 h-4" />}
            onClick={handleExportGstr1}
          >
            Export GSTR-1 CSV
          </Button>
          <Button
            size="sm"
            variant="primary"
            leftIcon={<Printer className="w-4 h-4" />}
            onClick={() => setIsZReportOpen(true)}
          >
            Run Z-Report
          </Button>
        </div>
      </div>

      {/* Aggregate KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Gross Turnover</span>
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-black text-slate-900 tracking-tight">
                {formatRupees(totalSalesPaise)}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-500 font-medium">
              Total invoiced volume across all devices
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total GST Collected</span>
              <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <Percent className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-black text-purple-600 tracking-tight">
                {formatRupees(totalGstPaise)}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-500 font-medium">
              CGST + SGST + IGST liability
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">UPI / Online Collections</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CreditCard className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-black text-emerald-700 tracking-tight">
                {formatRupees(upiSalesPaise)}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-500 font-medium">
              Direct to bank settlement
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Credit Ledger (Udhar)</span>
              <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <Calendar className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-black text-rose-600 tracking-tight">
                {formatRupees(creditSalesPaise)}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-500 font-medium">
              Sales on customer credit term
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Two Column Layout: Tax Breakdown & Payment Mode Share */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* GST Audit Breakdown */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <Building2 className="w-5 h-5 text-blue-600" />
              <div>
                <CardTitle>Government GST Breakdown</CardTitle>
                <p className="text-xs text-slate-400 mt-0.5">Audit summary for GST portal tax remittance</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200/60 text-xs">
              <span className="font-bold text-slate-700">Central Tax (CGST)</span>
              <span className="font-mono font-black text-slate-900">{formatRupees(totalCgstPaise)}</span>
            </div>
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200/60 text-xs">
              <span className="font-bold text-slate-700">State Tax (SGST)</span>
              <span className="font-mono font-black text-slate-900">{formatRupees(totalSgstPaise)}</span>
            </div>
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200/60 text-xs">
              <span className="font-bold text-slate-700">Integrated Tax (IGST - Interstate)</span>
              <span className="font-mono font-black text-slate-900">{formatRupees(totalIgstPaise)}</span>
            </div>
            <div className="flex items-center justify-between p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs font-black text-blue-900">
              <span>Total Tax Payable</span>
              <span className="font-mono text-sm text-blue-700">{formatRupees(totalGstPaise)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Payment Channels Split */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <BarChart3 className="w-5 h-5 text-purple-600" />
              <div>
                <CardTitle>Payment Mode Distribution</CardTitle>
                <p className="text-xs text-slate-400 mt-0.5">Share of cash vs digital channels</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-slate-600">UPI Payments</span>
                <span className="text-slate-900 font-mono">{formatRupees(upiSalesPaise)}</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-emerald-500 h-2.5 rounded-full"
                  style={{
                    width: `${totalSalesPaise > 0 ? (upiSalesPaise / totalSalesPaise) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-slate-600">Cash in Drawer</span>
                <span className="text-slate-900 font-mono">{formatRupees(cashSalesPaise)}</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-blue-500 h-2.5 rounded-full"
                  style={{
                    width: `${totalSalesPaise > 0 ? (cashSalesPaise / totalSalesPaise) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-slate-600">Customer Credit (Udhar)</span>
                <span className="text-slate-900 font-mono">{formatRupees(creditSalesPaise)}</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-rose-500 h-2.5 rounded-full"
                  style={{
                    width: `${totalSalesPaise > 0 ? (creditSalesPaise / totalSalesPaise) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Z-Report Modal */}
      <Modal
        isOpen={isZReportOpen}
        onClose={() => setIsZReportOpen(false)}
        title="Day-End Cash & Register Z-Report"
        description="Daily closing report for physical store reconciliation"
        maxWidth="lg"
      >
        <div className="space-y-5 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-center font-mono">
            <div className="font-bold text-sm text-slate-900">
              {business?.businessName || 'InvoiceApp Storefront'}
            </div>
            <div className="text-slate-500 text-[11px] mt-0.5">
              Z-Report Generated: {new Date().toLocaleString()}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 font-semibold">Opening Cash:</span>
              <span className="font-mono font-bold text-slate-900">₹0.00</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 font-semibold">Cash Sales Collected:</span>
              <span className="font-mono font-bold text-emerald-600">{formatRupees(cashSalesPaise)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 font-semibold">UPI / Bank Received:</span>
              <span className="font-mono font-bold text-blue-600">{formatRupees(upiSalesPaise)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 font-semibold">Total Net Invoiced:</span>
              <span className="font-mono font-black text-slate-900">{formatRupees(totalSalesPaise)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500 font-semibold">GST Collected to Remit:</span>
              <span className="font-mono font-bold text-purple-600">{formatRupees(totalGstPaise)}</span>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" size="sm" onClick={() => setIsZReportOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Printer className="w-4 h-4" />}
              onClick={() => window.print()}
            >
              Print Z-Report
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

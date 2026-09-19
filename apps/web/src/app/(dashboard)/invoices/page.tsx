'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Receipt,
  Plus,
  Search,
  Download,
  Eye,
  Printer,
  Share2,
  FileText,
  Calendar,
  CreditCard,
} from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { SlideOver } from '@/components/ui/SlideOver';
import { InvoicePrintModal } from '@/components/invoice/InvoicePrintModal';
import { useStoreData } from '@/hooks/useStoreData';
import { useAuth } from '@/context/AuthContext';
import {
  formatRupees,
  formatDisplayDate,
  Transaction,
  TransactionStatus,
} from '@invoice/shared';

export default function InvoicesPage() {
  const { business } = useAuth();
  const { transactions } = useStoreData();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | TransactionStatus>('ALL');
  const [selectedInvoice, setSelectedInvoice] = useState<Transaction | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      const matchesStatus =
        statusFilter === 'ALL' ? true : t.status === statusFilter;

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (t.invoiceNumber && t.invoiceNumber.toLowerCase().includes(q)) ||
        (t.partyName && t.partyName.toLowerCase().includes(q)) ||
        (t.paymentMode && t.paymentMode.toLowerCase().includes(q));

      return matchesStatus && matchesSearch;
    });
  }, [transactions, statusFilter, searchQuery]);

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      'Invoice Number',
      'Date',
      'Customer Name',
      'Type',
      'Payment Mode',
      'Status',
      'Subtotal (Rs)',
      'Tax Amount (Rs)',
      'Grand Total (Rs)',
      'Paid Amount (Rs)',
    ];

    const rows = filteredTransactions.map((t) => [
      t.invoiceNumber || t.id,
      formatDisplayDate(t.date),
      `"${t.partyName || 'Cash Customer'}"`,
      t.transactionType,
      t.paymentMode,
      t.status,
      (t.subtotal / 100).toFixed(2),
      ((t.cgstAmount + t.sgstAmount + t.igstAmount) / 100).toFixed(2),
      (t.grandTotal / 100).toFixed(2),
      (t.paidAmount / 100).toFixed(2),
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `Invoices_${business?.businessName || 'Store'}_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // WhatsApp share generator
  const handleWhatsAppShare = (t: Transaction) => {
    const storeName = business?.businessName || 'Our Store';
    const amount = formatRupees(t.grandTotal);
    const text = encodeURIComponent(
      `Dear ${t.partyName || 'Customer'}, thank you for shopping at *${storeName}*! Your bill ${t.invoiceNumber || t.id} for *${amount}* (${t.status}) is confirmed. Have a great day!`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Invoices & Sales Ledger
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time multi-device ledger, tax breakdown, and customer receipts.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            size="sm"
            variant="outline"
            leftIcon={<Download className="w-4 h-4" />}
            onClick={handleExportCSV}
          >
            Export CSV
          </Button>
          <Link href="/invoices/new">
            <Button size="sm" variant="primary" leftIcon={<Plus className="w-4 h-4" />}>
              + Create Bill
            </Button>
          </Link>
        </div>
      </div>

      {/* High-density Main Card */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Status Filter Tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
            {(['ALL', 'PAID', 'PARTIAL', 'UNPAID'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  statusFilter === tab
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {tab === 'ALL' ? 'All Invoices' : tab}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Search by bill #, customer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-9 pr-3 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all"
            />
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="px-6 py-3.5">Invoice #</th>
                  <th className="px-6 py-3.5">Date</th>
                  <th className="px-6 py-3.5">Customer Name</th>
                  <th className="px-6 py-3.5">Payment Mode</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Tax (GST)</th>
                  <th className="px-6 py-3.5 text-right">Total Amount</th>
                  <th className="px-6 py-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-slate-400">
                      <Receipt className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                      <p className="font-semibold text-slate-600">No invoices found</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Try adjusting your search query or status filter.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((t) => {
                    const totalTaxPaise =
                      (t.cgstAmount || 0) + (t.sgstAmount || 0) + (t.igstAmount || 0);

                    return (
                      <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-6 py-3.5 font-bold font-mono text-blue-600">
                          {t.invoiceNumber || t.id}
                        </td>
                        <td className="px-6 py-3.5 text-slate-500 font-medium whitespace-nowrap">
                          {formatDisplayDate(t.date)}
                        </td>
                        <td className="px-6 py-3.5 font-bold text-slate-900">
                          {t.partyName || 'Cash Customer'}
                        </td>
                        <td className="px-6 py-3.5">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 font-mono text-[10px] font-bold text-slate-700">
                            {t.paymentMode}
                          </span>
                        </td>
                        <td className="px-6 py-3.5">
                          <Badge
                            variant={
                              t.status === 'PAID'
                                ? 'success'
                                : t.status === 'PARTIAL'
                                ? 'warning'
                                : 'danger'
                            }
                          >
                            {t.status}
                          </Badge>
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono text-slate-500">
                          {formatRupees(totalTaxPaise)}
                        </td>
                        <td className="px-6 py-3.5 text-right font-black text-slate-900">
                          {formatRupees(t.grandTotal)}
                        </td>
                        <td className="px-6 py-3.5 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setSelectedInvoice(t)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                              title="Inspect invoice details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleWhatsAppShare(t)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors"
                              title="Share on WhatsApp"
                            >
                              <Share2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Slide-over Drawer for Selected Invoice */}
      <SlideOver
        isOpen={Boolean(selectedInvoice)}
        onClose={() => setSelectedInvoice(null)}
        title={`Invoice ${selectedInvoice?.invoiceNumber || selectedInvoice?.id}`}
        description="Comprehensive audit trail, line items, and tax breakdown"
        width="xl"
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Share2 className="w-4 h-4 text-emerald-600" />}
              onClick={() => selectedInvoice && handleWhatsAppShare(selectedInvoice)}
            >
              WhatsApp
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Printer className="w-4 h-4" />}
              onClick={() => setIsPrintModalOpen(true)}
            >
              Print Invoice
            </Button>
          </>
        }
      >
        {selectedInvoice && (
          <div className="space-y-6">
            {/* Status & Timestamp Header */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Payment Status
                </span>
                <div className="mt-1">
                  <Badge
                    variant={
                      selectedInvoice.status === 'PAID'
                        ? 'success'
                        : selectedInvoice.status === 'PARTIAL'
                        ? 'warning'
                        : 'danger'
                    }
                  >
                    {selectedInvoice.status}
                  </Badge>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Bill Date
                </span>
                <span className="text-xs font-bold text-slate-900 mt-0.5 block">
                  {formatDisplayDate(selectedInvoice.date)}
                </span>
              </div>
            </div>

            {/* Customer Details */}
            <div className="p-4 rounded-xl border border-slate-200/70 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 uppercase tracking-wider">
                <FileText className="w-4 h-4 text-blue-600" />
                <span>Billed To</span>
              </div>
              <div className="text-sm font-black text-slate-900">
                {selectedInvoice.partyName || 'Cash Customer'}
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-500 pt-1">
                <div className="flex items-center gap-1">
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Mode: {selectedInvoice.paymentMode}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Type: {selectedInvoice.transactionType}</span>
                </div>
              </div>
            </div>

            {/* Itemized Table */}
            <div>
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                Purchased Items
              </h4>
              <div className="border border-slate-200/80 rounded-xl overflow-hidden">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold text-slate-400 uppercase">
                      <th className="py-2.5 px-3">Product</th>
                      <th className="py-2.5 px-2 text-center">HSN</th>
                      <th className="py-2.5 px-2 text-center">Qty</th>
                      <th className="py-2.5 px-3 text-right">Price</th>
                      <th className="py-2.5 px-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(selectedInvoice.items && selectedInvoice.items.length > 0
                      ? selectedInvoice.items
                      : [
                          {
                            id: 'it-default',
                            productName: 'General Store Items',
                            hsnSacCode: '1001',
                            quantity: 1,
                            unitPrice: selectedInvoice.subtotal,
                            taxAmount:
                              selectedInvoice.cgstAmount +
                              selectedInvoice.sgstAmount +
                              selectedInvoice.igstAmount,
                            total: selectedInvoice.grandTotal,
                          },
                        ]
                    ).map((item, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          {item.productName}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono text-slate-400 text-[11px]">
                          {item.hsnSacCode || '-'}
                        </td>
                        <td className="py-2.5 px-2 text-center font-bold text-slate-800">
                          {item.quantity}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-600 font-mono">
                          {formatRupees(item.unitPrice)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-slate-900 font-mono">
                          {formatRupees(item.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Tax Computation Summary */}
            <div className="p-4 rounded-xl bg-slate-900 text-white space-y-2 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>Taxable Subtotal:</span>
                <span className="font-mono">{formatRupees(selectedInvoice.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>CGST (Central Tax):</span>
                <span className="font-mono">{formatRupees(selectedInvoice.cgstAmount || 0)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>SGST (State Tax):</span>
                <span className="font-mono">{formatRupees(selectedInvoice.sgstAmount || 0)}</span>
              </div>
              {selectedInvoice.igstAmount > 0 && (
                <div className="flex justify-between text-slate-300">
                  <span>IGST (Integrated Tax):</span>
                  <span className="font-mono">{formatRupees(selectedInvoice.igstAmount)}</span>
                </div>
              )}
              <div className="border-t border-slate-700 pt-2 flex justify-between font-black text-sm text-white">
                <span>Grand Total:</span>
                <span className="text-blue-400 font-mono text-base">
                  {formatRupees(selectedInvoice.grandTotal)}
                </span>
              </div>
              <div className="flex justify-between text-slate-400 text-[11px] pt-1 border-t border-slate-800">
                <span>Paid Amount:</span>
                <span className="text-emerald-400 font-mono font-bold">
                  {formatRupees(selectedInvoice.paidAmount || 0)}
                </span>
              </div>
            </div>
          </div>
        )}
      </SlideOver>

      {/* Invoice Print Engine (A4 / 58mm Thermal) */}
      <InvoicePrintModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        invoice={selectedInvoice}
        business={business}
      />
    </div>
  );
}

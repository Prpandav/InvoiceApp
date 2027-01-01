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
  Ban,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { SlideOver } from '@/components/ui/SlideOver';
import { InvoicePrintModal } from '@/components/invoice/InvoicePrintModal';
import { useToast } from '@/components/ui/Toast';
import { useStoreData } from '@/hooks/useStoreData';
import { useAuth } from '@/context/AuthContext';
import { downloadCsv } from '@/lib/csv';
import { buildWhatsAppUrl, getLocalIsoDate } from '@/lib/dates';
import {
  formatRupees,
  formatDisplayDate,
  Transaction,
  TransactionStatus,
  PaymentMode,
} from '@invoice/shared';

const STATUS_TABS: Array<'ALL' | TransactionStatus | 'VOIDED'> = [
  'ALL',
  'PAID',
  'PARTIAL',
  'UNPAID',
  'VOIDED',
];

export default function InvoicesPage() {
  const { business } = useAuth();
  const { parties, transactions, settleInvoice, voidTransaction } = useStoreData();
  const toast = useToast();

  const partyById = useMemo(() => {
    const map = new Map<string, (typeof parties)[number]>();
    parties.forEach((p) => map.set(p.id, p));
    return map;
  }, [parties]);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | TransactionStatus | 'VOIDED'>('ALL');
  const [selectedInvoice, setSelectedInvoice] = useState<Transaction | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  // Voiding Modal State
  const [isVoidModalOpen, setIsVoidModalOpen] = useState(false);
  const [voidReason, setVoidReason] = useState('');
  const [isVoiding, setIsVoiding] = useState(false);

  // Settle Invoice Modal State
  const [isSettleModalOpen, setIsSettleModalOpen] = useState(false);
  const [settleAmountRupees, setSettleAmountRupees] = useState('');
  const [settlePaymentMode, setSettlePaymentMode] = useState<PaymentMode>('CASH');
  const [isSettling, setIsSettling] = useState(false);

  // Filtered transactions
  // Filtered transactions (Strictly Sales Invoices - no separate PAY- or EXP- entries)
  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      if (t.transactionType !== 'SALE') return false;

      const matchesStatus =
        statusFilter === 'ALL'
          ? true
          : statusFilter === 'VOIDED'
          ? Boolean(t.isVoided)
          : t.status === statusFilter && !t.isVoided;

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (t.invoiceNumber && t.invoiceNumber.toLowerCase().includes(q)) ||
        (t.partyName && t.partyName.toLowerCase().includes(q)) ||
        (t.paymentMode && t.paymentMode.toLowerCase().includes(q));

      return matchesStatus && matchesSearch;
    });
  }, [transactions, statusFilter, searchQuery]);

  // CSV Export (RFC 4180 + formula-injection safe)
  const handleExportCSV = () => {
    if (filteredTransactions.length === 0) {
      toast.warning('Nothing to export', 'No invoices match the current filter.');
      return;
    }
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
      t.partyName || 'Customer',
      t.transactionType,
      t.paymentMode || 'CASH',
      t.isVoided ? 'VOIDED' : t.status,
      (t.subtotal / 100).toFixed(2),
      ((t.cgstAmount + t.sgstAmount + t.igstAmount) / 100).toFixed(2),
      (t.grandTotal / 100).toFixed(2),
      (t.paidAmount / 100).toFixed(2),
    ]);

    const safeName = (business?.businessName || 'Store').replace(/[^a-zA-Z0-9_-]/g, '_');
    downloadCsv(`Invoices_${safeName}_${getLocalIsoDate()}.csv`, headers, rows);
    toast.success('Invoices exported', `${filteredTransactions.length} bills downloaded.`);
  };

  // WhatsApp share generator (targets customer phone when available)
  const handleWhatsAppShare = (t: Transaction) => {
    const storeName = business?.businessName || 'Our Store';
    const amount = formatRupees(t.grandTotal);
    const phone = t.partyId ? partyById.get(t.partyId)?.phoneNumber : null;
    const statusText = t.isVoided ? 'VOIDED' : t.status;
    const message = `Dear ${t.partyName || 'Customer'}, thank you for shopping at *${storeName}*! Your bill ${t.invoiceNumber || t.id} for *${amount}* (${statusText}) is confirmed. Have a great day!`;
    window.open(buildWhatsAppUrl(phone, message), '_blank', 'noopener,noreferrer');
  };

  // Handle Void invoice
  const handleConfirmVoid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice || !voidReason.trim()) return;

    try {
      setIsVoiding(true);
      await voidTransaction(selectedInvoice.id, voidReason.trim());
      setSelectedInvoice((prev) =>
        prev ? { ...prev, isVoided: 1, voidReason: voidReason.trim() } : null
      );
      setIsVoidModalOpen(false);
      setVoidReason('');
      toast.success('Invoice voided', 'Stock was restored and party balance adjusted.');
    } catch (err) {
      console.error('Failed to void invoice:', err);
      toast.error('Failed to void invoice', 'Please try again.');
    } finally {
      setIsVoiding(false);
    }
  };

  // Handle Settle invoice
  const handleConfirmSettle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;

    const num = parseFloat(settleAmountRupees);
    const pendingPaise = Math.max(0, selectedInvoice.grandTotal - (selectedInvoice.paidAmount || 0));
    if (isNaN(num) || num <= 0) {
      toast.warning('Invalid amount', 'Enter an amount greater than ₹0.');
      return;
    }

    const amountPaise = Math.min(pendingPaise, Math.round(num * 100));
    if (amountPaise <= 0) {
      toast.info('Already settled', 'This invoice has no remaining balance due.');
      return;
    }

    try {
      setIsSettling(true);
      await settleInvoice(selectedInvoice.id, amountPaise, settlePaymentMode);
      setSelectedInvoice((prev) => {
        if (!prev) return null;
        const newPaid = Math.min(prev.grandTotal, (prev.paidAmount || 0) + amountPaise);
        const newSettlement = {
          amount: amountPaise,
          paymentMode: settlePaymentMode,
          date: new Date().toISOString(),
        };
        return {
          ...prev,
          paidAmount: newPaid,
          status: newPaid >= prev.grandTotal ? 'PAID' : 'PARTIAL',
          paymentMode: settlePaymentMode,
          settlements: [...(prev.settlements || []), newSettlement],
        };
      });
      setIsSettleModalOpen(false);
      setSettleAmountRupees('');
      toast.success('Payment recorded', `${formatRupees(amountPaise)} received via ${settlePaymentMode}.`);
    } catch (err) {
      console.error('Failed to settle invoice:', err);
      toast.error('Failed to record settlement', 'Please try again.');
    } finally {
      setIsSettling(false);
    }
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
          <Link
            href="/invoices/new"
            className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-xl bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 active:bg-blue-800 shadow-sm shadow-blue-500/20 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 transition-all"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Create Bill</span>
          </Link>
        </div>
      </div>

      {/* High-density Main Card */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Status Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter invoices by status"
            className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl overflow-x-auto no-scrollbar max-w-full"
          >
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab}
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  statusFilter === tab
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab === 'ALL' ? 'All Invoices' : tab}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
              <Search className="w-4 h-4" aria-hidden="true" />
            </div>
            <input
              type="text"
              aria-label="Search invoices by bill number or customer"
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
                          {t.isVoided ? (
                            <Badge variant="danger">VOIDED</Badge>
                          ) : (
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
                          )}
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
                              type="button"
                              onClick={() => setSelectedInvoice(t)}
                              aria-label={`Inspect invoice ${t.invoiceNumber || t.id}`}
                              className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500/40 transition-colors cursor-pointer"
                              title="Inspect invoice details"
                            >
                              <Eye className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleWhatsAppShare(t)}
                              aria-label={`Share invoice ${t.invoiceNumber || t.id} on WhatsApp`}
                              className="p-2 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-500/40 transition-colors cursor-pointer"
                              title="Share on WhatsApp"
                            >
                              <Share2 className="w-4 h-4" aria-hidden="true" />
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
            {!selectedInvoice?.isVoided && (
              <Button
                variant="outline"
                size="sm"
                className="text-rose-600 border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                leftIcon={<Ban className="w-4 h-4 text-rose-600" />}
                onClick={() => {
                  setVoidReason('');
                  setIsVoidModalOpen(true);
                }}
              >
                Void Invoice
              </Button>
            )}
            {!selectedInvoice?.isVoided && selectedInvoice?.status !== 'PAID' && (
              <Button
                variant="success"
                size="sm"
                leftIcon={<CheckCircle2 className="w-4 h-4" aria-hidden="true" />}
                onClick={() => {
                  const pending = Math.max(
                    0,
                    (selectedInvoice?.grandTotal || 0) - (selectedInvoice?.paidAmount || 0)
                  );
                  setSettleAmountRupees((pending / 100).toFixed(2));
                  setSettlePaymentMode('CASH');
                  setIsSettleModalOpen(true);
                }}
              >
                Collect Balance
              </Button>
            )}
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
            {/* Prominent Banner if Voided */}
            {Boolean(selectedInvoice.isVoided) && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1">
                <div className="font-black flex items-center gap-1.5 text-rose-700 uppercase tracking-wide">
                  <Ban className="w-4 h-4" />
                  <span>Invoice Voided / Cancelled</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Reason:{' '}
                  <strong className="text-slate-900">
                    {selectedInvoice.voidReason || 'No reason specified'}
                  </strong>
                </p>
                <p className="text-[10px] text-slate-400">
                  Stock was restored and ledger balances were reversed.
                </p>
              </div>
            )}

            {/* Status & Timestamp Header */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Payment Status
                </span>
                <div className="mt-1">
                  {selectedInvoice.isVoided ? (
                    <Badge variant="danger">VOIDED</Badge>
                  ) : (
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
                  )}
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
              <div className="border border-slate-200/80 rounded-xl overflow-x-auto">
                {!selectedInvoice.items || selectedInvoice.items.length === 0 ? (
                  <div className="py-5 px-4 text-center text-xs text-slate-600">
                    No itemized line records attached to this bill summary.
                  </div>
                ) : (
                <table className="w-full text-xs text-left min-w-[440px]">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase">
                      <th className="py-2.5 px-3">Product</th>
                      <th className="py-2.5 px-2 text-center">HSN</th>
                      <th className="py-2.5 px-2 text-center">Qty</th>
                      <th className="py-2.5 px-3 text-right">Price</th>
                      <th className="py-2.5 px-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedInvoice.items.map((item, idx) => (
                      <tr key={item.id || `${item.productId || 'item'}-${idx}`}>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          <div>{item.productName}</div>
                          {(item.serialNumber || item.warrantyPeriod) && (
                            <div className="text-[11px] text-slate-500 font-mono font-normal">
                              {item.serialNumber && `SN: ${item.serialNumber} `}
                              {item.warrantyPeriod && `War: ${item.warrantyPeriod}`}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono text-slate-500 text-[11px]">
                          {item.hsnSacCode || '—'}
                        </td>
                        <td className="py-2.5 px-2 text-center font-bold font-mono tabular-nums text-slate-800">
                          {item.quantity}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-700 font-mono tabular-nums">
                          {formatRupees(item.unitPrice)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-slate-900 font-mono tabular-nums">
                          {formatRupees(item.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                )}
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
              <div className="flex justify-between text-slate-400 text-[11px]">
                <span>Balance Due:</span>
                <span className={`font-mono font-bold ${selectedInvoice.grandTotal - (selectedInvoice.paidAmount || 0) > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {formatRupees(Math.max(0, selectedInvoice.grandTotal - (selectedInvoice.paidAmount || 0)))}
                </span>
              </div>
            </div>

            {/* Payment & Installment Timeline */}
            <div>
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center justify-between">
                <span>Payment & Udhar History</span>
                <Badge
                  variant={
                    selectedInvoice.isVoided
                      ? 'danger'
                      : selectedInvoice.status === 'PAID'
                        ? 'success'
                        : selectedInvoice.status === 'PARTIAL'
                          ? 'warning'
                          : 'danger'
                  }
                >
                  {selectedInvoice.isVoided ? 'VOIDED' : selectedInvoice.status}
                </Badge>
              </h4>
              <div className="border border-slate-200/80 rounded-xl p-3 bg-slate-50/70 space-y-2 text-xs">
                <div className="flex justify-between items-center text-slate-600">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0"></span>
                    <div>
                      <span className="font-semibold text-slate-900">Initial Advance / Counter</span>
                      <span className="text-[10px] text-slate-400 block">{formatDisplayDate(selectedInvoice.date)}</span>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-slate-900">
                    {formatRupees(
                      Math.max(
                        0,
                        (selectedInvoice.paidAmount || 0) -
                          (selectedInvoice.settlements || []).reduce((sum, s) => sum + s.amount, 0)
                      )
                    )}
                  </span>
                </div>

                {selectedInvoice.settlements && selectedInvoice.settlements.length > 0 && (
                  selectedInvoice.settlements.map((s, idx) => (
                    <div key={idx} className="flex justify-between items-center text-slate-600 pt-2 border-t border-slate-200/60">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                        <div>
                          <span className="font-semibold text-emerald-900">Settlement #{idx + 1} ({s.paymentMode})</span>
                          <span className="text-[10px] text-slate-400 block">{formatDisplayDate(s.date)}</span>
                        </div>
                      </div>
                      <span className="font-mono font-bold text-emerald-600">
                        +{formatRupees(s.amount)}
                      </span>
                    </div>
                  ))
                )}

                <div className="pt-2 border-t border-slate-200 flex justify-between font-bold">
                  <span className="text-slate-700">Remaining Balance Due:</span>
                  <span
                    className={`font-mono ${
                      selectedInvoice.grandTotal - (selectedInvoice.paidAmount || 0) > 0
                        ? 'text-rose-600'
                        : 'text-emerald-600'
                    }`}
                  >
                    {formatRupees(Math.max(0, selectedInvoice.grandTotal - (selectedInvoice.paidAmount || 0)))}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </SlideOver>

      {/* Invoice Print Engine (A4 / 80mm / 58mm Thermal) */}
      <InvoicePrintModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        invoice={selectedInvoice}
        business={business}
        partyPhone={
          selectedInvoice?.partyId ? partyById.get(selectedInvoice.partyId)?.phoneNumber : null
        }
      />

      {/* Modal 1: Void Invoice */}
      <Modal
        isOpen={isVoidModalOpen}
        onClose={() => setIsVoidModalOpen(false)}
        title="Void / Cancel Invoice"
        description={`Cancellation for invoice ${selectedInvoice?.invoiceNumber || selectedInvoice?.id}`}
        maxWidth="md"
      >
        <form onSubmit={handleConfirmVoid} className="space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block">Important Notice</span>
              <span>
                Voiding this invoice will restore all sold quantities back into product inventory
                and reverse any customer credit balance added by this bill.
              </span>
            </div>
          </div>

          <Input
            label="Cancellation Reason *"
            placeholder="e.g. Customer returned goods, entered by mistake"
            value={voidReason}
            onChange={(e) => setVoidReason(e.target.value)}
            required
            autoFocus
          />

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsVoidModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              size="sm"
              isLoading={isVoiding}
            >
              Confirm Void
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Collect / Settle Invoice Balance */}
      <Modal
        isOpen={isSettleModalOpen}
        onClose={() => setIsSettleModalOpen(false)}
        title="Collect Invoice Balance"
        description={`Settle bill ${selectedInvoice?.invoiceNumber || selectedInvoice?.id} for ${selectedInvoice?.partyName || 'Customer'}`}
        maxWidth="sm"
      >
        <form onSubmit={handleConfirmSettle} className="space-y-4 text-xs">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex justify-between items-center">
            <span className="text-slate-500 font-medium">Pending Bill Balance:</span>
            <span className="font-mono font-black text-sm text-rose-600">
              {formatRupees(
                (selectedInvoice?.grandTotal || 0) - (selectedInvoice?.paidAmount || 0)
              )}
            </span>
          </div>

          <Input
            label="Amount Received (₹)"
            type="number"
            step="0.01"
            min="0.01"
            max={
              selectedInvoice
                ? Math.max(0, (selectedInvoice.grandTotal - (selectedInvoice.paidAmount || 0)) / 100).toFixed(2)
                : undefined
            }
            placeholder="0.00"
            value={settleAmountRupees}
            onChange={(e) => setSettleAmountRupees(e.target.value)}
            required
            autoFocus
          />

          <div>
            <span className="text-xs font-semibold text-slate-700 mb-1.5 block">Payment Mode</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="group" aria-label="Payment mode">
              {(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={settlePaymentMode === mode}
                  onClick={() => setSettlePaymentMode(mode)}
                  className={`py-2 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                    settlePaymentMode === mode
                      ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {mode === 'BANK_TRANSFER' ? 'Bank' : mode === 'CARD' ? 'Card' : mode}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsSettleModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="success"
              size="sm"
              isLoading={isSettling}
            >
              Confirm Settlement
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

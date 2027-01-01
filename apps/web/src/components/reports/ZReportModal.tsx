'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Printer } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { formatRupees, Transaction, BusinessProfile } from '@invoice/shared';
import { getLocalIsoDate, isSameLocalDate } from '@/lib/dates';

interface ZReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  transactions: Transaction[];
  business: BusinessProfile | null;
}

export function ZReportModal({
  isOpen,
  onClose,
  transactions,
  business,
}: ZReportModalProps) {
  const [isPrinting, setIsPrinting] = useState(false);

  const todayYmd = getLocalIsoDate();

  const summary = useMemo(() => {
    const activeTodaySales = transactions.filter(
      (t) => t.transactionType === 'SALE' && !t.isVoided && isSameLocalDate(t.date, todayYmd)
    );
    const activeTodayExpenses = transactions.filter(
      (t) => t.transactionType === 'EXPENSE' && !t.isVoided && isSameLocalDate(t.date, todayYmd)
    );
    const activeTodayPaymentIn = transactions.filter(
      (t) => t.transactionType === 'PAYMENT_IN' && !t.isVoided && isSameLocalDate(t.date, todayYmd)
    );
    const activeTodayPaymentOut = transactions.filter(
      (t) => t.transactionType === 'PAYMENT_OUT' && !t.isVoided && isSameLocalDate(t.date, todayYmd)
    );

    const grossSalesPaise = activeTodaySales.reduce((s, t) => s + (t.grandTotal || 0), 0);
    const totalGstPaise = activeTodaySales.reduce(
      (s, t) => s + (t.cgstAmount || 0) + (t.sgstAmount || 0) + (t.igstAmount || 0),
      0
    );

    // Cash collected today from sales (excluding settlements dated on other days) + cash settlements today on older bills
    const cashSalesInflowPaise =
      activeTodaySales
        .filter((t) => t.paymentMode === 'CASH')
        .reduce((s, t) => {
          const otherDaySettlements = (t.settlements || [])
            .filter((st) => !isSameLocalDate(st.date, todayYmd))
            .reduce((acc, st) => acc + st.amount, 0);
          return s + Math.max(0, (t.paidAmount || 0) - otherDaySettlements);
        }, 0) +
      transactions.reduce((s, t) => {
        if (t.isVoided || t.transactionType !== 'SALE' || isSameLocalDate(t.date, todayYmd)) {
          return s;
        }
        const todayCashSettlements = (t.settlements || [])
          .filter((st) => isSameLocalDate(st.date, todayYmd) && st.paymentMode === 'CASH')
          .reduce((acc, st) => acc + st.amount, 0);
        return s + todayCashSettlements;
      }, 0) +
      activeTodayPaymentIn
        .filter((t) => t.paymentMode === 'CASH')
        .reduce((s, t) => s + (t.grandTotal || 0), 0);

    const digitalInflowPaise =
      activeTodaySales
        .filter((t) => t.paymentMode !== 'CASH' && t.paymentMode !== 'CREDIT')
        .reduce((s, t) => s + (t.paidAmount || 0), 0) +
      activeTodayPaymentIn
        .filter((t) => t.paymentMode !== 'CASH')
        .reduce((s, t) => s + (t.grandTotal || 0), 0);

    const totalExpensesPaise = activeTodayExpenses.reduce((s, t) => s + (t.grandTotal || 0), 0);
    const cashOutflowPaise =
      activeTodayExpenses
        .filter((t) => t.paymentMode === 'CASH')
        .reduce((s, t) => s + (t.grandTotal || 0), 0) +
      activeTodayPaymentOut
        .filter((t) => t.paymentMode === 'CASH')
        .reduce((s, t) => s + (t.grandTotal || 0), 0);

    const creditGivenPaise = activeTodaySales.reduce(
      (s, t) => s + Math.max(0, (t.grandTotal || 0) - (t.paidAmount || 0)),
      0
    );

    const netCashInDrawerPaise = Math.max(0, cashSalesInflowPaise - cashOutflowPaise);

    return {
      invoiceCount: activeTodaySales.length,
      grossSalesPaise,
      totalGstPaise,
      cashSalesInflowPaise,
      digitalInflowPaise,
      totalExpensesPaise,
      cashOutflowPaise,
      creditGivenPaise,
      netCashInDrawerPaise,
    };
  }, [transactions, todayYmd]);

  useEffect(() => {
    if (!isPrinting || typeof document === 'undefined') return;
    const styleEl = document.createElement('style');
    styleEl.textContent = '@media print { @page { size: A4 portrait; margin: 14mm; } }';
    document.head.appendChild(styleEl);
    document.body.classList.add('invoice-printing');

    const cleanup = () => {
      document.body.classList.remove('invoice-printing');
      styleEl.remove();
      setIsPrinting(false);
    };

    window.addEventListener('afterprint', cleanup, { once: true });
    const raf = window.requestAnimationFrame(() => window.print());
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('afterprint', cleanup);
      document.body.classList.remove('invoice-printing');
      styleEl.remove();
    };
  }, [isPrinting]);

  const reportBody = (
    <div className="space-y-4 text-xs text-slate-900">
      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
        <div className="font-bold text-sm text-slate-900">
          {business?.businessName || 'Storefront'}
        </div>
        <div className="text-slate-600 text-[11px] mt-0.5 font-mono">
          Day-End Z-Report · {todayYmd}
        </div>
      </div>

      <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 flex items-center gap-2.5 text-blue-900 font-semibold print:hidden">
        <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
        <span>Live summary for today&apos;s active non-voided transactions.</span>
      </div>

      <div className="space-y-1.5 tabular-nums">
        <div className="flex justify-between py-2 border-b border-slate-100">
          <span className="text-slate-600 font-medium">Active Sales Invoices Today</span>
          <span className="font-bold text-slate-900 font-mono">{summary.invoiceCount} Bills</span>
        </div>
        <div className="flex justify-between py-2 border-b border-slate-100">
          <span className="text-slate-600 font-medium">Gross Sales Today</span>
          <span className="font-bold text-slate-900 font-mono">
            {formatRupees(summary.grossSalesPaise)}
          </span>
        </div>
        <div className="flex justify-between py-2 border-b border-slate-100">
          <span className="text-slate-600 font-medium">Cash Collected Today</span>
          <span className="font-bold text-emerald-700 font-mono">
            {formatRupees(summary.cashSalesInflowPaise)}
          </span>
        </div>
        <div className="flex justify-between py-2 border-b border-slate-100">
          <span className="text-slate-600 font-medium">UPI / Card / Bank Received</span>
          <span className="font-bold text-blue-700 font-mono">
            {formatRupees(summary.digitalInflowPaise)}
          </span>
        </div>
        <div className="flex justify-between py-2 border-b border-slate-100">
          <span className="text-slate-600 font-medium">Credit Issued Today (Udhar)</span>
          <span className="font-bold text-amber-700 font-mono">
            {formatRupees(summary.creditGivenPaise)}
          </span>
        </div>
        <div className="flex justify-between py-2 border-b border-slate-100">
          <span className="text-slate-600 font-medium">Total Expenses Today</span>
          <span className="font-bold text-rose-700 font-mono">
            {formatRupees(summary.totalExpensesPaise)}
          </span>
        </div>
        <div className="flex justify-between py-2 border-b border-slate-100">
          <span className="text-slate-600 font-medium">Cash Outflow (Expenses &amp; Payouts)</span>
          <span className="font-bold text-rose-700 font-mono">
            -{formatRupees(summary.cashOutflowPaise)}
          </span>
        </div>
        <div className="flex justify-between py-2.5 border-b border-slate-200 bg-slate-50 px-3 rounded-lg font-bold">
          <span className="text-slate-900">Net Expected Cash in Drawer</span>
          <span className="text-blue-700 font-mono text-sm">
            {formatRupees(summary.netCashInDrawerPaise)}
          </span>
        </div>
        <div className="flex justify-between py-2">
          <span className="text-slate-600 font-medium">GST Included in Today&apos;s Sales</span>
          <span className="font-bold text-purple-700 font-mono">
            {formatRupees(summary.totalGstPaise)}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Day-End Z-Report"
        description={`Cash reconciliation and GST summary for ${todayYmd}`}
        maxWidth="lg"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Printer className="w-4 h-4" aria-hidden="true" />}
              onClick={() => setIsPrinting(true)}
            >
              Print Z-Report
            </Button>
          </>
        }
      >
        {reportBody}
      </Modal>

      {isPrinting &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="print-portal-root hidden print:block max-w-lg mx-auto p-4">
            {reportBody}
          </div>,
          document.body
        )}
    </>
  );
}

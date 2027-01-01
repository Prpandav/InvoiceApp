'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, Receipt, FileText, Share2, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import {
  formatRupees,
  formatDisplayDate,
  Transaction,
  BusinessProfile,
} from '@invoice/shared';
import { paiseToIndianWords } from '@/lib/currencyWords';
import { buildWhatsAppUrl } from '@/lib/dates';
import { getStateNameByCode } from '@/lib/indianStates';
import { cn } from '@/lib/utils';

type PrintFormat = 'A4' | 'THERMAL_80' | 'THERMAL_58';

interface InvoicePrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: Transaction | null;
  business: BusinessProfile | null;
  partyPhone?: string | null;
}

const FORMAT_PAGE_CSS: Record<PrintFormat, string> = {
  A4: '@page { size: A4 portrait; margin: 10mm; }',
  THERMAL_80: '@page { size: 80mm auto; margin: 2mm; }',
  THERMAL_58: '@page { size: 58mm auto; margin: 2mm; }',
};

export function InvoicePrintModal({
  isOpen,
  onClose,
  invoice,
  business,
  partyPhone,
}: InvoicePrintModalProps) {
  const [printMode, setPrintMode] = useState<PrintFormat>('A4');
  const [isPrinting, setIsPrinting] = useState(false);

  useEffect(() => {
    if (!isPrinting || typeof document === 'undefined') return;

    const styleEl = document.createElement('style');
    styleEl.setAttribute('data-invoice-page-style', 'true');
    styleEl.textContent = `@media print { ${FORMAT_PAGE_CSS[printMode]} }`;
    document.head.appendChild(styleEl);
    document.body.classList.add('invoice-printing');

    const cleanup = () => {
      document.body.classList.remove('invoice-printing');
      styleEl.remove();
      setIsPrinting(false);
    };

    window.addEventListener('afterprint', cleanup, { once: true });
    const raf = window.requestAnimationFrame(() => {
      window.print();
    });

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('afterprint', cleanup);
      document.body.classList.remove('invoice-printing');
      styleEl.remove();
    };
  }, [isPrinting, printMode]);

  if (!isOpen || !invoice) return null;

  const totalTaxPaise =
    (invoice.cgstAmount || 0) + (invoice.sgstAmount || 0) + (invoice.igstAmount || 0);
  const balanceDuePaise = Math.max(0, invoice.grandTotal - (invoice.paidAmount || 0));
  const isVoided = Boolean(invoice.isVoided);
  const hasBankDetails = Boolean(
    business?.bankName || business?.bankAccountNo || business?.bankIfsc
  );
  const hasUpi = Boolean(business?.upiId);
  const upiPayAmount =
    balanceDuePaise > 0 ? (balanceDuePaise / 100).toFixed(2) : (invoice.grandTotal / 100).toFixed(2);
  const upiUri = hasUpi
    ? `upi://pay?pa=${encodeURIComponent(business!.upiId!)}&pn=${encodeURIComponent(
        business?.businessName || 'Store'
      )}&am=${upiPayAmount}&tn=${encodeURIComponent(
        invoice.invoiceNumber || invoice.id
      )}&cu=INR`
    : '';
  const invoiceItems = invoice.items || [];
  const stateCode = business?.stateCode || '24';
  const posCode = invoice.placeOfSupplyStateCode || stateCode;

  const handleWhatsAppShare = () => {
    const storeName = business?.businessName || 'Our Store';
    const amount = formatRupees(invoice.grandTotal);
    const statusText = isVoided ? 'VOIDED' : invoice.status;
    const balanceNote =
      !isVoided && balanceDuePaise > 0 ? ` Balance due: *${formatRupees(balanceDuePaise)}*.` : '';
    const message = `Dear ${invoice.partyName || 'Customer'}, thank you for shopping at *${storeName}*! Your invoice ${invoice.invoiceNumber || invoice.id} for *${amount}* (${statusText}) is ready.${balanceNote}`;
    window.open(buildWhatsAppUrl(partyPhone, message), '_blank', 'noopener,noreferrer');
  };

  const renderDocument = (forPrint: boolean) => {
    if (printMode === 'A4') {
      return (
        <div
          className={cn(
            'relative w-full bg-white text-slate-900 text-xs',
            forPrint
              ? 'p-0'
              : 'max-w-[794px] border border-slate-300 p-6 sm:p-8 shadow-sm rounded-sm'
          )}
        >
          {isVoided && (
            <div
              aria-label="Voided invoice watermark"
              className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden"
            >
              <span className="text-6xl sm:text-7xl font-black tracking-[0.2em] text-rose-600/15 -rotate-24 uppercase border-4 border-rose-600/20 px-6 py-2 rounded-xl">
                VOIDED
              </span>
            </div>
          )}

          {/* Document Title & Number */}
          <div className="relative flex flex-wrap justify-between items-start gap-4 border-b-2 border-slate-900 pb-4">
            <div className="flex items-start gap-3">
              {business?.logoUri && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={business.logoUri}
                  alt={`${business.businessName} logo`}
                  className="w-12 h-12 object-contain rounded-md border border-slate-200 bg-white shrink-0"
                />
              )}
              <div>
                <h1 className="text-2xl font-bold uppercase tracking-tight text-slate-900">
                  Tax Invoice
                </h1>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                  Original for Recipient
                </span>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <div className="text-lg font-bold text-blue-700 font-mono tabular-nums">
                {invoice.invoiceNumber || invoice.id}
              </div>
              <div className="text-slate-600 font-medium mt-0.5">
                Date: <strong className="text-slate-900">{formatDisplayDate(invoice.date)}</strong>
              </div>
            </div>
          </div>

          {/* Seller & Buyer Two-Column Grid */}
          <div className="relative grid grid-cols-1 sm:grid-cols-2 gap-6 py-4 border-b border-slate-200">
            <div className="space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Sold By (Supplier)
              </span>
              <div className="text-sm font-bold text-slate-900">
                {business?.businessName || 'Store Profile Not Set'}
              </div>
              {business?.address && <div className="text-slate-700">{business.address}</div>}
              <div className="font-mono text-[11px] pt-0.5 font-semibold">
                GSTIN: {business?.gstin || 'Unregistered'}
              </div>
              <div className="text-slate-600 text-[11px]">
                State: {stateCode} ({getStateNameByCode(stateCode)})
                {business?.phone ? ` · Ph: ${business.phone}` : ''}
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Billed To (Customer)
              </span>
              <div className="text-sm font-bold text-slate-900">
                {invoice.partyName || 'Customer'}
              </div>
              <div className="text-slate-700">
                Place of Supply: {posCode} ({getStateNameByCode(posCode)})
              </div>
              <div className="text-slate-600 pt-0.5 text-[11px]">
                Status:{' '}
                <strong className={cn('uppercase font-bold', isVoided ? 'text-rose-700' : 'text-slate-900')}>
                  {isVoided ? 'VOIDED' : invoice.status}
                </strong>
                {' · '}
                Mode: <strong className="font-mono text-slate-800">{invoice.paymentMode || 'CASH'}</strong>
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className={cn('relative py-4', !forPrint && 'overflow-x-auto')}>
            {invoiceItems.length === 0 ? (
              <div className="py-6 px-4 rounded-lg border border-dashed border-slate-300 text-center text-slate-600 text-xs">
                No itemized line records attached to this invoice summary. Totals are shown below.
              </div>
            ) : (
              <table className="w-full text-left border-collapse min-w-[560px]">
                <thead>
                  <tr className="border-b-2 border-slate-900 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                    <th className="py-2.5 px-2 w-8 text-center">#</th>
                    <th className="py-2.5 px-2">Item Description</th>
                    <th className="py-2.5 px-2 text-center">HSN</th>
                    <th className="py-2.5 px-2 text-center">Qty</th>
                    <th className="py-2.5 px-2 text-right">Rate</th>
                    <th className="py-2.5 px-2 text-right">Taxable</th>
                    <th className="py-2.5 px-2 text-right">Tax</th>
                    <th className="py-2.5 px-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {invoiceItems.map((it, idx) => (
                    <tr key={it.id || `${it.productId || 'item'}-${idx}`}>
                      <td className="py-2 px-2 text-center font-mono text-slate-500">{idx + 1}</td>
                      <td className="py-2 px-2">
                        <div className="font-semibold text-slate-900">{it.productName || 'Item'}</div>
                        {(it.serialNumber || it.warrantyPeriod) && (
                          <div className="text-[11px] text-slate-600 font-mono flex flex-wrap gap-2 mt-0.5">
                            {it.serialNumber && <span>SN/IMEI: {it.serialNumber}</span>}
                            {it.warrantyPeriod && <span>Warranty: {it.warrantyPeriod}</span>}
                          </div>
                        )}
                      </td>
                      <td className="py-2 px-2 text-center font-mono text-slate-600 text-[11px]">
                        {it.hsnSacCode || '—'}
                      </td>
                      <td className="py-2 px-2 text-center font-semibold font-mono tabular-nums text-slate-800">
                        {it.quantity}
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-700">
                        {formatRupees(it.unitPrice)}
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-700">
                        {formatRupees(Math.max(0, it.total - it.taxAmount))}
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums text-slate-600">
                        {formatRupees(it.taxAmount)}
                      </td>
                      <td className="py-2 px-2 text-right font-bold font-mono tabular-nums text-slate-900">
                        {formatRupees(it.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Bottom Settlement & Tax Breakdown */}
          <div className="relative grid grid-cols-1 sm:grid-cols-2 gap-6 pt-3 border-t-2 border-slate-900">
            <div className="space-y-3">
              {(hasBankDetails || hasUpi) && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                  <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                    Payment Details
                  </span>
                  {business?.bankName && (
                    <div className="text-[11px] text-slate-700">
                      Bank: <strong>{business.bankName}</strong>
                    </div>
                  )}
                  {business?.bankAccountNo && (
                    <div className="text-[11px] text-slate-700 font-mono">
                      A/C: <strong>{business.bankAccountNo}</strong>
                    </div>
                  )}
                  {business?.bankIfsc && (
                    <div className="text-[11px] text-slate-700 font-mono">
                      IFSC: <strong>{business.bankIfsc}</strong>
                    </div>
                  )}
                  {business?.upiId && (
                    <div className="pt-2 mt-2 border-t border-slate-200 flex items-center gap-3">
                      {!isVoided && (
                        <div className="p-1.5 bg-white border border-slate-300 rounded-md shrink-0">
                          <QRCodeSVG value={upiUri} size={68} level="M" />
                        </div>
                      )}
                      <div className="min-w-0 text-[11px]">
                        <div className="font-bold text-slate-900">Scan to Pay via UPI</div>
                        <div className="text-blue-700 font-mono font-semibold break-all">
                          {business.upiId}
                        </div>
                        {!isVoided && balanceDuePaise > 0 && (
                          <div className="text-slate-600 font-mono mt-0.5">
                            Amt: {formatRupees(balanceDuePaise)}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="text-[11px] text-slate-700 bg-slate-50/70 border border-slate-200 rounded-lg p-2.5">
                <span className="font-bold text-slate-500 uppercase tracking-wider block text-[10px]">
                  Amount in Words
                </span>
                <span className="font-semibold text-slate-900">
                  {paiseToIndianWords(invoice.grandTotal)}
                </span>
              </div>

              <div className="text-[11px] text-slate-600 italic">
                {business?.invoiceFooterNote ||
                  'Terms: Goods once sold will not be accepted back. Thank you for your business!'}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between py-1 border-b border-slate-100 text-slate-700">
                <span>Taxable Subtotal:</span>
                <span className="font-mono tabular-nums font-semibold">
                  {formatRupees(invoice.subtotal)}
                </span>
              </div>
              {(invoice.discountAmount || 0) > 0 && (
                <div className="flex justify-between py-1 border-b border-slate-100 text-emerald-700">
                  <span>Discount:</span>
                  <span className="font-mono tabular-nums font-semibold">
                    -{formatRupees(invoice.discountAmount)}
                  </span>
                </div>
              )}
              {(invoice.igstAmount || 0) > 0 ? (
                <div className="flex justify-between py-1 border-b border-slate-100 text-slate-700">
                  <span>IGST (Inter-State):</span>
                  <span className="font-mono tabular-nums">
                    {formatRupees(invoice.igstAmount)}
                  </span>
                </div>
              ) : (
                <>
                  <div className="flex justify-between py-1 border-b border-slate-100 text-slate-700">
                    <span>CGST:</span>
                    <span className="font-mono tabular-nums">
                      {formatRupees(invoice.cgstAmount || 0)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100 text-slate-700">
                    <span>SGST:</span>
                    <span className="font-mono tabular-nums">
                      {formatRupees(invoice.sgstAmount || 0)}
                    </span>
                  </div>
                </>
              )}
              {(invoice.roundOffAmount || 0) !== 0 && (
                <div className="flex justify-between py-1 text-slate-600 text-[11px]">
                  <span>Round Off:</span>
                  <span className="font-mono tabular-nums">
                    {formatRupees(invoice.roundOffAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between py-2 border-t-2 border-slate-900 text-base font-bold text-slate-900">
                <span>Total Payable:</span>
                <span className="font-mono tabular-nums text-blue-700">
                  {formatRupees(invoice.grandTotal)}
                </span>
              </div>
              <div className="flex justify-between text-[11px] text-emerald-700 font-bold">
                <span>Amount Received:</span>
                <span className="font-mono tabular-nums">
                  {formatRupees(invoice.paidAmount || 0)}
                </span>
              </div>
              {isVoided ? (
                <div className="flex justify-between text-[11px] text-rose-700 font-bold">
                  <span>Invoice Status:</span>
                  <span>VOIDED{invoice.voidReason ? ` (${invoice.voidReason})` : ''}</span>
                </div>
              ) : balanceDuePaise > 0 ? (
                <div className="flex justify-between text-[11px] text-rose-700 font-bold">
                  <span>Balance Due (Udhar):</span>
                  <span className="font-mono tabular-nums">
                    {formatRupees(balanceDuePaise)}
                  </span>
                </div>
              ) : (
                <div className="flex justify-between text-[11px] text-emerald-700 font-semibold">
                  <span>Payment Status:</span>
                  <span>FULLY SETTLED</span>
                </div>
              )}
              {invoice.settlements && invoice.settlements.length > 0 && (
                <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-600 space-y-0.5">
                  <span className="font-bold text-slate-700 block">Settlement History:</span>
                  {invoice.settlements.map((s, idx) => (
                    <div key={`${s.date}-${s.amount}-${idx}`} className="flex justify-between gap-2">
                      <span>
                        #{idx + 1} ({s.paymentMode}) · {formatDisplayDate(s.date)}
                      </span>
                      <span className="font-mono tabular-nums text-emerald-700 font-bold">
                        +{formatRupees(s.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Authorized Signatory */}
          <div className="relative pt-10 flex flex-col sm:flex-row gap-6 justify-between sm:items-end text-slate-600 text-[11px]">
            <div>Computer-generated tax invoice.</div>
            <div className="text-left sm:text-right border-t border-slate-400 pt-2 w-48">
              <div className="font-bold text-slate-900 text-xs">
                For {business?.businessName || 'Store'}
              </div>
              <span>Authorized Signatory</span>
            </div>
          </div>
        </div>
      );
    }

    // Thermal 58mm (219px @ 96dpi) or 80mm (302px @ 96dpi)
    const is58 = printMode === 'THERMAL_58';
    return (
      <div
        className={cn(
          'relative bg-white font-mono text-slate-900',
          is58 ? 'w-[219px] text-[10px]' : 'w-[302px] text-[11px]',
          forPrint ? 'p-1' : 'border border-slate-300 p-3.5 shadow-sm rounded-sm'
        )}
      >
        {isVoided && (
          <div className="mb-2 py-1 text-center font-bold border border-dashed border-rose-600 text-rose-700 uppercase">
            *** VOIDED BILL ***
          </div>
        )}

        <div className="text-center pb-2 border-b border-dashed border-slate-400 space-y-0.5">
          <div className="text-xs font-bold uppercase wrap-break-word">
            {business?.businessName || 'Store'}
          </div>
          {business?.address && (
            <div className="text-slate-600 wrap-break-word">{business.address}</div>
          )}
          <div className="font-bold">GST: {business?.gstin || 'Unregistered'}</div>
          {business?.phone && <div>Tel: {business.phone}</div>}
        </div>

        <div className="py-2 border-b border-dashed border-slate-400 space-y-0.5">
          <div className="flex justify-between gap-2">
            <span className="truncate font-semibold">Bill: {invoice.invoiceNumber || invoice.id}</span>
            <span className="shrink-0">{formatDisplayDate(invoice.date)}</span>
          </div>
          <div className="truncate">Customer: {invoice.partyName || 'Customer'}</div>
          <div>
            Mode: {invoice.paymentMode || 'CASH'} ({isVoided ? 'VOIDED' : invoice.status})
          </div>
        </div>

        {/* Items List */}
        <div className="py-2 border-b border-dashed border-slate-400 space-y-1.5">
          {invoiceItems.length === 0 ? (
            <div className="text-slate-600 text-center py-1">Consolidated bill total</div>
          ) : (
            invoiceItems.map((item, i) => (
              <div key={item.id || `${item.productId || 'item'}-${i}`}>
                <div className="font-bold wrap-break-word">{item.productName || 'Item'}</div>
                {(item.serialNumber || item.warrantyPeriod) && (
                  <div className="text-slate-600">
                    {item.serialNumber && `SN:${item.serialNumber} `}
                    {item.warrantyPeriod && `War:${item.warrantyPeriod}`}
                  </div>
                )}
                <div className="flex justify-between gap-2 text-slate-700 tabular-nums">
                  <span>
                    {item.quantity} × {formatRupees(item.unitPrice)}
                  </span>
                  <span className="font-bold text-slate-900">{formatRupees(item.total)}</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Totals Breakdown */}
        <div className="py-2 border-b border-dashed border-slate-400 space-y-1 tabular-nums">
          <div className="flex justify-between">
            <span>Subtotal:</span>
            <span>{formatRupees(invoice.subtotal)}</span>
          </div>
          {(invoice.discountAmount || 0) > 0 && (
            <div className="flex justify-between">
              <span>Discount:</span>
              <span>-{formatRupees(invoice.discountAmount)}</span>
            </div>
          )}
          {(invoice.igstAmount || 0) > 0 ? (
            <div className="flex justify-between">
              <span>IGST:</span>
              <span>{formatRupees(invoice.igstAmount)}</span>
            </div>
          ) : totalTaxPaise > 0 ? (
            <>
              <div className="flex justify-between">
                <span>CGST:</span>
                <span>{formatRupees(invoice.cgstAmount || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span>SGST:</span>
                <span>{formatRupees(invoice.sgstAmount || 0)}</span>
              </div>
            </>
          ) : null}
          {(invoice.roundOffAmount || 0) !== 0 && (
            <div className="flex justify-between">
              <span>Round Off:</span>
              <span>{formatRupees(invoice.roundOffAmount)}</span>
            </div>
          )}
          <div className="flex justify-between text-xs font-bold pt-1 border-t border-slate-400">
            <span>TOTAL:</span>
            <span>{formatRupees(invoice.grandTotal)}</span>
          </div>
          <div className="flex justify-between font-bold">
            <span>PAID:</span>
            <span>{formatRupees(invoice.paidAmount || 0)}</span>
          </div>
          {!isVoided && balanceDuePaise > 0 && (
            <div className="flex justify-between font-bold">
              <span>DUE:</span>
              <span>{formatRupees(balanceDuePaise)}</span>
            </div>
          )}
          {invoice.settlements && invoice.settlements.length > 0 && (
            <div className="pt-1 border-t border-dashed border-slate-300 space-y-0.5">
              <div className="font-bold">Settlements:</div>
              {invoice.settlements.map((s, idx) => (
                <div key={`${s.date}-${s.amount}-${idx}`} className="flex justify-between">
                  <span>
                    #{idx + 1} ({s.paymentMode}):
                  </span>
                  <span>+{formatRupees(s.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="text-center pt-2.5 pb-1 space-y-1">
          {hasUpi && !isVoided && (
            <div className="py-2 px-1.5 border border-dashed border-slate-400 rounded-sm flex flex-col items-center gap-1">
              <div className="p-1 bg-white">
                <QRCodeSVG value={upiUri} size={is58 ? 84 : 104} level="M" />
              </div>
              <div className="font-bold">Scan to Pay via UPI</div>
              <div className="break-all text-[9px]">{business?.upiId}</div>
            </div>
          )}
          <div className="text-slate-600 pt-1">
            {business?.invoiceFooterNote || 'Thank you! Visit again.'}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Invoice Preview & Print"
        maxWidth="4xl"
        hideHeader
        bodyClassName="p-0 flex flex-col max-h-[92dvh]"
      >
        {/* Top Control Bar */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div
            role="tablist"
            aria-label="Invoice print format"
            className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl overflow-x-auto no-scrollbar max-w-full"
          >
            {(
              [
                { id: 'A4', label: 'A4 Tax', icon: FileText },
                { id: 'THERMAL_80', label: '80mm', icon: Receipt },
                { id: 'THERMAL_58', label: '58mm', icon: Receipt },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = printMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPrintMode(tab.id)}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500/40',
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  )}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Share2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />}
              onClick={handleWhatsAppShare}
            >
              WhatsApp
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Printer className="w-4 h-4" aria-hidden="true" />}
              onClick={() => setIsPrinting(true)}
            >
              Print / PDF
            </Button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close print preview"
              className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500/40 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Preview Stage */}
        <div className="p-4 sm:p-8 overflow-auto flex-1 bg-slate-100/70 dark:bg-slate-950/70 flex justify-center items-start">
          {renderDocument(false)}
        </div>
      </Modal>

      {/* Isolated Print Portal (only visible in @media print) */}
      {isPrinting &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="print-portal-root hidden print:block">{renderDocument(true)}</div>,
          document.body
        )}
    </>
  );
}

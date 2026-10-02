'use client';

import React, { useState } from 'react';
import {
  Printer,
  Receipt,
  FileText,
  Share2,
  X,
  QrCode,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  formatRupees,
  formatDisplayDate,
  Transaction,
  TransactionItem,
  BusinessProfile,
} from '@invoice/shared';

interface InvoicePrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: Transaction | null;
  business: BusinessProfile | null;
}

export function InvoicePrintModal({
  isOpen,
  onClose,
  invoice,
  business,
}: InvoicePrintModalProps) {
  const [printMode, setPrintMode] = useState<'A4' | 'THERMAL'>('A4');

  if (!isOpen || !invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsAppShare = () => {
    const storeName = business?.businessName || 'Our Store';
    const amount = formatRupees(invoice.grandTotal);
    const text = encodeURIComponent(
      `Dear ${invoice.partyName || 'Customer'}, thank you for shopping at *${storeName}*! Your tax invoice ${invoice.invoiceNumber || invoice.id} for *${amount}* (${invoice.status}) is confirmed. Have a wonderful day!`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const totalTaxPaise =
    (invoice.cgstAmount || 0) + (invoice.sgstAmount || 0) + (invoice.igstAmount || 0);

  const invoiceItems: TransactionItem[] =
    invoice.items && invoice.items.length > 0
      ? invoice.items
      : [
          {
            id: 'it-default',
            transactionId: invoice.id,
            productName: 'General Store Merchandise',
            hsnSacCode: '1001',
            serialNumber: null,
            warrantyPeriod: null,
            quantity: 1,
            unitPrice: invoice.subtotal,
            discountAmount: 0,
            taxAmount: totalTaxPaise,
            total: invoice.grandTotal,
          },
        ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      {/* Container */}
      <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Top Control Bar (Hidden when printing) */}
        <div className="print:hidden px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
          {/* Format Switcher */}
          <div className="flex items-center gap-2 p-1 bg-slate-200/70 rounded-xl">
            <button
              onClick={() => setPrintMode('A4')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                printMode === 'A4'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>A4 Tax Invoice</span>
            </button>
            <button
              onClick={() => setPrintMode('THERMAL')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                printMode === 'THERMAL'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>58mm Thermal POS</span>
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Share2 className="w-4 h-4 text-emerald-600" />}
              onClick={handleWhatsAppShare}
            >
              WhatsApp
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Printer className="w-4 h-4" />}
              onClick={handlePrint}
            >
              Print / Save PDF
            </Button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors ml-2"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Area */}
        <div className="p-8 overflow-y-auto flex-1 bg-slate-100/50 flex justify-center print:p-0 print:bg-white">
          {printMode === 'A4' ? (
            /* ========================================================
               A4 TAX INVOICE FORMAT (Rule 46 CGST Compliant)
               ======================================================== */
            <div className="w-full max-w-200 bg-white border border-slate-300 p-8 shadow-sm print:border-none print:shadow-none print:p-0 text-slate-900 text-xs">
              {/* Document Title & Badge */}
              <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4">
                <div>
                  <h1 className="text-2xl font-black uppercase tracking-tight text-slate-900">
                    TAX INVOICE
                  </h1>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    Original for Recipient
                  </span>
                </div>
                <div className="text-right">
                  <div className="text-lg font-black text-blue-600 font-mono">
                    {invoice.invoiceNumber || invoice.id}
                  </div>
                  <div className="text-slate-500 font-medium mt-0.5">
                    Date: <strong className="text-slate-900">{formatDisplayDate(invoice.date)}</strong>
                  </div>
                </div>
              </div>

              {/* Seller & Buyer Two-Column Grid */}
              <div className="grid grid-cols-2 gap-6 py-4 border-b border-slate-200">
                {/* Seller (Storefront) */}
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Sold By (Supplier)
                  </span>
                  <div className="text-sm font-black text-slate-900">
                    {business?.businessName || 'InvoiceApp Default Store'}
                  </div>
                  <div className="text-slate-600">{business?.address || 'Main Market Road, City'}</div>
                  <div className="font-mono text-[11px] pt-0.5 font-bold">
                    GSTIN: {business?.gstin || 'Unregistered MSME'}
                  </div>
                  <div className="text-slate-500 text-[11px]">
                    State: {business?.stateCode || '24 (Gujarat)'} | Phone: {business?.phone || 'N/A'}
                  </div>
                </div>

                {/* Buyer (Customer) */}
                <div className="space-y-1 text-right sm:text-left">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Billed To (Customer)
                  </span>
                  <div className="text-sm font-black text-slate-900">
                    {invoice.partyName || 'Cash / Retail Consumer'}
                  </div>
                  <div className="text-slate-600">Place of Supply: {invoice.placeOfSupplyStateCode || business?.stateCode || '24'}</div>
                  <div className="text-slate-500 pt-0.5">
                    Payment Status: <strong className="uppercase text-slate-900 font-bold">{invoice.status}</strong>
                  </div>
                  <div className="text-slate-500 text-[11px]">
                    Mode: <strong className="font-mono text-slate-800">{invoice.paymentMode}</strong>
                  </div>
                </div>
              </div>

              {/* Items Table */}
              <div className="py-4">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b-2 border-slate-900 bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-700">
                      <th className="py-2.5 px-2 w-10 text-center">#</th>
                      <th className="py-2.5 px-3">Item Description</th>
                      <th className="py-2.5 px-2 text-center">HSN</th>
                      <th className="py-2.5 px-2 text-center">Qty</th>
                      <th className="py-2.5 px-3 text-right">Rate</th>
                      <th className="py-2.5 px-3 text-right">Taxable</th>
                      <th className="py-2.5 px-3 text-right">Tax</th>
                      <th className="py-2.5 px-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {invoiceItems.map((it, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="py-2 px-2 text-center font-mono text-slate-400">{idx + 1}</td>
                        <td className="py-2 px-3">
                          <div className="font-bold text-slate-900">{it.productName}</div>
                          {(it.serialNumber || it.warrantyPeriod) && (
                            <div className="text-[10px] text-slate-500 font-mono flex items-center gap-2 mt-0.5">
                              {it.serialNumber && <span>SN/IMEI: {it.serialNumber}</span>}
                              {it.warrantyPeriod && <span>War: {it.warrantyPeriod}</span>}
                            </div>
                          )}
                        </td>
                        <td className="py-2 px-2 text-center font-mono text-slate-500 text-[11px]">
                          {it.hsnSacCode || '-'}
                        </td>
                        <td className="py-2 px-2 text-center font-bold text-slate-800">{it.quantity}</td>
                        <td className="py-2 px-3 text-right font-mono text-slate-600">
                          {formatRupees(it.unitPrice)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-slate-600">
                          {formatRupees(it.total - it.taxAmount)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-slate-500">
                          {formatRupees(it.taxAmount)}
                        </td>
                        <td className="py-2 px-3 text-right font-black font-mono text-slate-900">
                          {formatRupees(it.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Bottom Settlement & Tax Breakdown */}
              <div className="grid grid-cols-2 gap-6 pt-2 border-t-2 border-slate-900">
                {/* Bank & Settlement Details */}
                <div className="space-y-3">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      Bank Settlement Details
                    </span>
                    <div className="text-[11px] text-slate-700">
                      Bank: <strong>{business?.bankName || 'HDFC Bank'}</strong>
                    </div>
                    <div className="text-[11px] text-slate-700 font-mono">
                      A/C: <strong>{business?.bankAccountNo || '50200012345678'}</strong>
                    </div>
                    <div className="text-[11px] text-slate-700 font-mono">
                      IFSC: <strong>{business?.bankIfsc || 'HDFC0001234'}</strong>
                    </div>
                    {business?.upiId && (
                      <div className="text-[11px] text-blue-700 font-mono pt-1">
                        UPI: <strong>{business.upiId}</strong>
                      </div>
                    )}
                  </div>

                  <div className="text-[10px] text-slate-500 italic">
                    {business?.invoiceFooterNote ||
                      'Terms: Goods once sold will not be accepted back. Thank you for your patronage!'}
                  </div>
                </div>

                {/* Subtotal / Tax / Grand Total */}
                <div className="space-y-2">
                  <div className="flex justify-between py-1 border-b border-slate-100 text-slate-600">
                    <span>Taxable Subtotal:</span>
                    <span className="font-mono font-semibold">{formatRupees(invoice.subtotal)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100 text-slate-600">
                    <span>CGST:</span>
                    <span className="font-mono">{formatRupees(invoice.cgstAmount || 0)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100 text-slate-600">
                    <span>SGST:</span>
                    <span className="font-mono">{formatRupees(invoice.sgstAmount || 0)}</span>
                  </div>
                  {invoice.igstAmount > 0 && (
                    <div className="flex justify-between py-1 border-b border-slate-100 text-slate-600">
                      <span>IGST:</span>
                      <span className="font-mono">{formatRupees(invoice.igstAmount)}</span>
                    </div>
                  )}
                  {invoice.roundOffAmount !== 0 && (
                    <div className="flex justify-between py-1 text-slate-500 text-[11px]">
                      <span>Round Off:</span>
                      <span className="font-mono">{formatRupees(invoice.roundOffAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between py-2 border-t-2 border-slate-900 text-base font-black text-slate-900">
                    <span>Total Payable:</span>
                    <span className="font-mono text-blue-600">{formatRupees(invoice.grandTotal)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-emerald-700 font-bold">
                    <span>Amount Received:</span>
                    <span>Total Paid:</span>
                    <span className="font-mono">{formatRupees(invoice.paidAmount || 0)}</span>
                  </div>
                  {invoice.grandTotal - (invoice.paidAmount || 0) > 0 ? (
                    <div className="flex justify-between text-[11px] text-rose-700 font-bold">
                      <span>Balance Due (Udhar):</span>
                      <span className="font-mono">{formatRupees(invoice.grandTotal - (invoice.paidAmount || 0))}</span>
                    </div>
                  ) : (
                    <div className="flex justify-between text-[10px] text-emerald-700 font-semibold">
                      <span>Payment Status:</span>
                      <span>FULLY SETTLED</span>
                    </div>
                  )}
                  {invoice.settlements && invoice.settlements.length > 0 && (
                    <div className="pt-1.5 border-t border-slate-100 text-[10px] text-slate-500 space-y-0.5">
                      <span className="font-bold text-slate-600 block">Settlement History:</span>
                      {invoice.settlements.map((s, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span>Inst. #{idx + 1} ({s.paymentMode}) - {formatDisplayDate(s.date)}</span>
                          <span className="font-mono text-emerald-600 font-bold">+{formatRupees(s.amount)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Authorized Signatory */}
              <div className="pt-10 flex justify-between items-end text-slate-500 text-[10px]">
                <div>Electronically Generated Tax Invoice. No signature required.</div>
                <div className="text-right border-t border-slate-400 pt-2 w-48">
                  <div className="font-bold text-slate-900 text-xs">For {business?.businessName || 'Store'}</div>
                  <span className="text-[10px]">Authorized Signatory</span>
                </div>
              </div>
            </div>
          ) : (
            /* ========================================================
               58mm THERMAL POS RECEIPT FORMAT
               ======================================================== */
            <div className="w-75 bg-white border border-slate-300 p-4 shadow-sm font-mono text-[11px] text-slate-900 print:border-none print:shadow-none print:p-0">
              <div className="text-center pb-2 border-b border-dashed border-slate-400 space-y-0.5">
                <div className="text-sm font-black uppercase">
                  {business?.businessName || 'InvoiceApp POS'}
                </div>
                <div className="text-[10px] text-slate-500">{business?.address || 'Store Location'}</div>
                <div className="text-[10px] font-bold">GST: {business?.gstin || 'URP'}</div>
                <div className="text-[10px]">Tel: {business?.phone || 'N/A'}</div>
              </div>

              <div className="py-2 border-b border-dashed border-slate-400 text-[10px] space-y-0.5">
                <div className="flex justify-between">
                  <span>Bill: {invoice.invoiceNumber || invoice.id}</span>
                  <span>{formatDisplayDate(invoice.date)}</span>
                </div>
                <div>Customer: {invoice.partyName || 'Walk-in'}</div>
                <div>Payment: {invoice.paymentMode} ({invoice.status})</div>
              </div>

              {/* Items List */}
              <div className="py-2 border-b border-dashed border-slate-400 space-y-1">
                {invoiceItems.map((item, i) => (
                  <div key={i}>
                    <div className="font-bold truncate">{item.productName}</div>
                    {(item.serialNumber || item.warrantyPeriod) && (
                      <div className="text-[9px] text-slate-500 font-mono">
                        {item.serialNumber && `SN: ${item.serialNumber} `}
                        {item.warrantyPeriod && `War: ${item.warrantyPeriod}`}
                      </div>
                    )}
                    <div className="flex justify-between text-slate-600 text-[10px]">
                      <span>{item.quantity} x {formatRupees(item.unitPrice)}</span>
                      <span className="font-bold text-slate-900">{formatRupees(item.total)}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Total Summary */}
              <div className="py-2 border-b border-dashed border-slate-400 space-y-1">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>{formatRupees(invoice.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Tax (GST):</span>
                  <span>{formatRupees(totalTaxPaise)}</span>
                </div>
                <div className="flex justify-between text-sm font-black pt-1 border-t border-slate-300">
                  <span>TOTAL:</span>
                  <span>{formatRupees(invoice.grandTotal)}</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>PAID:</span>
                  <span>{formatRupees(invoice.paidAmount || 0)}</span>
                </div>
                {invoice.grandTotal - (invoice.paidAmount || 0) > 0 ? (
                  <div className="flex justify-between text-rose-700 font-bold">
                    <span>BALANCE DUE:</span>
                    <span>{formatRupees(invoice.grandTotal - (invoice.paidAmount || 0))}</span>
                  </div>
                ) : (
                  <div className="flex justify-between text-slate-500 text-[10px]">
                    <span>STATUS:</span>
                    <span className="font-bold text-emerald-700">FULLY SETTLED</span>
                  </div>
                )}
                {invoice.settlements && invoice.settlements.length > 0 && (
                  <div className="pt-1 border-t border-dashed border-slate-300 text-[9px] text-slate-500 space-y-0.5">
                    <div className="font-bold">Settlements:</div>
                    {invoice.settlements.map((s, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>#{idx + 1} ({s.paymentMode}):</span>
                        <span className="font-mono font-bold text-emerald-600">+{formatRupees(s.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="text-center pt-3 pb-1 text-[10px] space-y-1">
                <QrCode className="w-12 h-12 mx-auto text-slate-800" />
                <div className="font-bold">Scan to Pay via UPI</div>
                <div className="text-[9px] text-slate-400">
                  {business?.invoiceFooterNote || 'Thank you! Visit again.'}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

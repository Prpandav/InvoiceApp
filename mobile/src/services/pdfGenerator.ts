import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';
import { BusinessProfile, Transaction, TransactionItem } from '../types/models';
import { formatRupees } from '../utils/currency';
import { formatDisplayDate } from '../utils/dates';

interface InvoicePdfData {
  business: BusinessProfile;
  transaction: Transaction;
  items: TransactionItem[];
}

export const generateInvoiceHtml = async ({ business, transaction, items }: InvoicePdfData): Promise<string> => {
  let logoImgHtml = '';
  if (business.logoUri) {
    try {
      const base64Data = await FileSystem.readAsStringAsync(business.logoUri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      const ext = business.logoUri.split('.').pop()?.toLowerCase() || 'png';
      const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : 'image/png';
      logoImgHtml = `<img src="data:${mime};base64,${base64Data}" style="max-height: 70px; max-width: 120px; object-fit: contain; margin-right: 16px; border-radius: 6px;" />`;
    } catch (e) {
      logoImgHtml = `<img src="${business.logoUri}" style="max-height: 70px; max-width: 120px; object-fit: contain; margin-right: 16px; border-radius: 6px;" />`;
    }
  }

  // Generate table rows for line items
  const itemsHtml = items
    .map(
      (item, idx) => `
      <tr>
        <td style="text-align: center;">${idx + 1}</td>
        <td><strong>${item.productName || 'Item'}</strong></td>
        <td style="text-align: center;">${item.hsnSacCode || '-'}</td>
        <td style="text-align: center;">${item.quantity}</td>
        <td style="text-align: right;">${formatRupees(item.unitPrice)}</td>
        <td style="text-align: right;">${formatRupees(item.taxAmount)}</td>
        <td style="text-align: right;"><strong>${formatRupees(item.total)}</strong></td>
      </tr>
    `
    )
    .join('');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <style>
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 24px; color: #0f172a; font-size: 13px; }
        .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #2563eb; padding-bottom: 12px; }
        .title { font-size: 22px; font-weight: bold; color: #1e3a8a; }
        .meta-section { display: flex; justify-content: space-between; margin-top: 16px; }
        .box { width: 48%; border: 1px solid #e2e8f0; padding: 10px; border-radius: 6px; }
        table { width: 100%; border-collapse: collapse; margin-top: 16px; }
        th { background-color: #f1f5f9; border: 1px solid #cbd5e1; padding: 8px; text-align: left; font-size: 11px; }
        td { border: 1px solid #e2e8f0; padding: 8px; font-size: 12px; }
        .totals-table { width: 50%; margin-left: auto; margin-top: 16px; }
        .totals-table td { border: none; padding: 4px 8px; }
        .grand-total { font-size: 16px; font-weight: bold; color: #1e3a8a; background-color: #eff6ff; }
        .footer { margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 8px; text-align: center; color: #64748b; font-size: 11px; }
      </style>
    </head>
    <body>
      <div class="header">
        <div style="display: flex; align-items: center;">
          ${logoImgHtml}
          <div>
            <div class="title">${business.businessName}</div>
            <div>${business.address || ''}</div>
            <div>Phone: ${business.phone} | Email: ${business.email}</div>
            <div><strong>GSTIN:</strong> ${business.gstin || 'Unregistered'}</div>
          </div>
        </div>
        <div style="text-align: right;">
          <h2 style="margin: 0; color: #2563eb;">TAX INVOICE</h2>
          <div><strong>Invoice #:</strong> ${transaction.invoiceNumber || 'DRAFT'}</div>
          <div><strong>Date:</strong> ${formatDisplayDate(transaction.date)}</div>
          <div><strong>Place of Supply:</strong> State ${transaction.placeOfSupplyStateCode || business.stateCode}</div>
        </div>
      </div>

      <div class="meta-section">
        <div class="box">
          <strong>Billed To:</strong>
          <div>${transaction.partyName || 'Customer'}</div>
          <div>Payment Mode: <strong>${transaction.paymentMode}</strong></div>
          <div>Payment Status: <strong>${transaction.status}</strong></div>
        </div>
        <div class="box">
          <strong>Bank / UPI Details:</strong>
          <div>UPI ID: ${business.upiId || 'N/A'}</div>
          <div>Bank: ${business.bankName || 'N/A'}</div>
          <div>A/C: ${business.bankAccountNo || 'N/A'} (IFSC: ${business.bankIfsc || 'N/A'})</div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th style="width: 5%; text-align: center;">#</th>
            <th style="width: 40%;">Item Description</th>
            <th style="width: 15%; text-align: center;">HSN/SAC</th>
            <th style="width: 10%; text-align: center;">Qty</th>
            <th style="width: 15%; text-align: right;">Rate</th>
            <th style="width: 15%; text-align: right;">Tax</th>
            <th style="width: 15%; text-align: right;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHtml}
        </tbody>
      </table>

      <table class="totals-table">
        <tr>
          <td>Subtotal:</td>
          <td style="text-align: right;">${formatRupees(transaction.subtotal)}</td>
        </tr>
        ${transaction.discountAmount > 0 ? `<tr><td>Discount:</td><td style="text-align: right;">-${formatRupees(transaction.discountAmount)}</td></tr>` : ''}
        ${transaction.cgstAmount > 0 ? `<tr><td>CGST:</td><td style="text-align: right;">${formatRupees(transaction.cgstAmount)}</td></tr>` : ''}
        ${transaction.sgstAmount > 0 ? `<tr><td>SGST:</td><td style="text-align: right;">${formatRupees(transaction.sgstAmount)}</td></tr>` : ''}
        ${transaction.igstAmount > 0 ? `<tr><td>IGST:</td><td style="text-align: right;">${formatRupees(transaction.igstAmount)}</td></tr>` : ''}
        <tr class="grand-total">
          <td>Grand Total:</td>
          <td style="text-align: right;">${formatRupees(transaction.grandTotal)}</td>
        </tr>
        <tr>
          <td>Paid Amount:</td>
          <td style="text-align: right;">${formatRupees(transaction.paidAmount)}</td>
        </tr>
      </table>

      <div class="footer">
        <div>${business.invoiceFooterNote || 'Thank you for your business!'}</div>
        <div>This is a computer-generated tax invoice.</div>
      </div>
    </body>
    </html>
  `;
};

// Print directly using system print dialog
export const printInvoiceDirect = async (data: InvoicePdfData): Promise<void> => {
  const html = await generateInvoiceHtml(data);
  await Print.printAsync({ html });
};

// Generate PDF and open system share sheet
export const shareInvoicePdf = async (data: InvoicePdfData): Promise<void> => {
  const html = await generateInvoiceHtml(data);
  if (await Sharing.isAvailableAsync()) {
    const { uri } = await Print.printToFileAsync({ html });
    await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
  } else {
    await Print.printAsync({ html });
  }
};
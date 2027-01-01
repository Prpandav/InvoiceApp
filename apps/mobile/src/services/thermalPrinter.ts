import { BusinessProfile, Transaction, TransactionItem } from '../types/models';
import { formatRupees } from '../utils/currency';
import { formatDisplayDate } from '../utils/dates';

interface ThermalData {
  business: BusinessProfile;
  transaction: Transaction;
  items: TransactionItem[];
}

export const formatThermalReceiptText = ({ business, transaction, items }: ThermalData): string => {
  const divider = '--------------------------------\n';
  const doubleDivider = '================================\n';

  let receipt = '';

  // 1. Center aligned shop header
  receipt += `${business.businessName.toUpperCase()}\n`;
  if (business.address) receipt += `${business.address}\n`;
  receipt += `Phone: ${business.phone}\n`;
  if (business.gstin) receipt += `GSTIN: ${business.gstin}\n`;
  receipt += doubleDivider;

  // 2. Invoice and Customer info
  receipt += `INV: ${transaction.invoiceNumber || 'DRAFT'}\n`;
  receipt += `Date: ${formatDisplayDate(transaction.date)}\n`;
  receipt += `Customer: ${transaction.partyName || 'Customer'}\n`;
  receipt += `Mode: ${transaction.paymentMode}\n`;
  receipt += divider;

  // 3. Line items (aligned 32-char thermal roll: Item 12 | Qty 4 | Rate 7 | Amt 7)
  receipt += 'Item          Qty   Rate    Amt\n';
  receipt += divider;

  items.forEach((item) => {
    const name = (item.productName || 'Item').substring(0, 12).padEnd(12, ' ');
    const qty = item.quantity.toString().padStart(4, ' ');
    const rate = (item.unitPrice / 100).toFixed(0).padStart(6, ' ');
    const totalAmt = (item.total / 100).toFixed(0).padStart(7, ' ');
    receipt += `${name} ${qty} ${rate} ${totalAmt}\n`;
    if (item.serialNumber || item.warrantyPeriod) {
      const meta = [
        item.serialNumber ? `SN:${item.serialNumber}` : '',
        item.warrantyPeriod ? `War:${item.warrantyPeriod}` : '',
      ]
        .filter(Boolean)
        .join(' ');
      receipt += `  ${meta}\n`;
    }
  });

  receipt += divider;

  // 4. Financial totals
  receipt += `Subtotal:             ${formatRupees(transaction.subtotal)}\n`;
  if (transaction.discountAmount > 0) {
    receipt += `Discount:            -${formatRupees(transaction.discountAmount)}\n`;
  }
  if (transaction.cgstAmount > 0) receipt += `CGST:                 ${formatRupees(transaction.cgstAmount)}\n`;
  if (transaction.sgstAmount > 0) receipt += `SGST:                 ${formatRupees(transaction.sgstAmount)}\n`;
  if (transaction.igstAmount > 0) receipt += `IGST:                 ${formatRupees(transaction.igstAmount)}\n`;

  receipt += doubleDivider;
  receipt += `TOTAL:               ${formatRupees(transaction.grandTotal)}\n`;
  receipt += `PAID:                ${formatRupees(transaction.paidAmount)}\n`;
  receipt += doubleDivider;

  // 5. Footer and UPI note
  if (business.upiId) receipt += `UPI Pay: ${business.upiId}\n`;
  receipt += `\n${business.invoiceFooterNote || 'Thank you! Visit again.'}\n\n\n`;

  return receipt;
};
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

  // 3. Line items
  receipt += 'Item             Qty  Price  Amt\n';
  receipt += divider;

  items.forEach((item) => {
    const name = item.productName ? item.productName.substring(0, 14).padEnd(14, ' ') : 'Item          ';
    const qty = item.quantity.toString().padStart(3, ' ');
    const totalAmt = (item.total / 100).toFixed(0).padStart(6, ' ');
    receipt += `${name} ${qty} ${totalAmt}\n`;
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
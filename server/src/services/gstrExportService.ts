import { prisma } from '../config/database';
import { paiseToRupees } from '../utils/paiseMath';

export const generateGstr1Csv = async (businessId: string, startDate: Date, endDate: Date): Promise<string> => {
  const transactions = await prisma.transaction.findMany({
    where: {
      businessId,
      transactionType: 'SALE',
      isVoided: 0,
      date: { gte: startDate, lte: endDate },
    },
    include: { party: true },
    orderBy: { date: 'asc' },
  });

  let csv = 'Invoice Number,Date,Customer Name,GSTIN,Place of Supply,Taxable Value (Rs),CGST (Rs),SGST (Rs),IGST (Rs),Grand Total (Rs)\n';

  transactions.forEach((txn) => {
    const dateStr = txn.date.toISOString().split('T')[0];
    const customerName = txn.party?.name || 'Walk-in Customer';
    const gstin = txn.party?.gstin || 'URD'; 
    const stateCode = txn.placeOfSupplyStateCode || txn.party?.stateCode || '24';
    
    // 2. Use the utility function instead of manual math!
    const taxableValue = paiseToRupees(txn.subtotal);
    const cgst = paiseToRupees(txn.cgstAmount);
    const sgst = paiseToRupees(txn.sgstAmount);
    const igst = paiseToRupees(txn.igstAmount);
    const grandTotal = paiseToRupees(txn.grandTotal);

    csv += `${txn.invoiceNumber || 'DRAFT'},${dateStr},"${customerName}",${gstin},${stateCode},${taxableValue},${cgst},${sgst},${igst},${grandTotal}\n`;
  });

  return csv;
};
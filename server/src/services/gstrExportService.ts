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
    
    // Safely parse amounts (fallback to 0 if undefined/null)
    const taxableValue = paiseToRupees(txn.subtotal || 0);
    const cgst = paiseToRupees(txn.cgstAmount || 0);
    const sgst = paiseToRupees(txn.sgstAmount || 0);
    const igst = paiseToRupees(txn.igstAmount || 0);
    const grandTotal = paiseToRupees(txn.grandTotal || 0);

    csv += `${txn.invoiceNumber || 'DRAFT'},${dateStr},"${customerName}",${gstin},${stateCode},${taxableValue},${cgst},${sgst},${igst},${grandTotal}\n`;
  });

  return csv;
};
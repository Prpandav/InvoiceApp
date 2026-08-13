import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const generateGstr1Csv = async (businessId: string, startDate: Date, endDate: Date): Promise<string> => {
  const transactions = await prisma.transaction.findMany({
    where: {
      businessId,
      transactionType: 'SALE',
      isVoided: 0,
      date: {
        gte: startDate,
        lte: endDate,
      },
    },
    include: {
      party: true, // Fetch customer details for the GSTIN
    },
    orderBy: {
      date: 'asc',
    },
  });

  // GSTR-1 Standard CSV Header
  let csv = 'Invoice Number,Date,Customer Name,GSTIN,Place of Supply,Taxable Value (Rs),CGST (Rs),SGST (Rs),IGST (Rs),Grand Total (Rs)\n';

  transactions.forEach((txn) => {
    const dateStr = txn.date.toISOString().split('T')[0];
    const customerName = txn.party?.name || 'Walk-in Customer';
    const gstin = txn.party?.gstin || 'URD'; // URD = Unregistered Dealer
    const stateCode = txn.placeOfSupplyStateCode || txn.party?.stateCode || '24';
    
    // Convert paise back to standard decimal Rupees for the CA
    const taxableValue = (txn.subtotal / 100).toFixed(2);
    const cgst = (txn.cgstAmount / 100).toFixed(2);
    const sgst = (txn.sgstAmount / 100).toFixed(2);
    const igst = (txn.igstAmount / 100).toFixed(2);
    const grandTotal = (txn.grandTotal / 100).toFixed(2);

    csv += `${txn.invoiceNumber || 'DRAFT'},${dateStr},"${customerName}",${gstin},${stateCode},${taxableValue},${cgst},${sgst},${igst},${grandTotal}\n`;
  });

  return csv;
};
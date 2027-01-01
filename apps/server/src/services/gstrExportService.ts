import { prisma } from '../config/database';
import { paiseToRupees } from '../utils/paiseMath';

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if (FORMULA_PREFIX_RE.test(str)) str = `'${str}`;
  return `"${str.replace(/"/g, '""')}"`;
}

export const generateGstr1Csv = async (
  businessId: string,
  startDate: Date,
  endDate: Date
): Promise<string> => {
  // Fetch only active sales invoices with customer and product line items
  const transactions = await prisma.transaction.findMany({
    where: {
      businessId,
      transactionType: 'SALE',
      isVoided: 0,
      date: { gte: startDate, lte: endDate },
    },
    include: {
      party: true,
      business: true,
      items: {
        include: { product: true },
      },
    },
    orderBy: { date: 'asc' },
  });

  const csvRows: string[] = [];

  // 1. Invoice-Level Summary Section
  csvRows.push(
    'Category,Invoice Number,Date,Customer Name,GSTIN,Place of Supply,Taxable Value (Rs),CGST (Rs),SGST (Rs),IGST (Rs),Grand Total (Rs)'
  );

  transactions.forEach((txn: any) => {
    const dateStr = txn.date.toISOString().split('T')[0];
    const customerName = txn.party?.name || 'Customer';
    const gstin = txn.party?.gstin || 'URP';
    const stateCode = txn.placeOfSupplyStateCode || txn.party?.stateCode || txn.business.stateCode || '24';
    const category = txn.party?.gstin ? 'B2B' : 'B2CS';

    const taxableValue = paiseToRupees(txn.subtotal || 0);
    const cgst = paiseToRupees(txn.cgstAmount || 0);
    const sgst = paiseToRupees(txn.sgstAmount || 0);
    const igst = paiseToRupees(txn.igstAmount || 0);
    const grandTotal = paiseToRupees(txn.grandTotal || 0);

    csvRows.push(
      `${category},${csvCell(txn.invoiceNumber || 'INV')},${csvCell(dateStr)},${csvCell(customerName)},${csvCell(gstin)},${csvCell(stateCode)},${taxableValue},${cgst},${sgst},${igst},${grandTotal}`
    );
  });

  // 2. Itemized HSN Summary Section
  csvRows.push(
    '\nHSN Summary,HSN Code,Description,UOM,Total Quantity,Total Value (Rs),Taxable Value (Rs),Integrated Tax (Rs),Central Tax (Rs),State Tax (Rs)'
  );

  const hsnMap = new Map<
    string,
    {
      hsn: string;
      desc: string;
      uom: string;
      qty: number;
      taxable: number;
      cgst: number;
      sgst: number;
      igst: number;
      total: number;
    }
  >();

  transactions.forEach((txn: any) => {
    const posState = txn.placeOfSupplyStateCode || txn.party?.stateCode || txn.business.stateCode;
    const isInterState = Boolean(
      posState &&
      txn.business.stateCode &&
      posState !== txn.business.stateCode
    );

    txn.items.forEach((item: any) => {
      const hsn = item.product?.hsnSacCode || '999999';
      const desc = (item.product?.name || 'Goods').replace(/"/g, '""');
      const uom = item.product?.unitOfMeasure || 'PCS';

      const existing = hsnMap.get(hsn) || {
        hsn,
        desc,
        uom,
        qty: 0,
        taxable: 0,
        cgst: 0,
        sgst: 0,
        igst: 0,
        total: 0,
      };

      const lineTaxable = item.unitPrice * item.quantity;
      const lineTax = item.taxAmount;
      const lineTotal = item.total;

      existing.qty += item.quantity;
      existing.taxable += lineTaxable;
      existing.total += lineTotal;

      if (isInterState) {
        existing.igst += lineTax;
      } else {
        const lineCgst = Math.round(lineTax / 2);
        existing.cgst += lineCgst;
        existing.sgst += lineTax - lineCgst;
      }

      hsnMap.set(hsn, existing);
    });
  });

  hsnMap.forEach((entry) => {
    csvRows.push(
      `HSN,${csvCell(entry.hsn)},${csvCell(entry.desc)},${csvCell(entry.uom)},${entry.qty.toFixed(2)},${paiseToRupees(entry.total)},${paiseToRupees(entry.taxable)},${paiseToRupees(entry.igst)},${paiseToRupees(entry.cgst)},${paiseToRupees(entry.sgst)}`
    );
  });

  return csvRows.join('\n');
};
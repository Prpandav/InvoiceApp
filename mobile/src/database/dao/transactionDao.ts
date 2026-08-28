import { db } from '../sqlite';
import * as Crypto from 'expo-crypto';
import { Transaction, TransactionItem } from '../../types/models';
import { getCurrentISODate } from '../../utils/dates';
import { productDao } from './productDao';
import { partyDao } from './partyDao';

export const transactionDao = {
  getAll: (businessId: string): Transaction[] => {
    const rows = db.getAllSync<any>(
      `SELECT t.*, p.name as partyName 
       FROM transactions t 
       LEFT JOIN parties p ON t.party_id = p.id 
       WHERE t.business_id = ? 
       ORDER BY t.date DESC`,
      [businessId]
    );

    return rows.map((txn: any) => ({
      id: txn.id,
      businessId: txn.business_id,
      transactionType: txn.transaction_type,
      invoiceNumber: txn.invoice_number,
      referenceTransactionId: txn.reference_transaction_id,
      partyId: txn.party_id,
      partyName: txn.partyName,
      placeOfSupplyStateCode: txn.place_of_supply_state_code,
      date: txn.date,
      subtotal: Number(txn.subtotal) || 0,
      discountAmount: Number(txn.discount_amount) || 0,
      cgstAmount: Number(txn.cgst_amount) || 0,
      sgstAmount: Number(txn.sgst_amount) || 0,
      igstAmount: Number(txn.igst_amount) || 0,
      roundOffAmount: Number(txn.round_off_amount) || 0,
      grandTotal: Number(txn.grand_total) || 0,
      paidAmount: Number(txn.paid_amount) || 0,
      paymentMode: txn.payment_mode,
      status: txn.status,
      isVoided: txn.is_voided,
      voidReason: txn.void_reason,
      updatedAt: txn.updated_at,
      isSynced: txn.is_synced,
    }));
  },

  getByIdWithItems: (id: string): { transaction: Transaction; items: TransactionItem[] } | null => {
    const txn = db.getFirstSync<any>(
      `SELECT t.*, p.name as partyName, p.phone_number as partyPhone, p.gstin as partyGstin, p.address as partyAddress
       FROM transactions t
       LEFT JOIN parties p ON t.party_id = p.id
       WHERE t.id = ?`,
      [id]
    );

    if (!txn) return null;

    const items = db.getAllSync<any>(
      `SELECT ti.*, pr.name as productName, pr.hsn_sac_code as hsnSacCode
       FROM transaction_items ti
       LEFT JOIN products pr ON ti.product_id = pr.id
       WHERE ti.transaction_id = ?`,
      [id]
    );

    const formattedTxn: Transaction = {
      id: txn.id,
      businessId: txn.business_id,
      transactionType: txn.transaction_type,
      invoiceNumber: txn.invoice_number,
      referenceTransactionId: txn.reference_transaction_id,
      partyId: txn.party_id,
      partyName: txn.partyName,
      placeOfSupplyStateCode: txn.place_of_supply_state_code,
      date: txn.date,
      subtotal: Number(txn.subtotal) || 0,
      discountAmount: Number(txn.discount_amount) || 0,
      cgstAmount: Number(txn.cgst_amount) || 0,
      sgstAmount: Number(txn.sgst_amount) || 0,
      igstAmount: Number(txn.igst_amount) || 0,
      roundOffAmount: Number(txn.round_off_amount) || 0,
      grandTotal: Number(txn.grand_total) || 0,
      paidAmount: Number(txn.paid_amount) || 0,
      paymentMode: txn.payment_mode,
      status: txn.status,
      isVoided: txn.is_voided,
      voidReason: txn.void_reason,
      updatedAt: txn.updated_at,
      isSynced: txn.is_synced,
    };

    const formattedItems: TransactionItem[] = items.map((item: any) => ({
      id: item.id,
      transactionId: item.transaction_id,
      productId: item.product_id,
      productName: item.productName || 'Custom Item',
      hsnSacCode: item.hsnSacCode || 'N/A',
      serialNumber: item.serial_number,
      warrantyPeriod: item.warranty_period,
      quantity: Number(item.quantity) || 0,
      unitPrice: Number(item.unit_price) || 0,
      discountAmount: Number(item.discount_amount) || 0,
      taxAmount: Number(item.tax_amount) || 0,
      total: Number(item.total) || 0,
      updatedAt: item.updated_at,
      isSynced: item.is_synced,
    }));

    return { transaction: formattedTxn, items: formattedItems };
  },

  createSaleInvoice: (
    txn: Omit<Transaction, 'id' | 'isSynced' | 'updatedAt'>,
    items: Omit<TransactionItem, 'id' | 'transactionId' | 'isSynced' | 'updatedAt'>[]
  ): string => {
    const transactionId = Crypto.randomUUID();
    const now = getCurrentISODate();

    const subtotal = Number(txn.subtotal) || 0;
    const discountAmount = Number(txn.discountAmount) || 0;
    const cgstAmount = Number(txn.cgstAmount) || 0;
    const sgstAmount = Number(txn.sgstAmount) || 0;
    const igstAmount = Number(txn.igstAmount) || 0;
    const roundOffAmount = Number(txn.roundOffAmount) || 0;
    const grandTotal = Number(txn.grandTotal) || 0;
    const paidAmount = Number(txn.paidAmount) || 0;

    try {
      db.execSync('BEGIN TRANSACTION;');

      // 1. Insert transaction header record
      db.runSync(
        `INSERT INTO transactions (
          id, business_id, transaction_type, invoice_number, party_id, place_of_supply_state_code,
          date, subtotal, discount_amount, cgst_amount, sgst_amount, igst_amount, round_off_amount,
          grand_total, paid_amount, payment_mode, status, is_voided, updated_at, is_synced
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 0)`,
        [
          transactionId,
          txn.businessId,
          txn.transactionType || 'SALE',
          txn.invoiceNumber || null,
          txn.partyId || null,
          txn.placeOfSupplyStateCode || null,
          txn.date || now,
          subtotal,
          discountAmount,
          cgstAmount,
          sgstAmount,
          igstAmount,
          roundOffAmount,
          grandTotal,
          paidAmount,
          txn.paymentMode || 'CASH',
          txn.status || 'PAID',
          now,
        ]
      );

      // 2. Insert line items and adjust inventory stock
      for (const item of items) {
        const itemId = Crypto.randomUUID();
        const quantity = Number(item.quantity) || 1;
        const unitPrice = Number(item.unitPrice) || 0;
        const itemDiscount = Number(item.discountAmount) || 0;
        const itemTax = Number(item.taxAmount) || 0;
        const itemTotal = Number(item.total) || 0;

        db.runSync(
          `INSERT INTO transaction_items (
            id, transaction_id, product_id, serial_number, warranty_period, quantity, unit_price,
            discount_amount, tax_amount, total, updated_at, is_synced
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
          [
            itemId,
            transactionId,
            item.productId || null,
            item.serialNumber || null,
            item.warrantyPeriod || null,
            quantity,
            unitPrice,
            itemDiscount,
            itemTax,
            itemTotal,
            now,
          ]
        );

        if (item.productId && txn.transactionType === 'SALE') {
          productDao.deductStock(item.productId, quantity);
        }
      }

      // 3. Update customer ledger balance if credit sale
      if (txn.partyId && txn.paymentMode === 'CREDIT') {
        const remainingBalance = grandTotal - paidAmount;
        if (remainingBalance > 0) {
          partyDao.updateBalance(txn.partyId, remainingBalance, true);
        }
      }

      db.execSync('COMMIT;');
      return transactionId;
    } catch (error) {
      db.execSync('ROLLBACK;');
      console.error('Failed to create invoice in transactionDao:', error);
      throw error;
    }
  },
};
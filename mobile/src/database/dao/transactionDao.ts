import { db } from '../sqlite';
import * as Crypto from 'expo-crypto';
import { Transaction, TransactionItem } from '../../types/models';
import { getCurrentISODate } from '../../utils/dates';
import { productDao } from './productDao';
import { partyDao } from './partyDao';

export const transactionDao = {
  // Fetch all transactions sorted by newest first
  getAll: (businessId: string): Transaction[] => {
    return db.getAllSync<Transaction>(
      `SELECT t.*, p.name as partyName 
       FROM transactions t 
       LEFT JOIN parties p ON t.party_id = p.id 
       WHERE t.business_id = ? 
       ORDER BY t.date DESC`,
      [businessId]
    );
  },

  // Fetch a single transaction with all child line items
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
      subtotal: txn.subtotal,
      discountAmount: txn.discount_amount,
      cgstAmount: txn.cgst_amount,
      sgstAmount: txn.sgst_amount,
      igstAmount: txn.igst_amount,
      roundOffAmount: txn.round_off_amount,
      grandTotal: txn.grand_total,
      paidAmount: txn.paid_amount,
      paymentMode: txn.payment_mode,
      status: txn.status,
      isVoided: txn.is_voided,
      voidReason: txn.void_reason,
      updatedAt: txn.updated_at,
      isSynced: txn.is_synced,
    };

    const formattedItems: TransactionItem[] = items.map((item) => ({
      id: item.id,
      transactionId: item.transaction_id,
      productId: item.product_id,
      productName: item.productName || 'Custom Item',
      hsnSacCode: item.hsnSacCode || 'N/A',
      serialNumber: item.serial_number,
      warrantyPeriod: item.warranty_period,
      quantity: item.quantity,
      unitPrice: item.unit_price,
      discountAmount: item.discount_amount,
      taxAmount: item.tax_amount,
      total: item.total,
      updatedAt: item.updated_at,
      isSynced: item.is_synced,
    }));

    return { transaction: formattedTxn, items: formattedItems };
  },

  // Save new invoice and deduct stock atomically
  createSaleInvoice: (
    txn: Omit<Transaction, 'id' | 'isSynced' | 'updatedAt'>,
    items: Omit<TransactionItem, 'id' | 'transactionId' | 'isSynced' | 'updatedAt'>[]
  ): string => {
    const transactionId = Crypto.randomUUID();
    const now = getCurrentISODate();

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
          txn.transactionType,
          txn.invoiceNumber || null,
          txn.partyId || null,
          txn.placeOfSupplyStateCode || null,
          txn.date,
          txn.subtotal,
          txn.discountAmount,
          txn.cgstAmount,
          txn.sgstAmount,
          txn.igstAmount,
          txn.roundOffAmount,
          txn.grandTotal,
          txn.paidAmount,
          txn.paymentMode,
          txn.status,
          now,
        ]
      );

      // 2. Insert line items and adjust inventory stock
      for (const item of items) {
        const itemId = Crypto.randomUUID();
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
            item.quantity,
            item.unitPrice,
            item.discountAmount,
            item.taxAmount,
            item.total,
            now,
          ]
        );

        // Deduct inventory when sale is recorded
        if (item.productId && txn.transactionType === 'SALE') {
          productDao.deductStock(item.productId, item.quantity);
        }
      }

      // 3. Update customer ledger balance if credit sale
      if (txn.partyId && txn.paymentMode === 'CREDIT') {
        const remainingBalance = txn.grandTotal - txn.paidAmount;
        if (remainingBalance > 0) {
          partyDao.updateBalance(txn.partyId, remainingBalance, true);
        }
      }

      db.execSync('COMMIT;');
      return transactionId;
    } catch (error) {
      db.execSync('ROLLBACK;');
      console.error('Failed to create invoice:', error);
      throw error;
    }
  },
};
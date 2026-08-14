import { db } from '../sqlite';
import * as Crypto from 'expo-crypto';
import { Transaction, TransactionItem } from '../../types/models';
import { getCurrentISODate } from '../../utils/dates';
import { productDao } from './productDao';
import { partyDao } from './partyDao';

export const transactionDao = {
  getAll: (businessId: string): Transaction[] => {
    return db.getAllSync<Transaction>(
      'SELECT * FROM transactions WHERE business_id = ? ORDER BY date DESC',
      [businessId]
    );
  },

  createSaleInvoice: (
    txn: Omit<Transaction, 'id' | 'isSynced' | 'updatedAt'>,
    items: Omit<TransactionItem, 'id' | 'transactionId' | 'isSynced' | 'updatedAt'>[]
  ) => {
    const transactionId = Crypto.randomUUID();
    const now = getCurrentISODate();

    try {
      db.execSync('BEGIN TRANSACTION;');

      // 1. Insert Transaction Head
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

      // 2. Insert Items & Update Stock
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

        if (item.productId && txn.transactionType === 'SALE') {
          productDao.deductStock(item.productId, item.quantity);
        }
      }

      // 3. Update Party Ledger (if credit)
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
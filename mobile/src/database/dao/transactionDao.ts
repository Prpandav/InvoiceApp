import { db } from '../sqlite';
import * as Crypto from 'expo-crypto';
import { Transaction, TransactionItem, PaymentMode } from '../../types/models';
import { getCurrentISODate } from '../../utils/dates';
import { productDao } from './productDao';
import { partyDao } from './partyDao';

export const transactionDao = {
  // Fetch transactions with optional type filter ('ALL' | 'SALE' | 'EXPENSE' | 'PAYMENT_IN')
  getAll: (businessId: string, filterType: 'ALL' | 'SALE' | 'EXPENSE' | 'PAYMENT_IN' = 'ALL'): Transaction[] => {
    let query = `
      SELECT t.*, p.name as partyName 
      FROM transactions t 
      LEFT JOIN parties p ON t.party_id = p.id 
      WHERE t.business_id = ? AND t.is_voided = 0
    `;
    const params: any[] = [businessId];

    if (filterType !== 'ALL') {
      query += ` AND t.transaction_type = ?`;
      params.push(filterType);
    }

    query += ` ORDER BY t.date DESC`;

    const rows = db.getAllSync<any>(query, params);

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

  // Fetch all transactions for a specific party (Ledger History)
  getByPartyId: (partyId: string): Transaction[] => {
    const rows = db.getAllSync<any>(
      `SELECT t.*, p.name as partyName 
       FROM transactions t 
       LEFT JOIN parties p ON t.party_id = p.id 
       WHERE t.party_id = ? AND t.is_voided = 0 
       ORDER BY t.date DESC`,
      [partyId]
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

  // Fetch single transaction with all child line items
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

  // Save new invoice and deduct stock atomically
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

      // If credit sale, update party ledger balance
      if (txn.partyId) {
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

  // Settle / Record payment against a specific invoice
  recordInvoicePayment: (params: {
    transactionId: string;
    amountPaise: number;
    paymentMode: PaymentMode;
  }): void => {
    const { transactionId, amountPaise, paymentMode } = params;
    const now = getCurrentISODate();
    const amount = Number(amountPaise) || 0;

    const row = db.getFirstSync<any>(
      'SELECT * FROM transactions WHERE id = ?',
      [transactionId]
    );
    if (!row) throw new Error('Transaction not found');

    const currentPaid = Number(row.paid_amount) || 0;
    const grandTotal = Number(row.grand_total) || 0;
    const newPaidAmount = currentPaid + amount;
    const newStatus = newPaidAmount >= grandTotal ? 'PAID' : 'PARTIAL';

    try {
      db.execSync('BEGIN TRANSACTION;');

      // 1. Update the original invoice
      db.runSync(
        `UPDATE transactions 
         SET paid_amount = ?, status = ?, payment_mode = ?, updated_at = ?, is_synced = 0 
         WHERE id = ?`,
        [newPaidAmount, newStatus, paymentMode, now, transactionId]
      );

      // 2. Reduce the party balance
      if (row.party_id) {
        db.runSync(
          `UPDATE parties 
           SET balance = balance - ?, updated_at = ?, is_synced = 0 
           WHERE id = ?`,
          [amount, now, row.party_id]
        );
      }

      // 3. Create a PAYMENT_IN audit record for daily reconciliation
      const paymentTxnId = Crypto.randomUUID();
      db.runSync(
        `INSERT INTO transactions (
          id, business_id, transaction_type, invoice_number, reference_transaction_id,
          party_id, place_of_supply_state_code, date, subtotal, discount_amount,
          cgst_amount, sgst_amount, igst_amount, round_off_amount, grand_total,
          paid_amount, payment_mode, status, is_voided, void_reason, updated_at, is_synced
        ) VALUES (?, ?, 'PAYMENT_IN', ?, ?, ?, '24', ?, ?, 0, 0, 0, 0, 0, ?, ?, ?, 'PAID', 0, ?, ?, 0)`,
        [
          paymentTxnId,
          row.business_id,
          `REC-${Date.now().toString().slice(-6)}`,
          transactionId,
          row.party_id || null,
          now,
          amount,
          amount,
          amount,
          paymentMode,
          `Payment for ${row.invoice_number || 'Bill'}`,
          now,
        ]
      );

      db.execSync('COMMIT;');
    } catch (error) {
      db.execSync('ROLLBACK;');
      console.error('Failed to record invoice payment:', error);
      throw error;
    }
  },

  // Record bulk payment directly on a customer Khata ledger
  recordPartyPayment: (params: {
    businessId: string;
    partyId: string;
    amountPaise: number;
    paymentMode: PaymentMode;
    notes?: string;
  }): string => {
    const { businessId, partyId, amountPaise, paymentMode, notes } = params;
    const now = getCurrentISODate();
    const amount = Number(amountPaise) || 0;
    const paymentId = Crypto.randomUUID();

    try {
      db.execSync('BEGIN TRANSACTION;');

      // 1. Reduce party's outstanding balance
      db.runSync(
        `UPDATE parties 
         SET balance = balance - ?, updated_at = ?, is_synced = 0 
         WHERE id = ?`,
        [amount, now, partyId]
      );

      // 2. Insert PAYMENT_IN record into transactions ledger
      db.runSync(
        `INSERT INTO transactions (
          id, business_id, transaction_type, invoice_number, party_id,
          place_of_supply_state_code, date, subtotal, discount_amount,
          cgst_amount, sgst_amount, igst_amount, round_off_amount, grand_total,
          paid_amount, payment_mode, status, is_voided, void_reason, updated_at, is_synced
        ) VALUES (?, ?, 'PAYMENT_IN', ?, ?, '24', ?, ?, 0, 0, 0, 0, 0, ?, ?, ?, 'PAID', 0, ?, ?, 0)`,
        [
          paymentId,
          businessId,
          `REC-${Date.now().toString().slice(-6)}`,
          partyId,
          now,
          amount,
          amount,
          amount,
          paymentMode,
          notes ? `Khata Payment: ${notes}` : 'Khata Settlement',
          now,
        ]
      );

      db.execSync('COMMIT;');
      return paymentId;
    } catch (error) {
      db.execSync('ROLLBACK;');
      console.error('Failed to record party payment:', error);
      throw error;
    }
  },

  // Void an existing invoice, restore inventory stock, and reverse party balance
  voidInvoice: (transactionId: string, reason: string): void => {
    const now = getCurrentISODate();
    const txnWithItems = transactionDao.getByIdWithItems(transactionId);
    if (!txnWithItems) throw new Error('Transaction not found');

    const { transaction, items } = txnWithItems;
    if (transaction.isVoided) throw new Error('Invoice is already voided');

    try {
      db.execSync('BEGIN TRANSACTION;');

      // 1. Mark transaction as voided
      db.runSync(
        `UPDATE transactions 
         SET is_voided = 1, void_reason = ?, updated_at = ?, is_synced = 0 
         WHERE id = ?`,
        [reason.trim() || 'Voided by merchant', now, transactionId]
      );

      // 2. Void any linked settlement payment records
      db.runSync(
        `UPDATE transactions 
         SET is_voided = 1, void_reason = ?, updated_at = ?, is_synced = 0 
         WHERE reference_transaction_id = ?`,
        [`Voided with parent ${transaction.invoiceNumber || 'Bill'}`, now, transactionId]
      );

      // 3. Restore inventory stock quantities for all line items
      if (transaction.transactionType === 'SALE') {
        for (const item of items) {
          if (item.productId && item.quantity > 0) {
            productDao.addStock(item.productId, item.quantity);
          }
        }
      }

      // 4. Reverse outstanding party balance if credit was extended
      if (transaction.partyId) {
        const remainingCredit = Math.max(0, transaction.grandTotal - transaction.paidAmount);
        if (remainingCredit > 0) {
          partyDao.updateBalance(transaction.partyId, remainingCredit, false);
        }
      }

      db.execSync('COMMIT;');
    } catch (error) {
      db.execSync('ROLLBACK;');
      console.error('Failed to void invoice in transactionDao:', error);
      throw error;
    }
  },
};
import { storage } from '../utils/storage';
import { db } from '../database/sqlite';
import { syncApi } from '../api/syncApi';
import { apiClient } from '../api/client';
import { Party, Product, Transaction, TransactionItem } from '../types/models';

const LAST_SYNC_KEY = 'last_server_sync_time';

export const syncEngine = {
  // Get count of all local records waiting to sync
  getPendingCount: (): number => {
    try {
      const parties = db.getFirstSync<{ count: number }>(
        'SELECT COUNT(*) as count FROM parties WHERE is_synced = 0'
      )?.count || 0;

      const products = db.getFirstSync<{ count: number }>(
        'SELECT COUNT(*) as count FROM products WHERE is_synced = 0'
      )?.count || 0;

      const txns = db.getFirstSync<{ count: number }>(
        'SELECT COUNT(*) as count FROM transactions WHERE is_synced = 0'
      )?.count || 0;

      const items = db.getFirstSync<{ count: number }>(
        'SELECT COUNT(*) as count FROM transaction_items WHERE is_synced = 0'
      )?.count || 0;

      const business = db.getFirstSync<{ count: number }>(
        'SELECT COUNT(*) as count FROM business_profile WHERE is_synced = 0'
      )?.count || 0;

      return parties + products + txns + items + business;
    } catch (e) {
      return 0;
    }
  },

  // Execute full two-way delta sync cycle
  performSync: async (businessId: string): Promise<{ success: boolean; syncedCount: number }> => {
    let syncedCount = 0;

    // 0. Push unsynced business profile if any
    try {
      const unsyncedBiz = db.getFirstSync<any>(
        'SELECT * FROM business_profile WHERE id = ? AND is_synced = 0',
        [businessId]
      );
      if (unsyncedBiz) {
        await apiClient.put(`/business/${businessId}`, {
          businessName: unsyncedBiz.business_name,
          phone: unsyncedBiz.phone,
          email: unsyncedBiz.email,
          gstin: unsyncedBiz.gstin,
          stateCode: unsyncedBiz.state_code,
          upiId: unsyncedBiz.upi_id,
          bankName: unsyncedBiz.bank_name,
          bankAccountNo: unsyncedBiz.bank_account_no,
          bankIfsc: unsyncedBiz.bank_ifsc,
          address: unsyncedBiz.address,
          invoiceFooterNote: unsyncedBiz.invoice_footer_note,
        });
        db.runSync('UPDATE business_profile SET is_synced = 1 WHERE id = ?', [businessId]);
        syncedCount += 1;
      }
    } catch (bizErr) {
      console.warn('Could not sync business profile:', bizErr);
    }

    // 1. Gather all unsynced local rows
    const unsyncedParties = db.getAllSync<any>(
      'SELECT * FROM parties WHERE business_id = ? AND is_synced = 0',
      [businessId]
    ).map((p: any): Party => ({
      id: p.id,
      businessId: p.business_id,
      name: p.name,
      phoneNumber: p.phone_number,
      partyType: p.party_type,
      gstin: p.gstin,
      stateCode: p.state_code,
      balance: p.balance,
      address: p.address,
      updatedAt: p.updated_at,
    }));

    const unsyncedProducts = db.getAllSync<any>(
      'SELECT * FROM products WHERE business_id = ? AND is_synced = 0',
      [businessId]
    ).map((pr: any): Product => ({
      id: pr.id,
      businessId: pr.business_id,
      name: pr.name,
      hsnSacCode: pr.hsn_sac_code,
      unitOfMeasure: pr.unit_of_measure,
      barcode: pr.barcode,
      salePrice: pr.sale_price,
      purchasePrice: pr.purchase_price,
      taxRate: pr.tax_rate,
      stockQuantity: pr.stock_quantity,
      lowStockThreshold: pr.low_stock_threshold,
      updatedAt: pr.updated_at,
    }));

    const unsyncedTransactions = db.getAllSync<any>(
      'SELECT * FROM transactions WHERE business_id = ? AND is_synced = 0',
      [businessId]
    ).map((t: any): Transaction => ({
      id: t.id,
      businessId: t.business_id,
      transactionType: t.transaction_type,
      invoiceNumber: t.invoice_number,
      referenceTransactionId: t.reference_transaction_id,
      partyId: t.party_id,
      placeOfSupplyStateCode: t.place_of_supply_state_code,
      date: t.date,
      subtotal: t.subtotal,
      discountAmount: t.discount_amount,
      cgstAmount: t.cgst_amount,
      sgstAmount: t.sgst_amount,
      igstAmount: t.igst_amount,
      roundOffAmount: t.round_off_amount,
      grandTotal: t.grand_total,
      paidAmount: t.paid_amount,
      paymentMode: t.payment_mode,
      status: t.status,
      isVoided: t.is_voided,
      voidReason: t.void_reason,
      settlements: (() => {
        if (!t.settlements) return [];
        try {
          const parsed = JSON.parse(t.settlements);
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      })(),
      updatedAt: t.updated_at,
    }));

    const unsyncedItems = db.getAllSync<any>(
      `SELECT ti.* FROM transaction_items ti
       INNER JOIN transactions t ON ti.transaction_id = t.id
       WHERE t.business_id = ? AND ti.is_synced = 0`,
      [businessId]
    ).map((i: any): TransactionItem => ({
      id: i.id,
      transactionId: i.transaction_id,
      productId: i.product_id,
      serialNumber: i.serial_number,
      warrantyPeriod: i.warranty_period,
      quantity: i.quantity,
      unitPrice: i.unit_price,
      discountAmount: i.discount_amount,
      taxAmount: i.tax_amount,
      total: i.total,
      updatedAt: i.updated_at,
    }));

    // 2. Push unsynced changes to server if any exist
    if (
      unsyncedParties.length > 0 ||
      unsyncedProducts.length > 0 ||
      unsyncedTransactions.length > 0 ||
      unsyncedItems.length > 0
    ) {
      const pushRes = await syncApi.pushChanges({
        businessId,
        changes: {
          parties: unsyncedParties,
          products: unsyncedProducts,
          transactions: unsyncedTransactions,
          transactionItems: unsyncedItems,
        },
      });

      db.execSync('BEGIN TRANSACTION;');
      try {
        if (pushRes.syncedIds.parties?.length) {
          const pPlaceholders = pushRes.syncedIds.parties.map(() => '?').join(',');
          db.runSync(`UPDATE parties SET is_synced = 1 WHERE id IN (${pPlaceholders})`, pushRes.syncedIds.parties);
          syncedCount += pushRes.syncedIds.parties.length;
        }

        if (pushRes.syncedIds.products?.length) {
          const prPlaceholders = pushRes.syncedIds.products.map(() => '?').join(',');
          db.runSync(`UPDATE products SET is_synced = 1 WHERE id IN (${prPlaceholders})`, pushRes.syncedIds.products);
          syncedCount += pushRes.syncedIds.products.length;
        }

        if (pushRes.syncedIds.transactions?.length) {
          const tPlaceholders = pushRes.syncedIds.transactions.map(() => '?').join(',');
          db.runSync(`UPDATE transactions SET is_synced = 1 WHERE id IN (${tPlaceholders})`, pushRes.syncedIds.transactions);
          syncedCount += pushRes.syncedIds.transactions.length;
        }

        if (pushRes.syncedIds.transactionItems?.length) {
          const tiPlaceholders = pushRes.syncedIds.transactionItems.map(() => '?').join(',');
          db.runSync(`UPDATE transaction_items SET is_synced = 1 WHERE id IN (${tiPlaceholders})`, pushRes.syncedIds.transactionItems);
          syncedCount += pushRes.syncedIds.transactionItems.length;
        }
        db.execSync('COMMIT;');
      } catch (err) {
        db.execSync('ROLLBACK;');
        throw err;
      }
    }

    // 3. Pull recent server deltas since last successful sync
    const lastSync = (await storage.getItem(LAST_SYNC_KEY)) || undefined;
    const pullRes = await syncApi.pullChanges(businessId, lastSync);

    if (pullRes.data) {
      db.execSync('BEGIN TRANSACTION;');
      try {
        // Upsert pulled parties
        pullRes.data.parties?.forEach((p) => {
          db.runSync(
            `INSERT OR REPLACE INTO parties 
             (id, business_id, name, phone_number, party_type, gstin, state_code, balance, address, updated_at, is_synced)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
            [p.id, businessId, p.name, p.phoneNumber || null, p.partyType, p.gstin || null, p.stateCode || '24', p.balance, p.address || null, p.updatedAt || new Date().toISOString()]
          );
        });

        // Upsert pulled products
        pullRes.data.products?.forEach((pr) => {
          db.runSync(
            `INSERT OR REPLACE INTO products 
             (id, business_id, name, hsn_sac_code, unit_of_measure, barcode, sale_price, purchase_price, tax_rate, stock_quantity, low_stock_threshold, updated_at, is_synced)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
            [pr.id, businessId, pr.name, pr.hsnSacCode, pr.unitOfMeasure, pr.barcode || null, pr.salePrice, pr.purchasePrice, pr.taxRate, pr.stockQuantity, pr.lowStockThreshold, pr.updatedAt || new Date().toISOString()]
          );
        });

        // Upsert pulled transactions
        pullRes.data.transactions?.forEach((t) => {
          const settlementsJson = Array.isArray((t as any).settlements)
            ? JSON.stringify((t as any).settlements)
            : typeof (t as any).settlements === 'string'
              ? (t as any).settlements
              : '[]';
          db.runSync(
            `INSERT OR REPLACE INTO transactions 
             (id, business_id, transaction_type, invoice_number, reference_transaction_id, party_id, place_of_supply_state_code, date, subtotal, discount_amount, cgst_amount, sgst_amount, igst_amount, round_off_amount, grand_total, paid_amount, payment_mode, status, is_voided, void_reason, settlements, updated_at, is_synced)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
            [t.id, businessId, t.transactionType, t.invoiceNumber || null, t.referenceTransactionId || null, t.partyId || null, t.placeOfSupplyStateCode || null, t.date, t.subtotal, t.discountAmount, t.cgstAmount, t.sgstAmount, t.igstAmount, t.roundOffAmount, t.grandTotal, t.paidAmount, t.paymentMode, t.status, t.isVoided, t.voidReason || null, settlementsJson, t.updatedAt || new Date().toISOString()]
          );
        });

        // Upsert pulled transaction items
        pullRes.data.transactionItems?.forEach((item) => {
          db.runSync(
            `INSERT OR REPLACE INTO transaction_items 
             (id, transaction_id, product_id, serial_number, warranty_period, quantity, unit_price, discount_amount, tax_amount, total, updated_at, is_synced)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
            [item.id, item.transactionId, item.productId || null, item.serialNumber || null, item.warrantyPeriod || null, item.quantity, item.unitPrice, item.discountAmount, item.taxAmount, item.total, item.updatedAt || new Date().toISOString()]
          );
        });

        db.execSync('COMMIT;');
      } catch (err) {
        db.execSync('ROLLBACK;');
        throw err;
      }
    }

    // Save server timestamp for subsequent delta requests
    if (pullRes.serverTimestamp) {
      await storage.setItem(LAST_SYNC_KEY, pullRes.serverTimestamp);
    }

    return { success: true, syncedCount };
  },
};
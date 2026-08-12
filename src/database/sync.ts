import * as Crypto from 'expo-crypto';
import { db } from './db';
import { getAllParties } from './parties';
import { getAllProducts } from './products';
import { getAllTransactions, getAllTransactionItems } from './transactions';

// Bundles everything local into one object shaped exactly like what
// the backend's /api/sync route expects
export function getAllDataForSync() {
  return {
    parties: getAllParties(),
    products: getAllProducts(),
    transactions: getAllTransactions(),
    transactionItems: getAllTransactionItems(),
  };
}

// Takes what /api/restore sends back and writes it into the local database.
// Uses INSERT OR REPLACE so it's safe to run even if some local data already exists.
export function applyRestoredData(data: any) {
  for (const p of data.parties || []) {
    db.runSync(
      `INSERT OR REPLACE INTO parties (id, phone_number, name, balance) VALUES (?, ?, ?, ?)`,
      [p.id, p.phone_number, p.name, p.balance]
    );
  }
  for (const p of data.products || []) {
    db.runSync(
      `INSERT OR REPLACE INTO products (id, name, sale_price, tax_rate, stock_quantity) VALUES (?, ?, ?, ?, ?)`,
      [p.id, p.name, p.sale_price, p.tax_rate, p.stock_quantity]
    );
  }
  for (const t of data.transactions || []) {
    db.runSync(
      `INSERT OR REPLACE INTO transactions (id, transaction_type, party_id, date, subtotal, grand_total, status) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [t.id, t.transaction_type, t.party_id, t.date, t.subtotal, t.grand_total, t.status]
    );
  }
  for (const i of data.transactionItems || []) {
    db.runSync(
      `INSERT OR REPLACE INTO transaction_items (id, transaction_id, product_id, quantity, unit_price, tax_amount, total) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [i.id, i.transaction_id, i.product_id, i.quantity, i.unit_price, i.tax_amount, i.total]
    );
  }
}
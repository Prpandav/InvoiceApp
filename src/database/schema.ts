import { db } from './db';

export function initDatabase() {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS parties (
      id TEXT PRIMARY KEY,
      phone_number TEXT,
      name TEXT NOT NULL,
      party_type TEXT DEFAULT 'UNREGISTERED',
      balance INTEGER DEFAULT 0,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      hsn_sac_code TEXT,
      sale_price INTEGER NOT NULL,
      tax_rate REAL DEFAULT 0,
      stock_quantity REAL DEFAULT 0,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      transaction_type TEXT NOT NULL,
      invoice_number TEXT,
      party_id TEXT REFERENCES parties(id),
      date DATETIME DEFAULT CURRENT_TIMESTAMP,
      subtotal INTEGER,
      grand_total INTEGER,
      status TEXT DEFAULT 'UNPAID',
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS transaction_items (
      id TEXT PRIMARY KEY,
      transaction_id TEXT REFERENCES transactions(id),
      product_id TEXT REFERENCES products(id),
      quantity REAL NOT NULL,
      unit_price INTEGER NOT NULL,
      tax_amount INTEGER NOT NULL,
      total INTEGER NOT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);
}
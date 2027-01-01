import * as SQLite from 'expo-sqlite/next';

// Array of sequential schema migrations
export const migrations: { version: number; up: (db: SQLite.SQLiteDatabase) => void }[] = [
  {
    version: 1,
    up: (db) => {
      // 1. Business Profile table
      db.execSync(`
        CREATE TABLE IF NOT EXISTS business_profile (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          business_name TEXT NOT NULL,
          phone TEXT NOT NULL,
          email TEXT NOT NULL,
          gstin TEXT,
          state_code TEXT NOT NULL DEFAULT '24',
          upi_id TEXT,
          bank_name TEXT,
          bank_account_no TEXT,
          bank_ifsc TEXT,
          address TEXT,
          logo_uri TEXT,
          invoice_footer_note TEXT DEFAULT 'Thank you for your business!',
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          is_synced INTEGER DEFAULT 0
        );
      `);

      // 2. Customers and Suppliers table
      db.execSync(`
        CREATE TABLE IF NOT EXISTS parties (
          id TEXT PRIMARY KEY,
          business_id TEXT,
          name TEXT NOT NULL,
          phone_number TEXT,
          party_type TEXT DEFAULT 'CUSTOMER',
          gstin TEXT DEFAULT NULL,
          state_code TEXT DEFAULT '24',
          balance INTEGER DEFAULT 0,
          address TEXT,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          is_synced INTEGER DEFAULT 0
        );
      `);

      // 3. Products and Inventory table
      db.execSync(`
        CREATE TABLE IF NOT EXISTS products (
          id TEXT PRIMARY KEY,
          business_id TEXT,
          name TEXT NOT NULL,
          hsn_sac_code TEXT NOT NULL,
          unit_of_measure TEXT DEFAULT 'PCS',
          barcode TEXT,
          sale_price INTEGER NOT NULL,
          purchase_price INTEGER DEFAULT 0,
          tax_rate REAL DEFAULT 0.00,
          stock_quantity REAL DEFAULT 0.00,
          low_stock_threshold REAL DEFAULT 5.00,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          is_synced INTEGER DEFAULT 0
        );
      `);

      // 4. Sales, Purchases and Expenses table
      db.execSync(`
        CREATE TABLE IF NOT EXISTS transactions (
          id TEXT PRIMARY KEY,
          business_id TEXT,
          transaction_type TEXT,
          invoice_number TEXT,
          reference_transaction_id TEXT,
          party_id TEXT,
          place_of_supply_state_code TEXT,
          date DATETIME DEFAULT CURRENT_TIMESTAMP,
          subtotal INTEGER NOT NULL,
          discount_amount INTEGER DEFAULT 0,
          cgst_amount INTEGER DEFAULT 0,
          sgst_amount INTEGER DEFAULT 0,
          igst_amount INTEGER DEFAULT 0,
          round_off_amount INTEGER DEFAULT 0,
          grand_total INTEGER NOT NULL,
          paid_amount INTEGER DEFAULT 0,
          payment_mode TEXT,
          status TEXT DEFAULT 'UNPAID',
          is_voided INTEGER DEFAULT 0,
          void_reason TEXT,
          idempotency_key TEXT UNIQUE,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          is_synced INTEGER DEFAULT 0
        );
      `);

      // 5. Line items table with foreign keys
      db.execSync(`
        CREATE TABLE IF NOT EXISTS transaction_items (
          id TEXT PRIMARY KEY,
          transaction_id TEXT REFERENCES transactions(id) ON DELETE CASCADE,
          product_id TEXT REFERENCES products(id),
          serial_number TEXT,
          warranty_period TEXT,
          quantity REAL NOT NULL,
          unit_price INTEGER NOT NULL,
          discount_amount INTEGER DEFAULT 0,
          tax_amount INTEGER NOT NULL,
          total INTEGER NOT NULL,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          is_synced INTEGER DEFAULT 0
        );
      `);
    },
  },
  {
    version: 2,
    up: (db) => {
      // Migration to safely remove the rigid CHECK constraint on transaction_type and support PAYMENT_IN / PAYMENT_OUT
      db.execSync(`
        PRAGMA foreign_keys = OFF;

        CREATE TABLE IF NOT EXISTS transactions_new (
          id TEXT PRIMARY KEY,
          business_id TEXT,
          transaction_type TEXT,
          invoice_number TEXT,
          reference_transaction_id TEXT,
          party_id TEXT,
          place_of_supply_state_code TEXT,
          date DATETIME DEFAULT CURRENT_TIMESTAMP,
          subtotal INTEGER NOT NULL,
          discount_amount INTEGER DEFAULT 0,
          cgst_amount INTEGER DEFAULT 0,
          sgst_amount INTEGER DEFAULT 0,
          igst_amount INTEGER DEFAULT 0,
          round_off_amount INTEGER DEFAULT 0,
          grand_total INTEGER NOT NULL,
          paid_amount INTEGER DEFAULT 0,
          payment_mode TEXT,
          status TEXT DEFAULT 'UNPAID',
          is_voided INTEGER DEFAULT 0,
          void_reason TEXT,
          idempotency_key TEXT UNIQUE,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          is_synced INTEGER DEFAULT 0
        );

        INSERT INTO transactions_new SELECT * FROM transactions;
        DROP TABLE transactions;
        ALTER TABLE transactions_new RENAME TO transactions;

        PRAGMA foreign_keys = ON;
      `);
    },
  },
  {
    version: 3,
    up: (db) => {
      // Persist in-place Udhar installment settlement history across sync cycles
      try {
        db.execSync(`ALTER TABLE transactions ADD COLUMN settlements TEXT DEFAULT '[]';`);
      } catch {
        // Column may already exist on upgraded dev builds
      }
    },
  },
];

// Run pending migrations based on SQLite user_version pragma
export const runMigrations = (db: SQLite.SQLiteDatabase): void => {
  const result = db.getFirstSync<{ user_version: number }>('PRAGMA user_version;');
  const currentVersion = result?.user_version || 0;

  for (const migration of migrations) {
    if (migration.version > currentVersion) {
      db.execSync('BEGIN TRANSACTION;');
      try {
        migration.up(db);
        db.execSync(`PRAGMA user_version = ${migration.version};`);
        db.execSync('COMMIT;');
        console.log(`Executed schema migration to version ${migration.version}`);
      } catch (error) {
        db.execSync('ROLLBACK;');
        console.error(`Migration to version ${migration.version} failed:`, error);
        throw error;
      }
    }
  }
};
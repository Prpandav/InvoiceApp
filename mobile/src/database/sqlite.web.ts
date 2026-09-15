// Web-specific SQLite implementation using sql.js (asm.js) with localStorage persistence
// Metro bundler automatically picks this file when targeting Platform.OS === 'web'.
import { runMigrations } from './migrations';

// Type definition for the synchronous Database interface expected by the app DAOs
export interface SyncDatabase {
  execSync(sql: string): void;
  runSync(sql: string, params?: any[]): { changes: number; lastInsertRowId: number };
  getAllSync<T>(sql: string, params?: any[]): T[];
  getFirstSync<T>(sql: string, params?: any[]): T | null;
}

let sqlInstance: any = null;
let sqlDb: any = null;
let transactionDepth = 0;
let persistTimer: any = null;

const STORAGE_KEY = 'invoiceapp_web_sqlite_data';

// Persist the binary SQLite state into browser localStorage (only when outside transactions)
function persist(): void {
  if (transactionDepth > 0) {
    return; // NEVER call export() while a transaction is active; export() resets active transactions!
  }

  try {
    if (typeof window !== 'undefined' && window.localStorage && sqlDb) {
      const binary: Uint8Array = sqlDb.export();
      if (binary && binary.length > 0) {
        let binaryString = '';
        const chunkSize = 8192;
        for (let i = 0; i < binary.length; i += chunkSize) {
          binaryString += String.fromCharCode.apply(null, binary.subarray(i, i + chunkSize) as any);
        }
        window.localStorage.setItem(STORAGE_KEY, btoa(binaryString));
      }
    }
  } catch (e) {
    console.warn('[Web SQLite] Failed to persist database state:', e);
  }
}

// Debounced persistence to avoid unnecessary writes during rapid operations
function schedulePersist(): void {
  if (transactionDepth > 0) return;
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    persistTimer = null;
    persist();
  }, 250);
}

// Restore persisted SQLite database state from localStorage
function restore(): Uint8Array | undefined {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const data = window.localStorage.getItem(STORAGE_KEY);
      if (data && data.length > 100) {
        const binaryString = atob(data);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes;
      }
    }
  } catch (e) {
    console.warn('[Web SQLite] Failed to restore database state, starting fresh:', e);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {}
  }
  return undefined;
}

function getActiveDb(): any {
  if (!sqlDb) {
    throw new Error('Web SQLite database has not been initialized. Call initDatabase() first.');
  }
  return sqlDb;
}

// Synchronous database facade matching Expo SQLite API
export const db: SyncDatabase = {
  execSync(sql: string): void {
    const active = getActiveDb();

    // Track transaction status
    if (/BEGIN\s+(TRANSACTION)?/i.test(sql)) {
      transactionDepth++;
    }

    try {
      active.exec(sql);
    } finally {
      if (/COMMIT|ROLLBACK/i.test(sql)) {
        transactionDepth = Math.max(0, transactionDepth - 1);
        if (transactionDepth === 0) {
          persist();
        }
      } else if (transactionDepth === 0) {
        schedulePersist();
      }
    }
  },

  runSync(sql: string, params: any[] = []): { changes: number; lastInsertRowId: number } {
    const active = getActiveDb();
    if (params && params.length > 0) {
      active.run(sql, params);
    } else {
      active.run(sql);
    }
    const changes = active.getRowsModified ? active.getRowsModified() : 0;
    let lastInsertRowId = 0;
    try {
      const res = active.exec('SELECT last_insert_rowid() as id;');
      if (res.length > 0 && res[0].values.length > 0) {
        lastInsertRowId = Number(res[0].values[0][0]) || 0;
      }
    } catch {
      // Ignore if last_insert_rowid is not available
    }

    if (transactionDepth === 0) {
      schedulePersist();
    }

    return { changes, lastInsertRowId };
  },

  getAllSync<T>(sql: string, params: any[] = []): T[] {
    const active = getActiveDb();
    const stmt = active.prepare(sql);
    try {
      if (params && params.length > 0) {
        stmt.bind(params);
      }
      const rows: T[] = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject() as T);
      }
      return rows;
    } finally {
      stmt.free();
    }
  },

  getFirstSync<T>(sql: string, params: any[] = []): T | null {
    const active = getActiveDb();
    const stmt = active.prepare(sql);
    try {
      if (params && params.length > 0) {
        stmt.bind(params);
      }
      if (stmt.step()) {
        return stmt.getAsObject() as T;
      }
      return null;
    } finally {
      stmt.free();
    }
  },
};

// Hook beforeunload to flush any pending write
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    if (persistTimer) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }
    persist();
  });
}

// Initialize the in-browser SQLite database and run schema migrations
export const initDatabase = async (): Promise<void> => {
  try {
    if (!sqlInstance) {
      // sql-asm.js is pure JavaScript and requires zero network requests or .wasm binary loading
      const initSqlJs = require('sql.js/dist/sql-asm.js');
      sqlInstance = await initSqlJs();
    }

    const savedData = restore();
    if (savedData) {
      try {
        sqlDb = new sqlInstance.Database(savedData);
      } catch (err) {
        console.warn('[Web SQLite] Corrupted local database, resetting:', err);
        try {
          window.localStorage.removeItem(STORAGE_KEY);
        } catch {}
        sqlDb = new sqlInstance.Database();
      }
    } else {
      sqlDb = new sqlInstance.Database();
    }

    // Enable foreign keys
    sqlDb.exec('PRAGMA foreign_keys = ON;');

    // Reset transaction depth for initialization
    transactionDepth = 0;

    // Execute schema migrations across the database
    runMigrations(db as any);

    // Save initial state once migrations are fully committed
    persist();

    console.log('[Web SQLite] Browser SQLite database initialized successfully.');
  } catch (error) {
    console.error('[Web SQLite] Error initializing browser database:', error);
    throw error;
  }
};

import * as SQLite from 'expo-sqlite/next';
import { runMigrations } from './migrations';

// Open local SQLite database instance with next-gen synchronous API
export const db = SQLite.openDatabaseSync('invoiceapp.db');

// Enable foreign keys, performance WAL mode, and execute schema migrations
export const initDatabase = (): void => {
  try {
    db.execSync('PRAGMA foreign_keys = ON;');
    db.execSync('PRAGMA journal_mode = WAL;');
    runMigrations(db);
    console.log('Local SQLite database initialized and migrations verified.');
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
};
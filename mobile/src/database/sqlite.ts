import * as SQLite from 'expo-sqlite/next';
import { runMigrations } from './migrations';

// Open local SQLite database instance with next-gen synchronous API
export const db = SQLite.openDatabaseSync('invoiceapp.db');

// Enable foreign keys and execute pending schema migrations
export const initDatabase = async (): Promise<void> => {
  try {
    db.execSync('PRAGMA foreign_keys = ON;');
    runMigrations(db);
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
};
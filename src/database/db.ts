import * as SQLite from 'expo-sqlite';

// This opens (or creates, if it doesn't exist yet) a file called invoiceapp.db
// on the phone. Every screen in your app will import this same connection
// so they're all reading/writing the same data.
export const db = SQLite.openDatabaseSync('invoiceapp.db');
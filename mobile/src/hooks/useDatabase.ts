import { useState, useCallback } from 'react';
import { db, initDatabase } from '../database/sqlite';
import { useAuth } from './useAuth';
import { partyDao } from '../database/dao/partyDao';
import { productDao } from '../database/dao/productDao';
import { transactionDao } from '../database/dao/transactionDao';
import { expenseDao } from '../database/dao/expenseDao';

export const useDatabase = () => {
  const { activeBusiness } = useAuth();
  const [loading, setLoading] = useState(false);

  // Verify or re-run database table initialization
  const resetSchema = useCallback(async () => {
    setLoading(true);
    try {
      await initDatabase();
    } finally {
      setLoading(false);
    }
  }, []);

  // Run custom parameterized SELECT query against SQLite
  const executeQuery = useCallback(<T>(sql: string, params: any[] = []): T[] => {
    return db.getAllSync<T>(sql, params);
  }, []);

  // Run custom INSERT/UPDATE/DELETE statement safely
  const executeMutation = useCallback((sql: string, params: any[] = []): void => {
    db.runSync(sql, params);
  }, []);

  return {
    loading,
    businessId: activeBusiness?.id || null,
    resetSchema,
    executeQuery,
    executeMutation,
    parties: partyDao,
    products: productDao,
    transactions: transactionDao,
    expenses: expenseDao,
  };
};
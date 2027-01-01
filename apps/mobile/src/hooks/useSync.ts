import { useState, useEffect, useCallback } from 'react';
import { syncEngine } from '../services/syncEngine';
import { SyncState } from '../components/common/SyncBadge';
import { useAuth } from './useAuth';

export const useSync = () => {
  const { activeBusiness } = useAuth();
  const [syncStatus, setSyncStatus] = useState<SyncState>('synced');
  const [pendingCount, setPendingCount] = useState<number>(0);

  // Refresh pending count from local SQLite
  const refreshPendingCount = useCallback(() => {
    const count = syncEngine.getPendingCount();
    setPendingCount(count);
    if (syncStatus !== 'syncing') {
      setSyncStatus(count > 0 ? 'pending' : 'synced');
    }
  }, [syncStatus]);

  // Trigger manual background sync cycle (returns success boolean for honest UI feedback)
  const triggerSync = useCallback(async (): Promise<boolean> => {
    if (!activeBusiness?.id) return false;
    try {
      setSyncStatus('syncing');
      await syncEngine.performSync(activeBusiness.id);
      const count = syncEngine.getPendingCount();
      setPendingCount(count);
      setSyncStatus(count > 0 ? 'pending' : 'synced');
      return true;
    } catch {
      setSyncStatus('offline');
      return false;
    }
  }, [activeBusiness]);

  useEffect(() => {
    refreshPendingCount();
  }, [refreshPendingCount]);

  return {
    syncStatus,
    pendingCount,
    triggerSync,
    refreshPendingCount,
  };
};
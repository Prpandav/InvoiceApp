import { apiClient } from './client';
import { SyncPushPayload, SyncPushResponse, SyncPullResponse } from '../types/api';

export const syncApi = {
  // Push unsynced local entities to the backend
  pushChanges: async (payload: SyncPushPayload): Promise<SyncPushResponse> => {
    const response = await apiClient.post<SyncPushResponse>('/sync/push', payload);
    return response.data;
  },

  // Pull server changes updated after the provided timestamp
  pullChanges: async (businessId: string, since?: string): Promise<SyncPullResponse> => {
    const response = await apiClient.get<SyncPullResponse>('/sync/pull', {
      params: { businessId, since },
    });
    return response.data;
  },
};
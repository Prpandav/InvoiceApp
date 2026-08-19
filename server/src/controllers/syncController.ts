import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { processBatchSync, pullSyncData } from '../services/syncService';
import { prisma } from '../config/database';

export const pushSyncData = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { businessId, changes } = req.body;

    if (!businessId || !changes) {
      res.status(400).json({ error: 'businessId and changes payload are required' });
      return;
    }

    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    // Security Check: Ensure this business actually belongs to the logged-in user
    const business = await prisma.businessProfile.findFirst({
      where: { id: businessId, userId }
    });

    if (!business) {
      res.status(403).json({ error: 'Forbidden: Business profile not found or unauthorized' });
      return;
    }

    // Process the batch sync
    const syncedIds = await processBatchSync(businessId, changes);

    // CRITICAL FIX: Mobile app expects `success: true` boolean, not a status string
    res.status(200).json({
      success: true,
      syncedIds,
      serverTimestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Batch Sync Error:', error);
    res.status(500).json({ error: 'Internal server error during sync' });
  }
};

export const pullSyncDataHandler = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    
    // CRITICAL FIX: Mobile app sends businessId and since as Query Parameters (GET request)
    const businessId = req.query.businessId as string;
    const since = req.query.since as string | undefined;

    if (!businessId) {
      res.status(400).json({ error: 'Business ID is required as a query parameter' });
      return;
    }

    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    // Security Check: Does this user actually own this business?
    const business = await prisma.businessProfile.findFirst({
      where: { id: businessId, userId }
    });

    if (!business) {
      res.status(403).json({ error: 'Forbidden: Business profile not found or unauthorized' });
      return;
    }

    // CRITICAL FIX: Pass the `since` timestamp so we only pull Delta changes, not the whole DB
    const data = await pullSyncData(businessId, since);

    // CRITICAL FIX: Match the mobile app's SyncPullResponse interface
    res.status(200).json({
      success: true,
      data,
      serverTimestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Pull Sync Error:', error);
    res.status(500).json({ error: 'Internal server error during sync pull' });
  }
};
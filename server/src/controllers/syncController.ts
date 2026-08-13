import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { processBatchSync } from '../services/syncService';
import { PrismaClient } from '@prisma/client';
import { pullSyncData } from '../services/syncService';

const prisma = new PrismaClient();

export const pushSyncData = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { businessId, changes } = req.body;

    if (!businessId || !changes) {
      res.status(400).json({ error: 'businessId and changes payload are required' });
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

    res.status(200).json({
      status: 'SUCCESS',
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
    const { businessId } = req.params;

    if (!businessId) {
      res.status(400).json({ error: 'Business ID is required in the URL' });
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

    // Fetch all data
    const data = await pullSyncData(businessId);

    res.status(200).json({
      status: 'SUCCESS',
      data,
      serverTimestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Pull Sync Error:', error);
    res.status(500).json({ error: 'Internal server error during sync pull' });
  }
};
import { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/authMiddleware';

const prisma = new PrismaClient();

export const createBusinessProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { businessName, phone, email, gstin, stateCode, upiId, address } = req.body;

    if (!businessName || !phone || !email) {
      res.status(400).json({ error: 'Business name, phone, and email are required' });
      return;
    }

    const business = await prisma.businessProfile.create({
      data: {
        userId,
        businessName,
        phone,
        email,
        gstin,
        stateCode: stateCode || '24', // Defaulting to 24 (Gujarat) if not provided
        upiId,
        address,
      },
    });

    res.status(201).json({ message: 'Business profile created successfully', business });
  } catch (error) {
    console.error('Business Profile Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getBusinessProfiles = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const businesses = await prisma.businessProfile.findMany({
      where: { userId },
    });

    res.status(200).json({ businesses });
  } catch (error) {
    console.error('Fetch Business Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
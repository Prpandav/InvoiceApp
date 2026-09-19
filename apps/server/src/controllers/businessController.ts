import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { prisma } from '../config/database';

export const createBusinessProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { businessName, phone, email, gstin, stateCode, upiId, address, logoUri } = req.body;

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
        logoUri: logoUri || null,
      },
    });

    // CRITICAL FIX: Return raw object for mobile app context parity
    res.status(201).json({business});
  } catch (error) {
    console.error('Business Profile Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getMyBusinessProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    // CRITICAL FIX: Mobile app expects a single object, not an array
    const business = await prisma.businessProfile.findFirst({
      where: { userId },
    });

    if (!business) {
      res.status(404).json({ error: 'No business profile found' });
      return;
    }

    res.status(200).json(business);
  } catch (error) {
    console.error('Fetch Business Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// CRITICAL ADDITION: Required by the mobile app's Settings screen to save updates
export const updateBusinessProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { id } = req.params;

    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    // Security Check: Verify that this business exists and belongs to the authenticated user
    const existing = await prisma.businessProfile.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      res.status(404).json({ error: 'Business profile not found or unauthorized' });
      return;
    }

    const data = req.body;

    const updatedBusiness = await prisma.businessProfile.update({
      where: { id: existing.id },
      data: {
        businessName: data.businessName,
        phone: data.phone,
        email: data.email,
        gstin: data.gstin,
        stateCode: data.stateCode,
        upiId: data.upiId,
        bankName: data.bankName,
        bankAccountNo: data.bankAccountNo,
        bankIfsc: data.bankIfsc,
        address: data.address,
        logoUri: data.logoUri !== undefined ? data.logoUri : undefined,
        invoiceFooterNote: data.invoiceFooterNote,
      },
    });

    res.status(200).json(updatedBusiness);
  } catch (error) {
    console.error('Update Business Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Fetch all businesses for the authenticated user
export const getUserBusinesses = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const businesses = await prisma.businessProfile.findMany({
      where: { userId }, // Uses the ID from the JWT token
    });
    
    // Returns exactly what the mobile app expects: { businesses: [...] }
    res.status(200).json({ businesses });
  } catch (error) {
    console.error('Fetch businesses error:', error);
    res.status(500).json({ error: 'Failed to fetch businesses' });
  }
};
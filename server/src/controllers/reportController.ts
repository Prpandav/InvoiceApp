import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { generateGstr1Csv } from '../services/gstrExportService';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const exportGstr1 = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { businessId } = req.params;
    const { month, year } = req.query; // e.g., ?month=08&year=2026

    if (!businessId || !month || !year) {
      res.status(400).json({ error: 'businessId parameter and month/year query strings are required' });
      return;
    }

    // Security Check
    const business = await prisma.businessProfile.findFirst({
      where: { id: businessId, userId }
    });

    if (!business) {
      res.status(403).json({ error: 'Forbidden: Business profile not found' });
      return;
    }

    // Calculate date range for the requested month
    const startDate = new Date(Number(year), Number(month) - 1, 1);
    const endDate = new Date(Number(year), Number(month), 0, 23, 59, 59);

    const csvData = await generateGstr1Csv(businessId, startDate, endDate);

    // Set headers to prompt a file download
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="GSTR1_${month}_${year}.csv"`);
    
    res.status(200).send(csvData);

  } catch (error) {
    console.error('GSTR Export Error:', error);
    res.status(500).json({ error: 'Internal server error during report generation' });
  }
};
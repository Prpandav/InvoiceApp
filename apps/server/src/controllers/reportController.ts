import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { generateGstr1Csv } from '../services/gstrExportService';
import { prisma } from '../config/database';

export const exportGstr1 = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { businessId } = req.params;
    const { month, year } = req.query; // e.g., ?month=08&year=2026

    // 1. Ensure user is authenticated
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    if (!businessId || !month || !year) {
      res.status(400).json({ error: 'businessId parameter and month/year query strings are required' });
      return;
    }

    // 2. Security Check: Ensure the user actually owns this business
    const business = await prisma.businessProfile.findFirst({
      where: { id: businessId, userId }
    });

    if (!business) {
      res.status(403).json({ error: 'Forbidden: Business profile not found or unauthorized' });
      return;
    }

    // 3. Safe Date Calculation
    const startMonth = Number(month) - 1;
    const startYear = Number(year);
    
    if (isNaN(startMonth) || isNaN(startYear)) {
      res.status(400).json({ error: 'Invalid month or year format' });
      return;
    }

    const startDate = new Date(startYear, startMonth, 1);
    // Setting day to 0 gets the last day of the current month. Adding 999ms captures the full day.
    const endDate = new Date(startYear, startMonth + 1, 0, 23, 59, 59, 999);

    const csvData = await generateGstr1Csv(businessId, startDate, endDate);

    // 4. Set headers to prompt a file download
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="GSTR1_${month}_${year}.csv"`);
    
    res.status(200).send(csvData);

  } catch (error) {
    console.error('GSTR Export Error:', error);
    res.status(500).json({ error: 'Internal server error during report generation' });
  }
};
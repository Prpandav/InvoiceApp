import { Router } from 'express';
import { exportGstr1 } from '../controllers/reportController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Reports require authentication
router.use(authMiddleware);

// The controller expects `businessId` as a URL parameter
router.get('/gstr1/:businessId', exportGstr1);

export default router;
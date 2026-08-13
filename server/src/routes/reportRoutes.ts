import { Router } from 'express';
import { exportGstr1 } from '../controllers/reportController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

router.use(authenticateToken);

router.get('/gstr1/:businessId', exportGstr1);

export default router;
import { Router } from 'express';
import { pushSyncData, pullSyncDataHandler } from '../controllers/syncController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

// Protect endpoint with JWT
router.use(authenticateToken);

router.post('/push', pushSyncData);
router.get('/pull/:businessId', pullSyncDataHandler); 

export default router;
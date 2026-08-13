import { Router } from 'express';
import { pushSyncData } from '../controllers/syncController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

// Protect endpoint with JWT
router.use(authenticateToken);

router.post('/push', pushSyncData);

export default router;
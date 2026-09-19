// server/src/routes/syncRoutes.ts
import { Router } from 'express';
import { pushSyncData, pullSyncDataHandler } from '../controllers/syncController';
import { authMiddleware } from '../middleware/authMiddleware'; 

const router = Router();

// Protect all sync endpoints with JWT
router.use(authMiddleware);

// Mobile app posts offline changes here
router.post('/push', pushSyncData);

// CRITICAL FIX: Removed '/:businessId'. The mobile app sends query parameters (?businessId=123&since=abc)
router.get('/pull', pullSyncDataHandler); 

export default router;
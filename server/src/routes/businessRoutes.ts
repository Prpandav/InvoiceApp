import { Router } from 'express';
import { createBusinessProfile, getBusinessProfiles } from '../controllers/businessController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

// This middleware protects ALL routes below it
router.use(authenticateToken);

router.post('/', createBusinessProfile);
router.get('/', getBusinessProfiles);

export default router;
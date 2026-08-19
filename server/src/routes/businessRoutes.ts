import { Router } from 'express';
import { 
  createBusinessProfile, 
  getMyBusinessProfile, 
  updateBusinessProfile 
} from '../controllers/businessController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// All business routes require the user to be logged in
router.use(authMiddleware);

// Mobile app routes for business profile
router.post('/setup', createBusinessProfile);
router.get('/my', getMyBusinessProfile);
router.put('/:id', updateBusinessProfile);

export default router;
import { Router } from 'express';
import { registerUser, loginUser, getMe } from '../controllers/authController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

// Public routes
router.post('/register', registerUser);
router.post('/login', loginUser);

// Protected routes (requires valid JWT token)
router.get('/me', authMiddleware, getMe);

export default router;
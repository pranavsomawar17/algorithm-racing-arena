import express from 'express';
import {
  getMe,
  getPlayerProfile,
  login,
  loginSchema,
  register,
  registerSchema,
  updateProfile,
  updateProfileSchema,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.post('/register', authRateLimiter, validateBody(registerSchema), register);
router.post('/login', authRateLimiter, validateBody(loginSchema), login);
router.get('/me', protect, getMe);
router.put('/profile', protect, validateBody(updateProfileSchema), updateProfile);
router.get('/profile/:username', protect, getPlayerProfile);

export default router;

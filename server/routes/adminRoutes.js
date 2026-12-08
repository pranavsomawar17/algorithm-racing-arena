import express from 'express';
import {
  cancelRoomAdmin,
  challengeUpsertSchema,
  createChallengeAdmin,
  getAdminOverview,
  listAdminChallenges,
  listAllUsers,
  updateChallengeAdmin,
  updateUserAdmin,
} from '../controllers/adminController.js';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.use(protect, requireAdmin);

router.get('/overview', getAdminOverview);
router.get('/users', listAllUsers);
router.patch('/users/:id', updateUserAdmin);
router.get('/challenges', listAdminChallenges);
router.post('/challenges', validateBody(challengeUpsertSchema), createChallengeAdmin);
router.put('/challenges/:id', validateBody(challengeUpsertSchema), updateChallengeAdmin);
router.post('/rooms/:code/cancel', cancelRoomAdmin);

export default router;

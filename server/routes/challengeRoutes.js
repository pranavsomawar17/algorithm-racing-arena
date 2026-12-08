import express from 'express';
import { getChallengeById, listChallenges } from '../controllers/challengeController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, listChallenges);
router.get('/:id', protect, getChallengeById);

export default router;

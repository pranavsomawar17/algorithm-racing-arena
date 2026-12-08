import { Challenge, CHALLENGE_CATEGORIES } from '../models/Challenge.js';
import { AppError } from '../middleware/errorMiddleware.js';

export async function listChallenges(req, res, next) {
  try {
    const { difficulty, category, search } = req.query;
    const filter = { isActive: true };
    if (difficulty && difficulty !== 'all') filter.difficulty = difficulty;
    if (category && category !== 'all') filter.category = category;
    if (search && String(search).trim()) {
      filter.title = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    }

    const challenges = await Challenge.find(filter).sort({ difficulty: 1, title: 1 });
    return res.json({
      success: true,
      categories: CHALLENGE_CATEGORIES,
      challenges: challenges.map((c) => c.toPublicDTO()),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getChallengeById(req, res, next) {
  try {
    const challenge = await Challenge.findById(req.params.id);
    if (!challenge || !challenge.isActive) {
      throw new AppError('Algorithm challenge not found', 404);
    }
    return res.json({
      success: true,
      challenge: challenge.toPublicDTO(),
    });
  } catch (err) {
    return next(err);
  }
}

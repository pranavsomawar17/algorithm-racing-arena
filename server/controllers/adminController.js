import { z } from 'zod';
import { AuditLog } from '../models/AuditLog.js';
import { Challenge, CHALLENGE_CATEGORIES } from '../models/Challenge.js';
import { Room } from '../models/Room.js';
import { Submission } from '../models/Submission.js';
import { User } from '../models/User.js';
import { AppError } from '../middleware/errorMiddleware.js';
import { logAuditEvent } from '../services/auditService.js';
import { cancelCompetition } from '../services/competitionEngine.js';

export const challengeUpsertSchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(3).max(100),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  category: z.enum(CHALLENGE_CATEGORIES),
  description: z.string().min(10),
  inputFormat: z.string().min(2),
  outputFormat: z.string().min(2),
  constraints: z.array(z.string()).default([]),
  examples: z
    .array(
      z.object({
        input: z.string(),
        output: z.string(),
        explanation: z.string().optional().default(''),
      })
    )
    .default([]),
  functionName: z.object({
    javascript: z.string().trim().min(1),
    python: z.string().trim().min(1),
  }),
  starterCode: z.object({
    javascript: z.string().min(1),
    python: z.string().min(1),
  }),
  testCases: z
    .array(
      z.object({
        inputDisplay: z.string(),
        argsJson: z.string(),
        expectedJson: z.string(),
        expectedDisplay: z.string(),
        isHidden: z.boolean().default(false),
        explanation: z.string().optional().default(''),
        orderIndependent: z.boolean().optional().default(false),
      })
    )
    .min(1),
  timeLimitMs: z.coerce.number().int().min(500).max(10000).default(2000),
  memoryLimitMb: z.coerce.number().int().min(32).max(512).default(128),
  isActive: z.boolean().default(true),
});

export async function getAdminOverview(req, res, next) {
  try {
    const [
      totalUsers,
      totalChallenges,
      activeRoomsCount,
      totalSubmissions,
      activeRooms,
      recentSubmissions,
      auditLogs,
    ] = await Promise.all([
      User.countDocuments(),
      Challenge.countDocuments(),
      Room.countDocuments({ status: { $in: ['waiting', 'ready', 'starting', 'running'] } }),
      Submission.countDocuments({ isRunOnly: false }),
      Room.find({ status: { $in: ['waiting', 'ready', 'starting', 'running'] } })
        .sort({ createdAt: -1 })
        .limit(25),
      Submission.find({ isRunOnly: false }).sort({ submittedAt: -1 }).limit(30),
      AuditLog.find().sort({ createdAt: -1 }).limit(50),
    ]);

    return res.json({
      success: true,
      overview: {
        counts: {
          totalUsers,
          totalChallenges,
          activeRooms: activeRoomsCount,
          totalSubmissions,
        },
        activeRooms: activeRooms.map((r) => ({
          code: r.code,
          name: r.name,
          hostUsername: r.hostUsername,
          status: r.status,
          visibility: r.visibility,
          playerCount: r.participants.length,
          maxPlayers: r.maxPlayers,
          createdAt: r.createdAt,
        })),
        recentSubmissions: recentSubmissions.map((s) => ({
          id: s._id.toString(),
          roomCode: s.roomCode,
          username: s.username,
          language: s.language,
          verdict: s.verdict,
          passedTests: s.passedTests,
          totalTests: s.totalTests,
          score: s.score,
          executionTimeMs: s.executionTimeMs,
          submittedAt: s.submittedAt,
        })),
        auditLogs,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listAllUsers(req, res, next) {
  try {
    const users = await User.find().sort({ createdAt: -1 }).limit(100);
    return res.json({
      success: true,
      users: users.map((u) => u.toPublicProfile()),
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateUserAdmin(req, res, next) {
  try {
    const target = await User.findById(req.params.id);
    if (!target) throw new AppError('User not found', 404);
    if (target._id.toString() === req.user._id.toString() && req.body.isSuspended) {
      throw new AppError('You cannot suspend your own admin account', 400);
    }

    if (typeof req.body.isSuspended === 'boolean') {
      target.isSuspended = req.body.isSuspended;
    }
    if (req.body.role && ['player', 'admin'].includes(req.body.role)) {
      target.role = req.body.role;
    }
    await target.save();

    await logAuditEvent({
      userId: req.user._id,
      username: req.user.username,
      eventType: 'admin_action',
      severity: 'medium',
      details: `Updated user ${target.username}: role=${target.role}, suspended=${target.isSuspended}`,
    });

    return res.json({ success: true, user: target.toPublicProfile() });
  } catch (err) {
    return next(err);
  }
}

export async function listAdminChallenges(req, res, next) {
  try {
    const challenges = await Challenge.find().sort({ createdAt: -1 });
    return res.json({ success: true, challenges, categories: CHALLENGE_CATEGORIES });
  } catch (err) {
    return next(err);
  }
}

export async function createChallengeAdmin(req, res, next) {
  try {
    const challenge = await Challenge.create(req.validatedBody);
    await logAuditEvent({
      userId: req.user._id,
      username: req.user.username,
      eventType: 'admin_action',
      severity: 'low',
      details: `Created challenge "${challenge.title}"`,
    });
    return res.status(201).json({ success: true, challenge });
  } catch (err) {
    return next(err);
  }
}

export async function updateChallengeAdmin(req, res, next) {
  try {
    const challenge = await Challenge.findByIdAndUpdate(
      req.params.id,
      req.validatedBody,
      { new: true, runValidators: true }
    );
    if (!challenge) throw new AppError('Challenge not found', 404);
    await logAuditEvent({
      userId: req.user._id,
      username: req.user.username,
      eventType: 'admin_action',
      severity: 'low',
      details: `Updated challenge "${challenge.title}"`,
    });
    return res.json({ success: true, challenge });
  } catch (err) {
    return next(err);
  }
}

export async function cancelRoomAdmin(req, res, next) {
  try {
    const room = await cancelCompetition({ roomCode: req.params.code, user: req.user });
    return res.json({ success: true, room });
  } catch (err) {
    return next(err);
  }
}

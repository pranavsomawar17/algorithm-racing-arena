import { z } from 'zod';
import {
  cancelCompetition,
  createRoom,
  getRoomStateForUser,
  getUserRoomSubmissions,
  handleSubmission,
  joinRoom,
  leaveRoom,
  listPublicRooms,
  setPlayerReady,
  startCompetition,
} from '../services/competitionEngine.js';

export const createRoomSchema = z.object({
  name: z.string().trim().min(3, 'Room name must be 3-60 characters').max(60),
  visibility: z.enum(['public', 'private']).default('public'),
  difficulty: z.enum(['any', 'easy', 'medium', 'hard']).default('any'),
  category: z.string().trim().default('any'),
  durationSeconds: z.coerce.number().int().min(60).max(3600).default(600),
  maxPlayers: z.coerce.number().int().min(2).max(20).default(8),
  allowLateJoin: z.boolean().default(true),
});

export const readySchema = z.object({
  isReady: z.boolean(),
});

export const submitCodeSchema = z.object({
  language: z.enum(['javascript', 'python']),
  code: z.string().min(1, 'Source code cannot be empty').max(50000),
});

export async function getPublicRooms(req, res, next) {
  try {
    const rooms = await listPublicRooms();
    return res.json({ success: true, rooms });
  } catch (err) {
    return next(err);
  }
}

export async function createRoomHandler(req, res, next) {
  try {
    const room = await createRoom({ user: req.user, ...req.validatedBody });
    return res.status(201).json({ success: true, room });
  } catch (err) {
    return next(err);
  }
}

export async function getRoomHandler(req, res, next) {
  try {
    const room = await getRoomStateForUser({ roomCode: req.params.code, user: req.user });
    return res.json({ success: true, room });
  } catch (err) {
    return next(err);
  }
}

export async function joinRoomHandler(req, res, next) {
  try {
    const room = await joinRoom({ roomCode: req.params.code, user: req.user });
    return res.json({ success: true, room });
  } catch (err) {
    return next(err);
  }
}

export async function leaveRoomHandler(req, res, next) {
  try {
    const room = await leaveRoom({ roomCode: req.params.code, user: req.user });
    return res.json({ success: true, room });
  } catch (err) {
    return next(err);
  }
}

export async function setReadyHandler(req, res, next) {
  try {
    const room = await setPlayerReady({
      roomCode: req.params.code,
      user: req.user,
      isReady: req.validatedBody.isReady,
    });
    return res.json({ success: true, room });
  } catch (err) {
    return next(err);
  }
}

export async function startRoomHandler(req, res, next) {
  try {
    const room = await startCompetition({
      roomCode: req.params.code,
      user: req.user,
      skipCountdown: Boolean(req.body?.skipCountdown),
    });
    return res.json({ success: true, room });
  } catch (err) {
    return next(err);
  }
}

export async function cancelRoomHandler(req, res, next) {
  try {
    const room = await cancelCompetition({ roomCode: req.params.code, user: req.user });
    return res.json({ success: true, room });
  } catch (err) {
    return next(err);
  }
}

export async function runVisibleTestsHandler(req, res, next) {
  try {
    const result = await handleSubmission({
      roomCode: req.params.code,
      user: req.user,
      language: req.validatedBody.language,
      code: req.validatedBody.code,
      isRunOnly: true,
      ip: req.ip,
    });
    return res.json({ success: true, result });
  } catch (err) {
    return next(err);
  }
}

export async function submitSolutionHandler(req, res, next) {
  try {
    const submission = await handleSubmission({
      roomCode: req.params.code,
      user: req.user,
      language: req.validatedBody.language,
      code: req.validatedBody.code,
      isRunOnly: false,
      ip: req.ip,
    });
    return res.status(201).json({ success: true, submission });
  } catch (err) {
    return next(err);
  }
}

export async function getSubmissionsHandler(req, res, next) {
  try {
    const submissions = await getUserRoomSubmissions({
      roomCode: req.params.code,
      user: req.user,
    });
    return res.json({ success: true, submissions });
  } catch (err) {
    return next(err);
  }
}

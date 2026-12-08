import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { Challenge } from '../models/Challenge.js';
import { Room } from '../models/Room.js';
import { Submission } from '../models/Submission.js';
import { User } from '../models/User.js';
import { AppError } from '../middleware/errorMiddleware.js';
import { generateUniqueRoomCode } from '../utils/roomCode.js';
import { evaluateSolution } from '../execution/executor.js';
import { logAuditEvent } from './auditService.js';
import { computeSubmissionScore, sortLeaderboard } from './rankingService.js';

let ioRef = null;
const roomTimers = new Map(); // roomCode -> { countdownTimer, tickInterval, expiryTimer }
const roomLocks = new Map(); // roomCode -> Promise chain
const userSubmissionRateMap = new Map(); // `${roomCode}:${userId}` -> { lastSubmitAt, timestamps, lastHash, sameHashStreak }
const roomSocketPresence = new Map(); // `${roomCode}:${userId}` -> Set<socketId>

export function setSocketIO(io) {
  ioRef = io;
}

export function getSocketIO() {
  return ioRef;
}

async function withRoomLock(roomCode, task) {
  const key = roomCode.toUpperCase();
  const prev = roomLocks.get(key) || Promise.resolve();
  let release;
  const current = new Promise((resolve) => {
    release = resolve;
  });
  const chained = prev.then(() => current);
  roomLocks.set(key, chained);

  await prev;
  try {
    return await task();
  } finally {
    release();
    if (roomLocks.get(key) === chained) {
      roomLocks.delete(key);
    }
  }
}

function clearRoomTimers(roomCode) {
  const entry = roomTimers.get(roomCode);
  if (!entry) return;
  if (entry.countdownTimer) clearTimeout(entry.countdownTimer);
  if (entry.tickInterval) clearInterval(entry.tickInterval);
  if (entry.expiryTimer) clearTimeout(entry.expiryTimer);
  roomTimers.delete(roomCode);
}

export function clearAllEngineTimers() {
  for (const code of [...roomTimers.keys()]) {
    clearRoomTimers(code);
  }
  userSubmissionRateMap.clear();
  roomSocketPresence.clear();
}

function appendRoomEvent(room, type, message, username = null) {
  room.events.push({ type, message, username, timestamp: new Date() });
  if (room.events.length > 50) {
    room.events = room.events.slice(-50);
  }
}

export function computeRemainingMs(room) {
  const now = Date.now();
  if (room.status === 'starting' && room.countdownEndsAt) {
    return Math.max(0, new Date(room.countdownEndsAt).getTime() - now);
  }
  if (room.status === 'running' && room.endsAt) {
    return Math.max(0, new Date(room.endsAt).getTime() - now);
  }
  if (room.status === 'waiting' || room.status === 'ready') {
    return room.durationSeconds * 1000;
  }
  return 0;
}

export function buildRoomPayload(room, challengeDoc) {
  const showChallenge = ['running', 'completed', 'cancelled'].includes(room.status);
  const leaderboard = sortLeaderboard(room.participants);
  const challengePublic = challengeDoc ? challengeDoc.toPublicDTO() : null;

  return {
    id: room._id.toString(),
    code: room.code,
    name: room.name,
    hostId: room.hostId.toString(),
    hostUsername: room.hostUsername,
    visibility: room.visibility,
    difficulty: room.difficulty,
    category: room.category,
    durationSeconds: room.durationSeconds,
    maxPlayers: room.maxPlayers,
    allowLateJoin: room.allowLateJoin,
    status: room.status,
    countdownEndsAt: room.countdownEndsAt,
    startedAt: room.startedAt,
    endsAt: room.endsAt,
    endedAt: room.endedAt,
    remainingMs: computeRemainingMs(room),
    serverTime: Date.now(),
    winnerId: room.winnerId ? room.winnerId.toString() : null,
    winnerUsername: room.winnerUsername || null,
    participants: leaderboard,
    leaderboard,
    challengePreview: challengePublic
      ? {
          difficulty: challengePublic.difficulty,
          category: challengePublic.category,
          totalTestCases: challengePublic.totalTestCases,
          timeLimitMs: challengePublic.timeLimitMs,
          memoryLimitMb: challengePublic.memoryLimitMb,
        }
      : null,
    challenge: showChallenge ? challengePublic : null,
    events: (room.events || []).slice(-25),
    createdAt: room.createdAt,
  };
}

function broadcastRoomEvent(roomCode, event, payload) {
  if (!ioRef) return;
  ioRef.to(`room:${roomCode}`).emit(event, payload);
}

async function pickChallenge({ difficulty = 'any', category = 'any' }) {
  const filter = { isActive: true };
  if (difficulty && difficulty !== 'any') filter.difficulty = difficulty;
  if (category && category !== 'any') filter.category = category;

  let matches = await Challenge.find(filter);
  if (matches.length === 0 && difficulty !== 'any') {
    matches = await Challenge.find({ isActive: true, difficulty });
  }
  if (matches.length === 0) {
    matches = await Challenge.find({ isActive: true });
  }
  if (matches.length === 0) {
    throw new AppError('No active algorithm challenges available in database', 500);
  }
  return matches[crypto.randomInt(0, matches.length)];
}

function syncLobbyReadiness(room) {
  if (!['waiting', 'ready'].includes(room.status)) return;
  const connected = room.participants.filter((p) => p.connectionStatus === 'connected');
  if (connected.length >= 2 && connected.every((p) => p.isReady)) {
    room.status = 'ready';
  } else {
    room.status = 'waiting';
  }
}

export async function listPublicRooms() {
  const rooms = await Room.find({
    visibility: 'public',
    status: { $in: ['waiting', 'ready', 'starting', 'running'] },
  })
    .sort({ createdAt: -1 })
    .limit(30)
    .populate('challengeId', 'difficulty category title');

  return rooms.map((r) => ({
    code: r.code,
    name: r.name,
    hostUsername: r.hostUsername,
    difficulty: r.difficulty,
    category: r.category,
    challengeCategory: r.challengeId?.category || r.category,
    challengeDifficulty: r.challengeId?.difficulty || r.difficulty,
    durationSeconds: r.durationSeconds,
    maxPlayers: r.maxPlayers,
    allowLateJoin: r.allowLateJoin,
    status: r.status,
    playerCount: r.participants.length,
    connectedCount: r.participants.filter((p) => p.connectionStatus === 'connected').length,
    remainingMs: computeRemainingMs(r),
    createdAt: r.createdAt,
  }));
}

export async function createRoom({
  user,
  name,
  visibility = 'public',
  difficulty = 'any',
  category = 'any',
  durationSeconds = 600,
  maxPlayers = 8,
  allowLateJoin = true,
}) {
  const challenge = await pickChallenge({ difficulty, category });
  const code = await generateUniqueRoomCode();

  const room = await Room.create({
    code,
    name: name.trim(),
    hostId: user._id,
    hostUsername: user.username,
    visibility,
    difficulty,
    category,
    durationSeconds,
    maxPlayers,
    allowLateJoin,
    status: 'waiting',
    challengeId: challenge._id,
    participants: [
      {
        userId: user._id,
        username: user.username,
        avatarColor: user.avatarColor || '#06b6d4',
        isReady: false,
        connectionStatus: 'connected',
        lastSeenAt: new Date(),
        joinedAt: new Date(),
        totalTests: challenge.testCases.length,
        rank: 1,
      },
    ],
    events: [
      {
        type: 'room_created',
        message: `${user.username} created room ${code}`,
        username: user.username,
        timestamp: new Date(),
      },
    ],
  });

  return buildRoomPayload(room, challenge);
}

export async function getRoomStateForUser({ roomCode, user }) {
  const code = roomCode.toUpperCase();
  const room = await Room.findOne({ code });
  if (!room) {
    throw new AppError('Competition room not found', 404);
  }
  const challenge = await Challenge.findById(room.challengeId);
  const isMember = room.participants.some((p) => p.userId.toString() === user._id.toString());

  if (room.visibility === 'private' && !isMember && user.role !== 'admin') {
    // Allow querying minimal metadata? Better: joining uses join endpoint with room code, GET requires membership or join
    if (!['waiting', 'ready', 'running'].includes(room.status)) {
      throw new AppError('You do not have access to this private room', 403);
    }
  }

  return buildRoomPayload(room, challenge);
}

export async function joinRoom({ roomCode, user }) {
  const code = roomCode.toUpperCase();
  return withRoomLock(code, async () => {
    const room = await Room.findOne({ code });
    if (!room) {
      throw new AppError('Room not found. Check the room code and try again.', 404);
    }
    const challenge = await Challenge.findById(room.challengeId);
    if (!challenge) {
      throw new AppError('Room challenge data is missing', 500);
    }

    const existing = room.participants.find(
      (p) => p.userId.toString() === user._id.toString()
    );

    if (existing) {
      const wasDisconnected = existing.connectionStatus === 'disconnected';
      existing.connectionStatus = 'connected';
      existing.lastSeenAt = new Date();
      existing.avatarColor = user.avatarColor || existing.avatarColor;
      if (wasDisconnected) {
        appendRoomEvent(room, 'player_reconnected', `${user.username} reconnected`, user.username);
      }
      syncLobbyReadiness(room);
      await room.save();

      const payload = buildRoomPayload(room, challenge);
      if (wasDisconnected) {
        broadcastRoomEvent(code, 'player:reconnect', {
          roomCode: code,
          userId: user._id.toString(),
          username: user.username,
          room: payload,
        });
      }
      broadcastRoomEvent(code, 'room:update', payload);
      return payload;
    }

    if (room.status === 'completed' || room.status === 'cancelled') {
      throw new AppError(`Cannot join room because the competition is already ${room.status}`, 400);
    }

    if (['starting', 'running'].includes(room.status) && !room.allowLateJoin) {
      await logAuditEvent({
        userId: user._id,
        username: user.username,
        roomCode: code,
        eventType: 'unauthorized_room_access',
        severity: 'low',
        details: 'Attempted late join when room disabled late joins',
      });
      throw new AppError('Competition has already started and late joining is disabled', 403);
    }

    if (room.participants.length >= room.maxPlayers) {
      throw new AppError('Room has reached maximum player capacity', 400);
    }

    room.participants.push({
      userId: user._id,
      username: user.username,
      avatarColor: user.avatarColor || '#06b6d4',
      isReady: false,
      connectionStatus: 'connected',
      lastSeenAt: new Date(),
      joinedAt: new Date(),
      totalTests: challenge.testCases.length,
      rank: room.participants.length + 1,
    });

    appendRoomEvent(room, 'player_joined', `${user.username} joined the room`, user.username);
    syncLobbyReadiness(room);
    await room.save();

    const payload = buildRoomPayload(room, challenge);
    broadcastRoomEvent(code, 'room:update', payload);
    return payload;
  });
}

export async function leaveRoom({ roomCode, user }) {
  const code = roomCode.toUpperCase();
  return withRoomLock(code, async () => {
    const room = await Room.findOne({ code });
    if (!room) throw new AppError('Room not found', 404);
    const challenge = await Challenge.findById(room.challengeId);

    const idx = room.participants.findIndex(
      (p) => p.userId.toString() === user._id.toString()
    );
    if (idx === -1) {
      return buildRoomPayload(room, challenge);
    }

    if (['waiting', 'ready'].includes(room.status)) {
      room.participants.splice(idx, 1);
      appendRoomEvent(room, 'player_left', `${user.username} left the lobby`, user.username);

      if (room.participants.length === 0) {
        room.status = 'cancelled';
        room.endedAt = new Date();
        appendRoomEvent(room, 'room_cancelled', 'Room closed because all players left');
        clearRoomTimers(code);
      } else if (room.hostId.toString() === user._id.toString()) {
        const nextHost =
          room.participants.find((p) => p.connectionStatus === 'connected') || room.participants[0];
        room.hostId = nextHost.userId;
        room.hostUsername = nextHost.username;
        appendRoomEvent(
          room,
          'host_transferred',
          `Host controls transferred to ${nextHost.username}`,
          nextHost.username
        );
      }
      syncLobbyReadiness(room);
    } else {
      room.participants[idx].connectionStatus = 'disconnected';
      room.participants[idx].lastSeenAt = new Date();
      appendRoomEvent(room, 'player_left', `${user.username} disconnected from race`, user.username);
      if (room.hostId.toString() === user._id.toString()) {
        const nextHost = room.participants.find(
          (p) => p.userId.toString() !== user._id.toString() && p.connectionStatus === 'connected'
        );
        if (nextHost) {
          room.hostId = nextHost.userId;
          room.hostUsername = nextHost.username;
          appendRoomEvent(
            room,
            'host_transferred',
            `Host controls transferred to ${nextHost.username}`,
            nextHost.username
          );
        }
      }
    }

    await room.save();
    const payload = buildRoomPayload(room, challenge);
    broadcastRoomEvent(code, 'room:update', payload);
    return payload;
  });
}

export async function setPlayerReady({ roomCode, user, isReady }) {
  const code = roomCode.toUpperCase();
  return withRoomLock(code, async () => {
    const room = await Room.findOne({ code });
    if (!room) throw new AppError('Room not found', 404);
    if (!['waiting', 'ready'].includes(room.status)) {
      throw new AppError('Ready status can only be changed in the lobby', 400);
    }

    const participant = room.participants.find(
      (p) => p.userId.toString() === user._id.toString()
    );
    if (!participant) {
      throw new AppError('You are not a participant in this room', 403);
    }

    participant.isReady = Boolean(isReady);
    participant.connectionStatus = 'connected';
    participant.lastSeenAt = new Date();
    appendRoomEvent(
      room,
      'player_ready',
      `${user.username} is ${participant.isReady ? 'ready' : 'not ready'}`,
      user.username
    );
    syncLobbyReadiness(room);
    await room.save();

    const challenge = await Challenge.findById(room.challengeId);
    const payload = buildRoomPayload(room, challenge);
    broadcastRoomEvent(code, 'room:update', payload);
    return payload;
  });
}

function scheduleActiveTimers(roomCode, durationSeconds, endsAtMs) {
  clearRoomTimers(roomCode);

  const tickInterval = setInterval(() => {
    const remainingMs = Math.max(0, endsAtMs - Date.now());
    broadcastRoomEvent(roomCode, 'competition:timer', {
      roomCode,
      status: 'running',
      remainingMs,
      endsAt: new Date(endsAtMs).toISOString(),
      serverTime: Date.now(),
    });
    if (remainingMs <= 0) {
      clearInterval(tickInterval);
    }
  }, 1000);

  const delay = Math.max(50, endsAtMs - Date.now());
  const expiryTimer = setTimeout(() => {
    finishCompetition(roomCode, 'time_expired').catch((err) => {
      console.error(`[Engine] Failed finishing room ${roomCode}:`, err);
    });
  }, delay);

  roomTimers.set(roomCode, { countdownTimer: null, tickInterval, expiryTimer });
}

export async function startCompetition({ roomCode, user, skipCountdown = false }) {
  const code = roomCode.toUpperCase();
  const payload = await withRoomLock(code, async () => {
    const room = await Room.findOne({ code });
    if (!room) throw new AppError('Room not found', 404);
    if (room.hostId.toString() !== user._id.toString()) {
      await logAuditEvent({
        userId: user._id,
        username: user.username,
        roomCode: code,
        eventType: 'unauthorized_room_access',
        severity: 'medium',
        details: 'Non-host user attempted to start competition',
      });
      throw new AppError('Only the room host can start the competition', 403);
    }
    if (!['waiting', 'ready'].includes(room.status)) {
      throw new AppError(`Competition cannot be started when status is "${room.status}"`, 400);
    }

    const connected = room.participants.filter((p) => p.connectionStatus === 'connected');
    if (connected.length === 0) {
      throw new AppError('At least one connected player is required to start', 400);
    }

    const otherConnected = connected.filter(
      (p) => p.userId.toString() !== user._id.toString()
    );
    if (otherConnected.some((p) => !p.isReady)) {
      throw new AppError('All connected participants must be marked Ready before starting', 400);
    }

    // Auto-ready the host upon clicking Start
    const hostParticipant = room.participants.find(
      (p) => p.userId.toString() === user._id.toString()
    );
    if (hostParticipant) hostParticipant.isReady = true;

    const challenge = await Challenge.findById(room.challengeId);
    if (!challenge) throw new AppError('Challenge not found', 500);

    if (skipCountdown) {
      const startedAt = new Date();
      const endsAt = new Date(startedAt.getTime() + room.durationSeconds * 1000);
      room.status = 'running';
      room.startedAt = startedAt;
      room.endsAt = endsAt;
      room.countdownEndsAt = null;
      appendRoomEvent(room, 'competition_started', 'Competition started!', user.username);
      await room.save();

      scheduleActiveTimers(code, room.durationSeconds, endsAt.getTime());
      const state = buildRoomPayload(room, challenge);
      broadcastRoomEvent(code, 'competition:start', state);
      broadcastRoomEvent(code, 'room:update', state);
      return state;
    }

    const countdownMs = 3000;
    const countdownEndsAt = new Date(Date.now() + countdownMs);
    room.status = 'starting';
    room.countdownEndsAt = countdownEndsAt;
    appendRoomEvent(room, 'competition_starting', 'Countdown initiated (3s)...', user.username);
    await room.save();

    const state = buildRoomPayload(room, challenge);
    broadcastRoomEvent(code, 'room:update', state);

    clearRoomTimers(code);
    const tickInterval = setInterval(() => {
      const remainingMs = Math.max(0, countdownEndsAt.getTime() - Date.now());
      broadcastRoomEvent(code, 'competition:timer', {
        roomCode: code,
        status: 'starting',
        remainingMs,
        countdownEndsAt: countdownEndsAt.toISOString(),
        serverTime: Date.now(),
      });
    }, 500);

    const countdownTimer = setTimeout(() => {
      activateRunningState(code).catch((err) => {
        console.error(`[Engine] Failed activating running state for ${code}:`, err);
      });
    }, countdownMs);

    roomTimers.set(code, { countdownTimer, tickInterval, expiryTimer: null });
    return state;
  });

  return payload;
}

async function activateRunningState(roomCode) {
  const code = roomCode.toUpperCase();
  await withRoomLock(code, async () => {
    const room = await Room.findOne({ code });
    if (!room || room.status !== 'starting') return;

    const challenge = await Challenge.findById(room.challengeId);
    const startedAt = new Date();
    const endsAt = new Date(startedAt.getTime() + room.durationSeconds * 1000);

    room.status = 'running';
    room.startedAt = startedAt;
    room.endsAt = endsAt;
    room.countdownEndsAt = null;
    appendRoomEvent(room, 'competition_started', 'Race is LIVE! Good luck!', room.hostUsername);
    await room.save();

    scheduleActiveTimers(code, room.durationSeconds, endsAt.getTime());
    const state = buildRoomPayload(room, challenge);
    broadcastRoomEvent(code, 'competition:start', state);
    broadcastRoomEvent(code, 'room:update', state);
  });
}

export async function finishCompetition(roomCode, reason = 'time_expired', actorUser = null) {
  const code = roomCode.toUpperCase();
  return withRoomLock(code, async () => {
    const room = await Room.findOne({ code });
    if (!room) throw new AppError('Room not found', 404);

    if (['completed', 'cancelled'].includes(room.status)) {
      const challenge = await Challenge.findById(room.challengeId);
      return buildRoomPayload(room, challenge);
    }

    clearRoomTimers(code);
    const challenge = await Challenge.findById(room.challengeId);
    const isCancelled = reason === 'cancelled';

    room.status = isCancelled ? 'cancelled' : 'completed';
    room.endedAt = new Date();
    room.countdownEndsAt = null;

    const sorted = sortLeaderboard(room.participants);
    sorted.forEach((entry) => {
      const p = room.participants.find((part) => part.userId.toString() === entry.userId);
      if (p) p.rank = entry.rank;
    });

    if (!isCancelled && sorted.length > 0 && (sorted[0].score > 0 || sorted[0].accepted)) {
      room.winnerId = sorted[0].userId;
      room.winnerUsername = sorted[0].username;
      appendRoomEvent(
        room,
        'competition_ended',
        `Race finished! Winner: ${sorted[0].username} (${sorted[0].score} pts)`,
        sorted[0].username
      );
    } else if (isCancelled) {
      appendRoomEvent(
        room,
        'competition_cancelled',
        `Competition cancelled${actorUser ? ` by ${actorUser.username}` : ''}`,
        actorUser?.username || null
      );
      if (actorUser) {
        await logAuditEvent({
          userId: actorUser._id,
          username: actorUser.username,
          roomCode: code,
          eventType: 'competition_cancelled',
          severity: 'medium',
          details: `Competition cancelled in room ${code}`,
        });
      }
    } else {
      appendRoomEvent(room, 'competition_ended', 'Time expired! Race finished with no passing score.');
    }

    await room.save();

    if (!isCancelled && sorted.length > 0) {
      const totalPlayers = sorted.length;
      for (const entry of sorted) {
        const isWinner =
          room.winnerId && entry.userId === room.winnerId.toString();
        const userDoc = await User.findById(entry.userId);
        if (!userDoc) continue;

        userDoc.stats.competitionsPlayed += 1;
        if (isWinner) {
          userDoc.stats.wins += 1;
          userDoc.stats.rating += 25;
        } else if (totalPlayers > 1) {
          userDoc.stats.losses += 1;
          userDoc.stats.rating = Math.max(100, userDoc.stats.rating - (entry.accepted ? 0 : 10));
        }
        if (entry.accepted) {
          userDoc.stats.totalSolved += 1;
        }
        if (userDoc.stats.bestRank === null || entry.rank < userDoc.stats.bestRank) {
          userDoc.stats.bestRank = entry.rank;
        }

        userDoc.competitionHistory.push({
          roomCode: room.code,
          roomName: room.name,
          challengeTitle: challenge?.title || 'Algorithm Challenge',
          difficulty: challenge?.difficulty || 'medium',
          rank: entry.rank,
          totalPlayers,
          score: entry.score,
          passedTests: entry.passedTests,
          totalTests: entry.totalTests,
          accepted: entry.accepted,
          completionTimeMs: entry.completionTimeMs,
          completedAt: room.endedAt,
        });
        if (userDoc.competitionHistory.length > 50) {
          userDoc.competitionHistory = userDoc.competitionHistory.slice(-50);
        }
        await userDoc.save();
      }
    }

    const payload = buildRoomPayload(room, challenge);
    broadcastRoomEvent(code, 'competition:end', payload);
    broadcastRoomEvent(code, 'room:update', payload);
    return payload;
  });
}

export async function cancelCompetition({ roomCode, user }) {
  const code = roomCode.toUpperCase();
  const room = await Room.findOne({ code });
  if (!room) throw new AppError('Room not found', 404);
  if (room.hostId.toString() !== user._id.toString() && user.role !== 'admin') {
    throw new AppError('Only the room host or an admin can cancel this room', 403);
  }
  return finishCompetition(code, 'cancelled', user);
}

export async function handleSubmission({
  roomCode,
  user,
  language,
  code: sourceCode,
  isRunOnly = false,
  ip = '',
}) {
  const code = roomCode.toUpperCase();
  const room = await Room.findOne({ code });
  if (!room) throw new AppError('Room not found', 404);
  if (room.status !== 'running') {
    await logAuditEvent({
      userId: user._id,
      username: user.username,
      roomCode: code,
      ip,
      eventType: 'invalid_submission_state',
      severity: 'low',
      details: `Attempted submission while room status was ${room.status}`,
    });
    throw new AppError('Submissions are only allowed while the competition is running', 400);
  }

  const submittedAt = new Date();
  if (room.endsAt && submittedAt.getTime() > new Date(room.endsAt).getTime()) {
    throw new AppError('Competition time has expired', 400);
  }

  const participant = room.participants.find(
    (p) => p.userId.toString() === user._id.toString()
  );
  if (!participant) {
    await logAuditEvent({
      userId: user._id,
      username: user.username,
      roomCode: code,
      ip,
      eventType: 'unauthorized_room_access',
      severity: 'medium',
      details: 'Non-participant attempted code submission',
    });
    throw new AppError('You must join this room before submitting code', 403);
  }

  const challenge = await Challenge.findById(room.challengeId);
  if (!challenge) throw new AppError('Challenge not found', 500);

  const codeHash = crypto.createHash('sha256').update(`${language}:${sourceCode}`).digest('hex');

  if (!isRunOnly) {
    const rateKey = `${code}:${user._id.toString()}`;
    const now = Date.now();
    const record = userSubmissionRateMap.get(rateKey) || {
      lastSubmitAt: 0,
      timestamps: [],
      lastHash: null,
      sameHashStreak: 0,
    };

    if (now - record.lastSubmitAt < env.submissionCooldownMs) {
      const waitSec = Math.ceil((env.submissionCooldownMs - (now - record.lastSubmitAt)) / 1000);
      await logAuditEvent({
        userId: user._id,
        username: user.username,
        roomCode: code,
        ip,
        eventType: 'rapid_submission',
        severity: 'low',
        details: `Submitted within cooldown window (${waitSec}s remaining)`,
      });
      throw new AppError(`Submission cooldown active. Please wait ${waitSec}s.`, 429);
    }

    const oneMinuteAgo = now - 60000;
    record.timestamps = record.timestamps.filter((t) => t > oneMinuteAgo);
    if (record.timestamps.length >= env.submissionMaxPerMinute) {
      await logAuditEvent({
        userId: user._id,
        username: user.username,
        roomCode: code,
        ip,
        eventType: 'rate_limit_exceeded',
        severity: 'medium',
        details: `Exceeded ${env.submissionMaxPerMinute} submissions/minute limit`,
      });
      throw new AppError('Submission rate limit exceeded (max per minute reached).', 429);
    }

    if (record.lastHash === codeHash && now - record.lastSubmitAt < 30000) {
      record.sameHashStreak += 1;
      await logAuditEvent({
        userId: user._id,
        username: user.username,
        roomCode: code,
        ip,
        eventType: 'duplicate_submission',
        severity: record.sameHashStreak >= 3 ? 'medium' : 'low',
        details: `Submitted identical code consecutively (${record.sameHashStreak}x)`,
      });
      throw new AppError('Identical code already submitted. Modify your solution before resubmitting.', 400);
    }

    record.lastSubmitAt = now;
    record.timestamps.push(now);
    record.lastHash = codeHash;
    record.sameHashStreak = 1;
    userSubmissionRateMap.set(rateKey, record);
  }

  // Evaluate code in isolated child process / container outside room lock
  const evalOutcome = await evaluateSolution({
    language,
    code: sourceCode,
    challenge,
    includeHidden: !isRunOnly,
  });

  if (evalOutcome.securityViolation) {
    await logAuditEvent({
      userId: user._id,
      username: user.username,
      roomCode: code,
      ip,
      eventType: 'code_security_violation',
      severity: 'high',
      details: `Blocked forbidden code pattern: ${evalOutcome.violations.join(', ')}`,
    });
  }

  const elapsedSinceStartMs = room.startedAt
    ? Math.max(0, submittedAt.getTime() - new Date(room.startedAt).getTime())
    : 0;

  if (isRunOnly) {
    return {
      isRunOnly: true,
      verdict: evalOutcome.verdict,
      passedTests: evalOutcome.passedTests,
      totalTests: evalOutcome.totalTests,
      visiblePassed: evalOutcome.visiblePassed,
      visibleTotal: evalOutcome.visibleTotal,
      executionTimeMs: evalOutcome.executionTimeMs,
      memoryUsedKb: evalOutcome.memoryUsedKb,
      errorMessage: evalOutcome.errorMessage,
      testResults: evalOutcome.testResults,
      submittedAt,
    };
  }

  const score = computeSubmissionScore({
    passedTests: evalOutcome.passedTests,
    totalTests: evalOutcome.totalTests,
    elapsedSinceStartMs,
    durationSeconds: room.durationSeconds,
  });

  const submission = await Submission.create({
    roomId: room._id,
    roomCode: code,
    userId: user._id,
    username: user.username,
    challengeId: challenge._id,
    language,
    code: sourceCode,
    codeHash,
    verdict: evalOutcome.verdict,
    passedTests: evalOutcome.passedTests,
    totalTests: evalOutcome.totalTests,
    visiblePassed: evalOutcome.visiblePassed,
    visibleTotal: evalOutcome.visibleTotal,
    hiddenPassed: evalOutcome.hiddenPassed,
    hiddenTotal: evalOutcome.hiddenTotal,
    score,
    executionTimeMs: evalOutcome.executionTimeMs,
    memoryUsedKb: evalOutcome.memoryUsedKb,
    testResults: evalOutcome.testResults,
    errorMessage: evalOutcome.errorMessage,
    isRunOnly: false,
    elapsedSinceStartMs,
    submittedAt,
  });

  await User.updateOne(
    { _id: user._id },
    {
      $inc: {
        'stats.totalSubmissions': 1,
        'stats.acceptedSubmissions': evalOutcome.verdict === 'Accepted' ? 1 : 0,
      },
    }
  );

  const updatedRoomPayload = await withRoomLock(code, async () => {
    const freshRoom = await Room.findOne({ code });
    if (!freshRoom) return null;

    const part = freshRoom.participants.find(
      (p) => p.userId.toString() === user._id.toString()
    );
    if (!part) return null;

    part.submissionCount += 1;
    part.totalTests = evalOutcome.totalTests;
    part.lastSeenAt = new Date();

    const isAccepted = evalOutcome.verdict === 'Accepted';
    const isBetterScore = score > part.score;
    const isMoreTests = score === part.score && evalOutcome.passedTests > part.passedTests;
    const isFirstAccept = isAccepted && !part.accepted;

    if (isFirstAccept || isBetterScore || isMoreTests) {
      part.score = Math.max(part.score, score);
      part.passedTests = Math.max(part.passedTests, evalOutcome.passedTests);
      part.bestSubmissionId = submission._id;
      part.bestSubmissionAt = submittedAt;
    }

    if (isAccepted && !part.accepted) {
      part.accepted = true;
      part.acceptedAt = submittedAt;
      part.completionTimeMs = elapsedSinceStartMs;
      appendRoomEvent(
        freshRoom,
        'player_accepted',
        `${user.username} solved all tests (${Math.round(elapsedSinceStartMs / 1000)}s)!`,
        user.username
      );
    }

    const sorted = sortLeaderboard(freshRoom.participants);
    sorted.forEach((entry) => {
      const target = freshRoom.participants.find(
        (p) => p.userId.toString() === entry.userId
      );
      if (target) target.rank = entry.rank;
    });

    await freshRoom.save();
    return buildRoomPayload(freshRoom, challenge);
  });

  if (updatedRoomPayload) {
    broadcastRoomEvent(code, 'leaderboard:update', {
      roomCode: code,
      leaderboard: updatedRoomPayload.leaderboard,
    });
    broadcastRoomEvent(code, 'room:update', updatedRoomPayload);
  }

  return {
    id: submission._id.toString(),
    isRunOnly: false,
    language: submission.language,
    verdict: submission.verdict,
    passedTests: submission.passedTests,
    totalTests: submission.totalTests,
    visiblePassed: submission.visiblePassed,
    visibleTotal: submission.visibleTotal,
    hiddenPassed: submission.hiddenPassed,
    hiddenTotal: submission.hiddenTotal,
    score: submission.score,
    executionTimeMs: submission.executionTimeMs,
    memoryUsedKb: submission.memoryUsedKb,
    testResults: submission.testResults,
    errorMessage: submission.errorMessage,
    elapsedSinceStartMs: submission.elapsedSinceStartMs,
    submittedAt: submission.submittedAt,
  };
}

export async function getUserRoomSubmissions({ roomCode, user }) {
  const code = roomCode.toUpperCase();
  const submissions = await Submission.find({
    roomCode: code,
    userId: user._id,
    isRunOnly: false,
  })
    .sort({ submittedAt: -1 })
    .limit(50);

  return submissions.map((s) => ({
    id: s._id.toString(),
    language: s.language,
    code: s.code,
    verdict: s.verdict,
    passedTests: s.passedTests,
    totalTests: s.totalTests,
    visiblePassed: s.visiblePassed,
    visibleTotal: s.visibleTotal,
    hiddenPassed: s.hiddenPassed,
    hiddenTotal: s.hiddenTotal,
    score: s.score,
    executionTimeMs: s.executionTimeMs,
    memoryUsedKb: s.memoryUsedKb,
    testResults: s.testResults,
    errorMessage: s.errorMessage,
    elapsedSinceStartMs: s.elapsedSinceStartMs,
    submittedAt: s.submittedAt,
  }));
}

export function trackSocketJoinedRoom(roomCode, userId, socketId) {
  const key = `${roomCode.toUpperCase()}:${userId}`;
  let set = roomSocketPresence.get(key);
  if (!set) {
    set = new Set();
    roomSocketPresence.set(key, set);
  }
  set.add(socketId);
}

export async function handleSocketDisconnectFromRoom(roomCode, userId, username, socketId) {
  const code = roomCode.toUpperCase();
  const key = `${code}:${userId}`;
  const set = roomSocketPresence.get(key);
  if (set) {
    set.delete(socketId);
    if (set.size > 0) {
      return; // User still has another active tab/socket in this room
    }
    roomSocketPresence.delete(key);
  }

  await withRoomLock(code, async () => {
    const room = await Room.findOne({ code });
    if (!room) return;
    const participant = room.participants.find(
      (p) => p.userId.toString() === userId.toString()
    );
    if (!participant || participant.connectionStatus === 'disconnected') return;

    participant.connectionStatus = 'disconnected';
    participant.lastSeenAt = new Date();
    appendRoomEvent(room, 'player_disconnected', `${username} lost connection`, username);
    syncLobbyReadiness(room);
    await room.save();

    const challenge = await Challenge.findById(room.challengeId);
    const payload = buildRoomPayload(room, challenge);
    broadcastRoomEvent(code, 'player:disconnect', {
      roomCode: code,
      userId: userId.toString(),
      username,
      room: payload,
    });
    broadcastRoomEvent(code, 'room:update', payload);
  });
}

export async function recoverActiveRoomsOnStartup() {
  const activeRooms = await Room.find({
    status: { $in: ['starting', 'running'] },
  });

  for (const room of activeRooms) {
    const now = Date.now();
    if (room.status === 'starting') {
      const countdownMs = room.countdownEndsAt
        ? new Date(room.countdownEndsAt).getTime() - now
        : 0;
      if (countdownMs <= 0) {
        await activateRunningState(room.code);
      } else {
        const timer = setTimeout(() => {
          activateRunningState(room.code).catch(() => {});
        }, countdownMs);
        roomTimers.set(room.code, { countdownTimer: timer, tickInterval: null, expiryTimer: null });
      }
      continue;
    }

    if (room.status === 'running') {
      if (!room.endsAt || new Date(room.endsAt).getTime() <= now) {
        await finishCompetition(room.code, 'time_expired');
      } else {
        scheduleActiveTimers(room.code, room.durationSeconds, new Date(room.endsAt).getTime());
      }
    }
  }
}

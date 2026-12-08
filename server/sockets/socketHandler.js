import { verifyAuthToken } from '../middleware/authMiddleware.js';
import {
  cancelCompetition,
  createRoom,
  getUserRoomSubmissions,
  handleSocketDisconnectFromRoom,
  handleSubmission,
  joinRoom,
  leaveRoom,
  setPlayerReady,
  startCompetition,
  trackSocketJoinedRoom,
} from '../services/competitionEngine.js';

export function registerSocketHandlers(io) {
  io.use(async (socket, next) => {
    try {
      const rawToken =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '');
      if (!rawToken) {
        return next(new Error('Authentication token required'));
      }
      const user = await verifyAuthToken(rawToken);
      socket.user = user;
      return next();
    } catch (err) {
      return next(new Error(err.message || 'Authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    const joinedRooms = new Set();

    const ackError = (ack, err) => {
      if (typeof ack === 'function') {
        ack({ ok: false, message: err?.message || 'Operation failed' });
      }
    };

    const joinSocketToRoomChannel = (roomCode) => {
      const code = roomCode.toUpperCase();
      socket.join(`room:${code}`);
      joinedRooms.add(code);
      trackSocketJoinedRoom(code, socket.user._id.toString(), socket.id);
    };

    socket.on('room:create', async (payload = {}, ack) => {
      try {
        const room = await createRoom({ user: socket.user, ...payload });
        joinSocketToRoomChannel(room.code);
        if (typeof ack === 'function') ack({ ok: true, room });
      } catch (err) {
        ackError(ack, err);
      }
    });

    socket.on('room:join', async (payload = {}, ack) => {
      try {
        const code = String(payload.roomCode || payload.code || '').trim().toUpperCase();
        if (!code) throw new Error('Room code is required');
        const room = await joinRoom({ roomCode: code, user: socket.user });
        joinSocketToRoomChannel(code);
        const submissions = await getUserRoomSubmissions({ roomCode: code, user: socket.user });
        if (typeof ack === 'function') ack({ ok: true, room, submissions });
      } catch (err) {
        ackError(ack, err);
      }
    });

    socket.on('player:reconnect', async (payload = {}, ack) => {
      try {
        const code = String(payload.roomCode || payload.code || '').trim().toUpperCase();
        if (!code) throw new Error('Room code is required');
        const room = await joinRoom({ roomCode: code, user: socket.user });
        joinSocketToRoomChannel(code);
        const submissions = await getUserRoomSubmissions({ roomCode: code, user: socket.user });
        if (typeof ack === 'function') ack({ ok: true, room, submissions });
      } catch (err) {
        ackError(ack, err);
      }
    });

    socket.on('room:leave', async (payload = {}, ack) => {
      try {
        const code = String(payload.roomCode || payload.code || '').trim().toUpperCase();
        if (!code) throw new Error('Room code is required');
        socket.leave(`room:${code}`);
        joinedRooms.delete(code);
        const room = await leaveRoom({ roomCode: code, user: socket.user });
        if (typeof ack === 'function') ack({ ok: true, room });
      } catch (err) {
        ackError(ack, err);
      }
    });

    socket.on('player:ready', async (payload = {}, ack) => {
      try {
        const code = String(payload.roomCode || payload.code || '').trim().toUpperCase();
        const room = await setPlayerReady({
          roomCode: code,
          user: socket.user,
          isReady: Boolean(payload.isReady),
        });
        if (typeof ack === 'function') ack({ ok: true, room });
      } catch (err) {
        ackError(ack, err);
      }
    });

    socket.on('competition:start', async (payload = {}, ack) => {
      try {
        const code = String(payload.roomCode || payload.code || '').trim().toUpperCase();
        const room = await startCompetition({
          roomCode: code,
          user: socket.user,
          skipCountdown: Boolean(payload.skipCountdown),
        });
        if (typeof ack === 'function') ack({ ok: true, room });
      } catch (err) {
        ackError(ack, err);
      }
    });

    socket.on('competition:cancel', async (payload = {}, ack) => {
      try {
        const code = String(payload.roomCode || payload.code || '').trim().toUpperCase();
        const room = await cancelCompetition({ roomCode: code, user: socket.user });
        if (typeof ack === 'function') ack({ ok: true, room });
      } catch (err) {
        ackError(ack, err);
      }
    });

    socket.on('submission:create', async (payload = {}, ack) => {
      try {
        const code = String(payload.roomCode || payload.code || '').trim().toUpperCase();
        const language = payload.language;
        const sourceCode = payload.code;
        if (!['javascript', 'python'].includes(language)) {
          throw new Error('Language must be javascript or python');
        }
        if (typeof sourceCode !== 'string' || !sourceCode.trim()) {
          throw new Error('Source code cannot be empty');
        }
        const submission = await handleSubmission({
          roomCode: code,
          user: socket.user,
          language,
          code: sourceCode,
          isRunOnly: Boolean(payload.isRunOnly),
          ip: socket.handshake.address || '',
        });

        socket.emit('submission:result', { roomCode: code, submission });
        if (typeof ack === 'function') ack({ ok: true, submission });
      } catch (err) {
        ackError(ack, err);
      }
    });

    socket.on('disconnect', async () => {
      for (const code of joinedRooms) {
        await handleSocketDisconnectFromRoom(
          code,
          socket.user._id.toString(),
          socket.user.username,
          socket.id
        ).catch(() => {});
      }
      joinedRooms.clear();
    });
  });
}

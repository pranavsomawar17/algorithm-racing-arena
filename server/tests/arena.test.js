import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { io as createClient } from 'socket.io-client';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { createAppServer } from '../app.js';
import { ensureSeedData } from '../utils/seedChallenges.js';
import { clearAllEngineTimers } from '../services/competitionEngine.js';
import { AuditLog } from '../models/AuditLog.js';

env.useInMemoryDb = true;
env.nodeEnv = 'test';
env.submissionCooldownMs = 1500;

let app;
let httpServer;
let io;
let baseUrl;

function connectSocket(token) {
  return new Promise((resolve, reject) => {
    const client = createClient(baseUrl, {
      auth: { token },
      transports: ['websocket'],
      reconnection: false,
    });
    client.on('connect', () => resolve(client));
    client.on('connect_error', reject);
  });
}

function emitAck(socket, event, payload) {
  return new Promise((resolve, reject) => {
    socket.emit(event, payload, (res) => {
      if (res && res.ok) resolve(res);
      else reject(new Error(res?.message || `Event ${event} failed`));
    });
  });
}

test.before(async () => {
  await connectDB();
  await ensureSeedData();
  const created = createAppServer();
  app = created.app;
  httpServer = created.httpServer;
  io = created.io;
  await new Promise((resolve) => {
    httpServer.listen(0, () => {
      const addr = httpServer.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  clearAllEngineTimers();
  if (io) io.close();
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
  await disconnectDB();
});

test('End-to-end multiplayer competition flow: auth, room sync, code evaluation, leaderboard, disconnect/reconnect, timer expiry, and admin', async () => {
  // 1. Register two players
  const reg1 = await request(app).post('/api/auth/register').send({
    username: 'RacerOne',
    email: 'racer1@codyza.dev',
    password: 'password123',
  });
  assert.equal(reg1.status, 201);
  const token1 = reg1.body.token;

  const reg2 = await request(app).post('/api/auth/register').send({
    username: 'RacerTwo',
    email: 'racer2@codyza.dev',
    password: 'password123',
  });
  assert.equal(reg2.status, 201);
  const token2 = reg2.body.token;

  // 2. Host creates a Two Sum room (easy, Arrays, 60s)
  const createRes = await request(app)
    .post('/api/rooms')
    .set('Authorization', `Bearer ${token1}`)
    .send({
      name: 'Codyza Integration Sprint',
      visibility: 'public',
      difficulty: 'easy',
      category: 'Arrays',
      durationSeconds: 60,
      maxPlayers: 4,
      allowLateJoin: false,
    });
  assert.equal(createRes.status, 201);
  const roomCode = createRes.body.room.code;
  assert.equal(createRes.body.room.challenge, null); // Challenge hidden before race starts!

  // 3. Connect both via Socket.IO
  const s1 = await connectSocket(token1);
  const s2 = await connectSocket(token2);

  const j1 = await emitAck(s1, 'room:join', { roomCode });
  assert.equal(j1.room.participants.length, 1);

  const j2 = await emitAck(s2, 'room:join', { roomCode });
  assert.equal(j2.room.participants.length, 2);

  // Non-host cannot start competition
  await assert.rejects(
    emitAck(s2, 'competition:start', { roomCode, skipCountdown: true }),
    /Only the room host/
  );

  // Ready check enforced before start
  await assert.rejects(
    emitAck(s1, 'competition:start', { roomCode, skipCountdown: true }),
    /must be marked Ready/
  );

  await emitAck(s2, 'player:ready', { roomCode, isReady: true });
  await emitAck(s1, 'player:ready', { roomCode, isReady: true });

  // 4. Host starts competition (skip 3s pre-countdown for fast test)
  const startPromise2 = new Promise((resolve) => s2.once('competition:start', resolve));
  await emitAck(s1, 'competition:start', { roomCode, skipCountdown: true });
  const startedRoom2 = await startPromise2;

  assert.equal(startedRoom2.status, 'running');
  assert.equal(startedRoom2.challenge.slug, 'two-sum');
  assert.equal(startedRoom2.challenge.visibleTestCases.length, 2);
  assert.equal(startedRoom2.challenge.hiddenTestCasesCount, 3);

  // Late join should be blocked since allowLateJoin=false
  const reg3 = await request(app).post('/api/auth/register').send({
    username: 'LateJoiner',
    email: 'late@codyza.dev',
    password: 'password123',
  });
  const lateRes = await request(app)
    .post(`/api/rooms/${roomCode}/join`)
    .set('Authorization', `Bearer ${reg3.body.token}`);
  assert.equal(lateRes.status, 403);

  // 5. Player 1 runs sample tests (does not affect leaderboard)
  const runRes = await emitAck(s1, 'submission:create', {
    roomCode,
    language: 'javascript',
    code: 'function twoSum(nums, target) { return [0, 1]; }',
    isRunOnly: true,
  });
  assert.equal(runRes.submission.isRunOnly, true);
  assert.equal(runRes.submission.totalTests, 2);

  // 6. Player 1 submits wrong answer; Player 2 submits accepted Python solution
  const sub1 = await emitAck(s1, 'submission:create', {
    roomCode,
    language: 'javascript',
    code: 'function twoSum(nums, target) { return [0, 1]; }',
    isRunOnly: false,
  });
  assert.equal(sub1.submission.verdict, 'Wrong Answer');
  assert.equal(sub1.submission.passedTests, 2);

  const leaderboardUpdatedPromise = new Promise((resolve) =>
    s1.once('leaderboard:update', resolve)
  );

  const sub2 = await emitAck(s2, 'submission:create', {
    roomCode,
    language: 'python',
    code: 'def two_sum(nums, target):\n    m = {}\n    for i, x in enumerate(nums):\n        if target - x in m: return [m[target - x], i]\n        m[x] = i',
    isRunOnly: false,
  });
  assert.equal(sub2.submission.verdict, 'Accepted');
  assert.equal(sub2.submission.passedTests, 5);
  assert.ok(sub2.submission.score >= 800);

  const lbEvent = await leaderboardUpdatedPromise;
  assert.equal(lbEvent.leaderboard[0].username, 'RacerTwo');
  assert.equal(lbEvent.leaderboard[0].rank, 1);

  // 7. Cooldown rate limit check for Player 2
  await assert.rejects(
    emitAck(s2, 'submission:create', {
      roomCode,
      language: 'python',
      code: 'def two_sum(nums, target): return []',
      isRunOnly: false,
    }),
    /cooldown active/i
  );

  // 8. Disconnect & reconnect test for Player 2
  const disconnectNotif = new Promise((resolve) => s1.once('player:disconnect', resolve));
  s2.disconnect();
  const discPayload = await disconnectNotif;
  assert.equal(discPayload.username, 'RacerTwo');

  const s2Reconnect = await connectSocket(token2);
  const reconnected = await emitAck(s2Reconnect, 'player:reconnect', { roomCode });
  assert.equal(reconnected.room.participants.length, 2); // No duplicate participant!
  assert.equal(reconnected.submissions.length, 1); // Submission history preserved!
  assert.ok(reconnected.room.remainingMs > 0);

  // 9. Admin login + overview + audit logs + cancel room
  const adminLogin = await request(app).post('/api/auth/login').send({
    emailOrUsername: env.adminEmail,
    password: env.adminPassword,
  });
  assert.equal(adminLogin.status, 200);

  const adminOverview = await request(app)
    .get('/api/admin/overview')
    .set('Authorization', `Bearer ${adminLogin.body.token}`);
  assert.equal(adminOverview.status, 200);
  assert.ok(adminOverview.body.overview.counts.totalUsers >= 3);

  const auditCount = await AuditLog.countDocuments();
  assert.ok(auditCount >= 2); // late join + rapid submission logged

  const endPromise = new Promise((resolve) => s1.once('competition:end', resolve));
  const cancelRes = await request(app)
    .post(`/api/admin/rooms/${roomCode}/cancel`)
    .set('Authorization', `Bearer ${adminLogin.body.token}`);
  assert.equal(cancelRes.status, 200);
  const endedPayload = await endPromise;
  assert.equal(endedPayload.status, 'cancelled');

  s1.disconnect();
  s2Reconnect.disconnect();
});

test('Automatic server timer expiration completes race, computes tie-breaker winner, and records player stats', async () => {
  const login1 = await request(app).post('/api/auth/login').send({
    emailOrUsername: 'racer1@codyza.dev',
    password: 'password123',
  });
  const login2 = await request(app).post('/api/auth/login').send({
    emailOrUsername: 'racer2@codyza.dev',
    password: 'password123',
  });
  const token1 = login1.body.token;
  const token2 = login2.body.token;

  const { Room } = await import('../models/Room.js');
  const { User } = await import('../models/User.js');
  const { startCompetition } = await import('../services/competitionEngine.js');

  const createRes = await request(app)
    .post('/api/rooms')
    .set('Authorization', `Bearer ${token1}`)
    .send({
      name: 'Timer Expiration Race',
      visibility: 'public',
      difficulty: 'easy',
      category: 'Arrays',
      durationSeconds: 60,
      maxPlayers: 4,
    });
  assert.equal(createRes.status, 201);
  const code = createRes.body.room.code;

  const s1 = await connectSocket(token1);
  const s2 = await connectSocket(token2);
  await emitAck(s1, 'room:join', { roomCode: code });
  await emitAck(s2, 'room:join', { roomCode: code });
  await emitAck(s2, 'player:ready', { roomCode: code, isReady: true });
  await emitAck(s1, 'player:ready', { roomCode: code, isReady: true });
  await emitAck(s1, 'competition:start', { roomCode: code, skipCountdown: true });

  // Both solve Two Sum; RacerOne submits first -> earlier accepted completionTimeMs wins tie!
  const acceptedCode =
    'function twoSum(nums, target) { const m = new Map(); for (let i=0;i<nums.length;i++){ if(m.has(target-nums[i])) return [m.get(target-nums[i]),i]; m.set(nums[i],i);} }';
  await emitAck(s1, 'submission:create', { roomCode: code, language: 'javascript', code: acceptedCode });
  await new Promise((r) => setTimeout(r, 30));
  await emitAck(s2, 'submission:create', { roomCode: code, language: 'javascript', code: acceptedCode });

  // Fast-forward endsAt to trigger real timer expiration check via recoverActiveRoomsOnStartup / finishCompetition
  const endPromise = new Promise((resolve) => s1.once('competition:end', resolve));
  await Room.updateOne({ code }, { $set: { endsAt: new Date(Date.now() + 300) } });
  const { recoverActiveRoomsOnStartup } = await import('../services/competitionEngine.js');
  await recoverActiveRoomsOnStartup();

  const ended = await endPromise;
  assert.equal(ended.status, 'completed');
  assert.equal(ended.winnerUsername, 'RacerOne');
  assert.equal(ended.leaderboard[0].rank, 1);

  const u1 = await User.findOne({ username: 'RacerOne' });
  assert.equal(u1.stats.competitionsPlayed, 1);
  assert.equal(u1.stats.wins, 1);
  assert.equal(u1.competitionHistory.length, 1);

  s1.disconnect();
  s2.disconnect();
});

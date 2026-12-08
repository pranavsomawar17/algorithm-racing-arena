import { DEMO_CATEGORIES, DEMO_CHALLENGES, stripChallengeForPublic } from './demoChallenges';
import { evaluateInBrowserDemo } from './demoEvaluator';

const DEMO_STORAGE_KEY = 'codyza_demo_state_v1';

const DEFAULT_DEMO_USER = {
  id: 'demo-user-1',
  username: 'CodyzaRacer',
  email: 'demo@codyza.dev',
  role: 'admin',
  bio: 'Exploring the Interactive Demo Arena — Powered by Codyza',
  avatarColor: '#F4BAA3',
  preferredLanguage: 'javascript',
  stats: {
    competitionsPlayed: 4,
    wins: 3,
    losses: 1,
    totalSolved: 3,
    totalSubmissions: 6,
    acceptedSubmissions: 4,
    bestRank: 1,
    rating: 1125,
  },
  competitionHistory: [
    {
      roomCode: 'DEMO01',
      roomName: 'Horizon Sprint #1',
      challengeTitle: 'Balanced Bracket Sprint',
      difficulty: 'easy',
      rank: 1,
      totalPlayers: 3,
      score: 964,
      passedTests: 5,
      totalTests: 5,
      accepted: true,
      completionTimeMs: 48000,
      completedAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ],
  isSuspended: false,
  createdAt: new Date().toISOString(),
};

function createInitialRooms() {
  const ch1 = DEMO_CHALLENGES[0];
  const ch2 = DEMO_CHALLENGES[2];
  return {
    AR7K2P: {
      id: 'room-ar7k2p',
      code: 'AR7K2P',
      name: 'Two Sum Velocity Lobby',
      hostId: 'demo-user-1',
      hostUsername: 'CodyzaRacer',
      visibility: 'public',
      difficulty: 'easy',
      category: 'Arrays',
      durationSeconds: 600,
      maxPlayers: 8,
      allowLateJoin: true,
      status: 'waiting',
      challengeId: ch1.id,
      startedAt: null,
      endsAt: null,
      remainingMs: 600000,
      winnerId: null,
      winnerUsername: null,
      participants: [
        {
          userId: 'demo-bot-1',
          username: 'NovaByte',
          avatarColor: '#A6C8E2',
          isReady: true,
          connectionStatus: 'connected',
          score: 0,
          passedTests: 0,
          totalTests: ch1.totalTestCases,
          accepted: false,
          completionTimeMs: null,
          submissionCount: 0,
          rank: 1,
        },
      ],
      events: [
        { type: 'room_created', message: 'Demo room AR7K2P ready for challengers', timestamp: new Date().toISOString() },
        { type: 'player_ready', message: 'NovaByte is ready', timestamp: new Date().toISOString() },
      ],
    },
    HRZN42: {
      id: 'room-hrzn42',
      code: 'HRZN42',
      name: 'Dynamic Horizon Blitz',
      hostId: 'demo-bot-2',
      hostUsername: 'PyPulse',
      visibility: 'public',
      difficulty: 'medium',
      category: 'Dynamic Programming',
      durationSeconds: 600,
      maxPlayers: 6,
      allowLateJoin: true,
      status: 'running',
      challengeId: ch2.id,
      startedAt: new Date(Date.now() - 90000).toISOString(),
      endsAt: new Date(Date.now() + 510000).toISOString(),
      remainingMs: 510000,
      winnerId: null,
      winnerUsername: null,
      participants: [
        {
          userId: 'demo-bot-2',
          username: 'PyPulse',
          avatarColor: '#619DC6',
          isReady: true,
          connectionStatus: 'connected',
          score: 400,
          passedTests: 2,
          totalTests: ch2.totalTestCases,
          accepted: false,
          completionTimeMs: null,
          submissionCount: 1,
          rank: 1,
        },
        {
          userId: 'demo-bot-3',
          username: 'AlgoSprinter',
          avatarColor: '#78CCA9',
          isReady: true,
          connectionStatus: 'connected',
          score: 0,
          passedTests: 0,
          totalTests: ch2.totalTestCases,
          accepted: false,
          completionTimeMs: null,
          submissionCount: 0,
          rank: 2,
        },
      ],
      events: [
        { type: 'competition_started', message: 'Live demo race in progress', timestamp: new Date(Date.now() - 90000).toISOString() },
      ],
    },
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  const initial = {
    user: { ...DEFAULT_DEMO_USER },
    rooms: createInitialRooms(),
    submissions: {},
  };
  saveState(initial);
  return initial;
}

function saveState(state) {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

function sortParticipants(list) {
  return [...list]
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (Boolean(b.accepted) !== Boolean(a.accepted)) return Number(b.accepted) - Number(a.accepted);
      if (b.passedTests !== a.passedTests) return b.passedTests - a.passedTests;
      return (a.completionTimeMs ?? Infinity) - (b.completionTimeMs ?? Infinity);
    })
    .map((p, idx) => ({ ...p, rank: idx + 1 }));
}

function buildPublicRoom(room) {
  const ch = DEMO_CHALLENGES.find((c) => c.id === room.challengeId) || DEMO_CHALLENGES[0];
  const pubCh = stripChallengeForPublic(ch);
  const showChallenge = ['running', 'completed', 'cancelled'].includes(room.status);
  const leaderboard = sortParticipants(room.participants);
  let remainingMs = room.durationSeconds * 1000;
  if (room.status === 'running' && room.endsAt) {
    remainingMs = Math.max(0, new Date(room.endsAt).getTime() - Date.now());
  } else if (room.status === 'starting' && room.countdownEndsAt) {
    remainingMs = Math.max(0, new Date(room.countdownEndsAt).getTime() - Date.now());
  } else if (['completed', 'cancelled'].includes(room.status)) {
    remainingMs = 0;
  }

  return {
    ...room,
    remainingMs,
    serverTime: Date.now(),
    participants: leaderboard,
    leaderboard,
    challengePreview: {
      difficulty: pubCh.difficulty,
      category: pubCh.category,
      totalTestCases: pubCh.totalTestCases,
      timeLimitMs: pubCh.timeLimitMs,
      memoryLimitMb: pubCh.memoryLimitMb,
    },
    challenge: showChallenge ? pubCh : null,
  };
}

// In-browser event emitter + timers for Demo Socket.IO simulation
const listeners = new Map();
const roomIntervals = new Map();

function emitDemoEvent(event, payload) {
  const set = listeners.get(event);
  if (!set) return;
  for (const fn of set) fn(payload);
}

function startDemoRoomTimers(code) {
  if (roomIntervals.has(code)) return;
  const interval = setInterval(() => {
    const state = loadState();
    const room = state.rooms[code];
    if (!room || room.status !== 'running') {
      clearInterval(interval);
      roomIntervals.delete(code);
      return;
    }
    const remainingMs = Math.max(0, new Date(room.endsAt).getTime() - Date.now());
    emitDemoEvent('competition:timer', { roomCode: code, status: 'running', remainingMs });
    if (remainingMs <= 0) {
      room.status = 'completed';
      room.endedAt = new Date().toISOString();
      const sorted = sortParticipants(room.participants);
      room.winnerId = sorted[0]?.score > 0 ? sorted[0].userId : null;
      room.winnerUsername = sorted[0]?.score > 0 ? sorted[0].username : null;
      saveState(state);
      const pub = buildPublicRoom(room);
      emitDemoEvent('competition:end', pub);
      emitDemoEvent('room:update', pub);
      clearInterval(interval);
      roomIntervals.delete(code);
    }
  }, 1000);
  roomIntervals.set(code, interval);
}

export const demoApi = {
  auth: {
    register: async ({ username, email, preferredLanguage }) => {
      const state = loadState();
      state.user = {
        ...state.user,
        username: username || 'CodyzaRacer',
        email: email || 'demo@codyza.dev',
        preferredLanguage: preferredLanguage || 'javascript',
      };
      saveState(state);
      return { success: true, token: 'demo-jwt-token', user: state.user };
    },
    login: async ({ emailOrUsername }) => {
      const state = loadState();
      if (emailOrUsername && !emailOrUsername.includes('@')) {
        state.user.username = emailOrUsername;
      }
      saveState(state);
      return { success: true, token: 'demo-jwt-token', user: state.user };
    },
    me: async () => {
      const state = loadState();
      return { success: true, user: state.user };
    },
    updateProfile: async (payload) => {
      const state = loadState();
      state.user = { ...state.user, ...payload };
      saveState(state);
      return { success: true, user: state.user };
    },
  },
  challenges: {
    list: async (params = {}) => {
      let list = DEMO_CHALLENGES.map(stripChallengeForPublic);
      if (params.difficulty && params.difficulty !== 'all') {
        list = list.filter((c) => c.difficulty === params.difficulty);
      }
      if (params.category && params.category !== 'all') {
        list = list.filter((c) => c.category === params.category);
      }
      if (params.search?.trim()) {
        const q = params.search.trim().toLowerCase();
        list = list.filter((c) => c.title.toLowerCase().includes(q));
      }
      return { success: true, categories: DEMO_CATEGORIES, challenges: list };
    },
  },
  rooms: {
    listPublic: async () => {
      const state = loadState();
      const rooms = Object.values(state.rooms)
        .filter((r) => r.visibility === 'public' && ['waiting', 'ready', 'running'].includes(r.status))
        .map((r) => {
          const ch = DEMO_CHALLENGES.find((c) => c.id === r.challengeId) || DEMO_CHALLENGES[0];
          return {
            code: r.code,
            name: r.name,
            hostUsername: r.hostUsername,
            difficulty: r.difficulty,
            category: r.category,
            challengeCategory: ch.category,
            challengeDifficulty: ch.difficulty,
            durationSeconds: r.durationSeconds,
            maxPlayers: r.maxPlayers,
            allowLateJoin: r.allowLateJoin,
            status: r.status,
            playerCount: r.participants.length,
            remainingMs: buildPublicRoom(r).remainingMs,
          };
        });
      return { success: true, rooms };
    },
    create: async (payload) => {
      const state = loadState();
      const matching = DEMO_CHALLENGES.filter(
        (c) =>
          (!payload.difficulty || payload.difficulty === 'any' || c.difficulty === payload.difficulty) &&
          (!payload.category || payload.category === 'any' || c.category === payload.category)
      );
      const ch = matching[0] || DEMO_CHALLENGES[0];
      const code = Math.random().toString(36).slice(2, 8).toUpperCase();
      state.rooms[code] = {
        id: `room-${code}`,
        code,
        name: payload.name || 'Demo Sprint Room',
        hostId: state.user.id,
        hostUsername: state.user.username,
        visibility: payload.visibility || 'public',
        difficulty: payload.difficulty || 'any',
        category: payload.category || 'any',
        durationSeconds: Number(payload.durationSeconds) || 600,
        maxPlayers: Number(payload.maxPlayers) || 8,
        allowLateJoin: payload.allowLateJoin !== false,
        status: 'waiting',
        challengeId: ch.id,
        startedAt: null,
        endsAt: null,
        winnerId: null,
        winnerUsername: null,
        participants: [
          {
            userId: state.user.id,
            username: state.user.username,
            avatarColor: state.user.avatarColor,
            isReady: false,
            connectionStatus: 'connected',
            score: 0,
            passedTests: 0,
            totalTests: ch.totalTestCases,
            accepted: false,
            completionTimeMs: null,
            submissionCount: 0,
            rank: 1,
          },
          {
            userId: 'demo-bot-1',
            username: 'NovaByte',
            avatarColor: '#A6C8E2',
            isReady: true,
            connectionStatus: 'connected',
            score: 0,
            passedTests: 0,
            totalTests: ch.totalTestCases,
            accepted: false,
            completionTimeMs: null,
            submissionCount: 0,
            rank: 2,
          },
        ],
        events: [
          { type: 'room_created', message: `${state.user.username} created demo room ${code}`, timestamp: new Date().toISOString() },
          { type: 'player_ready', message: 'NovaByte joined and is ready', timestamp: new Date().toISOString() },
        ],
      };
      saveState(state);
      return { success: true, room: buildPublicRoom(state.rooms[code]) };
    },
    join: async (codeRaw) => {
      const code = String(codeRaw).toUpperCase();
      const state = loadState();
      const room = state.rooms[code];
      if (!room) throw new Error(`Demo room "${code}" not found. Try AR7K2P or create a new room.`);
      const exists = room.participants.find((p) => p.userId === state.user.id);
      if (!exists) {
        const ch = DEMO_CHALLENGES.find((c) => c.id === room.challengeId) || DEMO_CHALLENGES[0];
        room.participants.push({
          userId: state.user.id,
          username: state.user.username,
          avatarColor: state.user.avatarColor,
          isReady: false,
          connectionStatus: 'connected',
          score: 0,
          passedTests: 0,
          totalTests: ch.totalTestCases,
          accepted: false,
          completionTimeMs: null,
          submissionCount: 0,
          rank: room.participants.length + 1,
        });
        room.events.push({ type: 'player_joined', message: `${state.user.username} joined the room`, timestamp: new Date().toISOString() });
        saveState(state);
      }
      return { success: true, room: buildPublicRoom(room) };
    },
    leave: async () => ({ success: true }),
    ready: async (codeRaw, isReady) => {
      const code = String(codeRaw).toUpperCase();
      const state = loadState();
      const room = state.rooms[code];
      if (!room) throw new Error('Room not found');
      const p = room.participants.find((x) => x.userId === state.user.id);
      if (p) p.isReady = Boolean(isReady);
      room.status = room.participants.every((x) => x.isReady) && room.participants.length >= 2 ? 'ready' : 'waiting';
      saveState(state);
      const pub = buildPublicRoom(room);
      emitDemoEvent('room:update', pub);
      return { success: true, room: pub };
    },
    start: async (codeRaw) => {
      const code = String(codeRaw).toUpperCase();
      const state = loadState();
      const room = state.rooms[code];
      if (!room) throw new Error('Room not found');
      const me = room.participants.find((x) => x.userId === state.user.id);
      if (me) me.isReady = true;
      room.status = 'starting';
      room.countdownEndsAt = new Date(Date.now() + 2500).toISOString();
      saveState(state);
      const startingPub = buildPublicRoom(room);
      emitDemoEvent('room:update', startingPub);

      setTimeout(() => {
        const s = loadState();
        const r = s.rooms[code];
        if (!r || r.status !== 'starting') return;
        r.status = 'running';
        r.startedAt = new Date().toISOString();
        r.endsAt = new Date(Date.now() + r.durationSeconds * 1000).toISOString();
        r.countdownEndsAt = null;
        r.events.push({ type: 'competition_started', message: 'Demo Race is LIVE!', timestamp: new Date().toISOString() });
        saveState(s);
        const livePub = buildPublicRoom(r);
        startDemoRoomTimers(code);
        emitDemoEvent('competition:start', livePub);
        emitDemoEvent('room:update', livePub);

        // Simulate opponent progress 6s into the race
        setTimeout(() => {
          const s2 = loadState();
          const r2 = s2.rooms[code];
          if (!r2 || r2.status !== 'running') return;
          const bot = r2.participants.find((x) => x.userId.startsWith('demo-bot'));
          if (bot && bot.score < 640) {
            bot.passedTests = Math.max(1, bot.totalTests - 1);
            bot.score = Math.round((bot.passedTests / bot.totalTests) * 800);
            r2.events.push({ type: 'player_progress', message: `${bot.username} passed ${bot.passedTests}/${bot.totalTests} tests`, timestamp: new Date().toISOString() });
            saveState(s2);
            const updated = buildPublicRoom(r2);
            emitDemoEvent('leaderboard:update', { roomCode: code, leaderboard: updated.leaderboard });
            emitDemoEvent('room:update', updated);
          }
        }, 6000);
      }, 2500);

      return { success: true, room: startingPub };
    },
    cancel: async (codeRaw) => {
      const code = String(codeRaw).toUpperCase();
      const state = loadState();
      const room = state.rooms[code];
      if (!room) throw new Error('Room not found');
      room.status = 'cancelled';
      room.endedAt = new Date().toISOString();
      saveState(state);
      const pub = buildPublicRoom(room);
      emitDemoEvent('competition:end', pub);
      emitDemoEvent('room:update', pub);
      return { success: true, room: pub };
    },
    submitOrRun: async (codeRaw, { language, code: sourceCode, isRunOnly }) => {
      const code = String(codeRaw).toUpperCase();
      const state = loadState();
      const room = state.rooms[code];
      if (!room) throw new Error('Room not found');
      const ch = DEMO_CHALLENGES.find((c) => c.id === room.challengeId) || DEMO_CHALLENGES[0];
      const res = await evaluateInBrowserDemo({
        language,
        code: sourceCode,
        challenge: ch,
        includeHidden: !isRunOnly,
      });

      if (isRunOnly) {
        return { ...res, isRunOnly: true, submittedAt: new Date().toISOString() };
      }

      const elapsed = room.startedAt ? Math.max(0, Date.now() - new Date(room.startedAt).getTime()) : 1000;
      const ratio = res.totalTests ? res.passedTests / res.totalTests : 0;
      const base = Math.round(ratio * 800);
      const speedBonus = res.verdict === 'Accepted' ? Math.round(200 * Math.max(0, 1 - elapsed / (room.durationSeconds * 1000))) : 0;
      const score = base + speedBonus;

      const sub = {
        id: `sub-${Date.now()}`,
        isRunOnly: false,
        language,
        code: sourceCode,
        ...res,
        score,
        elapsedSinceStartMs: elapsed,
        submittedAt: new Date().toISOString(),
      };

      if (!state.submissions[code]) state.submissions[code] = [];
      state.submissions[code].unshift(sub);

      const p = room.participants.find((x) => x.userId === state.user.id);
      if (p) {
        p.submissionCount += 1;
        p.score = Math.max(p.score, score);
        p.passedTests = Math.max(p.passedTests, res.passedTests);
        p.totalTests = res.totalTests;
        if (res.verdict === 'Accepted' && !p.accepted) {
          p.accepted = true;
          p.completionTimeMs = elapsed;
          room.events.push({ type: 'player_accepted', message: `${state.user.username} solved all tests!`, timestamp: new Date().toISOString() });
        }
      }
      saveState(state);

      const pub = buildPublicRoom(room);
      emitDemoEvent('submission:result', { roomCode: code, submission: sub });
      emitDemoEvent('leaderboard:update', { roomCode: code, leaderboard: pub.leaderboard });
      emitDemoEvent('room:update', pub);
      return sub;
    },
    getSubmissions: async (codeRaw) => {
      const state = loadState();
      return state.submissions[String(codeRaw).toUpperCase()] || [];
    },
  },
  admin: {
    overview: async () => {
      const state = loadState();
      const allRooms = Object.values(state.rooms);
      const allSubs = Object.entries(state.submissions).flatMap(([roomCode, list]) =>
        list.map((s) => ({ ...s, roomCode, username: state.user.username }))
      );
      return {
        success: true,
        overview: {
          counts: {
            totalUsers: 4,
            activeRooms: allRooms.filter((r) => ['waiting', 'ready', 'running'].includes(r.status)).length,
            totalChallenges: DEMO_CHALLENGES.length,
            totalSubmissions: allSubs.length,
          },
          activeRooms: allRooms.map((r) => ({
            code: r.code,
            name: r.name,
            hostUsername: r.hostUsername,
            status: r.status,
            playerCount: r.participants.length,
            maxPlayers: r.maxPlayers,
          })),
          recentSubmissions: allSubs.slice(0, 20),
          auditLogs: [
            {
              _id: 'audit-1',
              createdAt: new Date().toISOString(),
              severity: 'low',
              eventType: 'demo_mode_active',
              username: state.user.username,
              roomCode: 'AR7K2P',
              details: 'Interactive in-browser demo session active (no external backend attached).',
            },
          ],
        },
      };
    },
    users: async () => {
      const state = loadState();
      return { success: true, users: [state.user] };
    },
    challenges: async () => ({
      success: true,
      challenges: DEMO_CHALLENGES.map((c) => ({ ...c, _id: c.id, testCases: c._cases })),
    }),
  },
};

export function getDemoSocket() {
  return {
    connected: true,
    on: (ev, fn) => {
      if (!listeners.has(ev)) listeners.set(ev, new Set());
      listeners.get(ev).add(fn);
    },
    off: (ev, fn) => {
      listeners.get(ev)?.delete(fn);
    },
  };
}

export async function emitDemoWithAck(event, payload = {}) {
  switch (event) {
    case 'room:join':
    case 'player:reconnect': {
      const { room } = await demoApi.rooms.join(payload.roomCode || payload.code);
      const submissions = await demoApi.rooms.getSubmissions(room.code);
      if (room.status === 'running') startDemoRoomTimers(room.code);
      return { ok: true, room, submissions };
    }
    case 'room:leave':
      return { ok: true };
    case 'player:ready': {
      const { room } = await demoApi.rooms.ready(payload.roomCode, payload.isReady);
      return { ok: true, room };
    }
    case 'competition:start': {
      const { room } = await demoApi.rooms.start(payload.roomCode);
      return { ok: true, room };
    }
    case 'competition:cancel': {
      const { room } = await demoApi.rooms.cancel(payload.roomCode);
      return { ok: true, room };
    }
    case 'submission:create': {
      const submission = await demoApi.rooms.submitOrRun(payload.roomCode, payload);
      return { ok: true, submission };
    }
    default:
      return { ok: true };
  }
}

# 🏁 Multiplayer Algorithm Racing Arena

![Node.js](https://img.shields.io/badge/Node.js-22+-339933?style=flat-square&logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4.8-010101?style=flat-square&logo=socket.io&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=flat-square&logo=mongodb&logoColor=white)

**Compete. Code. Conquer.** — **Powered by Codyza**

Multiplayer Algorithm Racing Arena is a real-time competitive programming platform where developers compete against each other by solving identical algorithmic challenges in synchronized multiplayer rooms.

Participants join a competition, receive the same programming problem, write and submit their solutions in JavaScript or Python using the integrated Monaco Editor, and compete against a server-authoritative countdown clock while tracking their performance on a live leaderboard.

---

## 🚀 Project Overview

The goal of this project is to create an engaging multiplayer coding environment where programming enthusiasts can improve their problem-solving skills through real-time competition.

### Key Highlights
- Real-time multiplayer coding competitions via **Socket.IO**.
- Synchronized rooms (`waiting`, `ready`, `starting`, `running`, `completed`, `cancelled`) and server-authoritative countdown timers.
- Isolated code execution engine (isolated OS child processes with Node `--permission`, Python `-I` + `resource.setrlimit`, RSS/CPU/wall-clock enforcement, or optional Docker container mode) and automated visible/hidden test-case evaluation.
- Live leaderboards with deterministic tie-breaking rules (score, accepted status, passed tests, earliest accepted completion time).
- Code submissions, sample runs, and full per-room submission history.
- Player disconnection detection and automatic session/room reconnection.
- Anti-cheating mechanisms: hidden test protection, static security scanning, submission cooldowns & per-minute rate limits, duplicate submission guards, and audit logging.
- Admin telemetry & management console (rooms, users, challenges, submissions, audit logs).
- Responsive high-contrast **Warm Ivory & Cerulean** UI (`#F4F0E2` Ivory, `#F4BAA3` Peach, `#A6C8E2` Sky Blue, `#619DC6` Cerulean) with free MIT-licensed unDraw SVG illustrations, custom orbital telemetry canvas artwork, light/dark Monaco Editor support, and visible **"Powered by Codyza"** branding in the footer and competition HUD.

---

## 🛠️ Technology Stack

- **Frontend:** React.js (Vite), React Router, JavaScript, HTML5, CSS3, Monaco Editor (`monaco-editor` bundled locally), Lucide Icons, Socket.IO Client
- **Backend:** Node.js, Express.js, Socket.IO, Zod, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, Express Rate Limit
- **Database:** MongoDB & Mongoose (with optional `mongodb-memory-server` fallback for local development when no external `mongod` instance is running)
- **Code Execution:** Isolated child-process sandbox (`subprocess`) with Node.js `--permission` & Python `-I` resource limits, plus optional Docker container driver (`EXECUTION_MODE=docker`)

---

## 🎮 How It Works

1. **Authenticate:** Register or sign in to track your rating, win/loss stats, and competition history.
2. **Create or Join a Room:** Create a public or private competition room (configuring duration, difficulty, category, capacity, and late-join rules) or join with a 6-character room code.
3. **Enter the Lobby:** Mark yourself Ready; the host initiates a synchronized 3-second countdown.
4. **Receive the Challenge:** Every participant receives the identical algorithmic problem when the race goes live (hidden test cases stay strictly server-side).
5. **Write and Submit Code:** Solve the problem in JavaScript or Python in the Monaco Editor, run sample tests, and submit official solutions.
6. **Live Leaderboard & Results:** Rankings update across all connected clients over WebSockets until time expires and the winner is declared.

---

## 📁 Project Structure

```text
Racing/
│
├── client/
│   ├── index.html
│   ├── vite.config.js
│   ├── .env.example
│   └── src/
│       ├── components/       # Navbar, Footer, CodeEditor, ProblemPanel, LeaderboardPanel, SubmissionsPanel, CreateRoomModal
│       ├── context/          # AuthContext
│       ├── hooks/            # useSynchronizedTimer
│       ├── pages/            # LandingPage, AuthPage, DashboardPage, RoomPage, ChallengesPage, ProfilePage, AdminPage
│       ├── services/         # HTTP API client
│       ├── socket/           # Socket.IO client & reconnection manager
│       ├── styles/           # tokens.css, global.css, arena.css
│       ├── App.jsx
│       └── main.jsx
│
├── server/
│   ├── config/               # env.js, db.js
│   ├── controllers/          # auth, challenge, room, admin controllers
│   ├── execution/            # executor.js, subprocessRunner.js, dockerRunner.js, securityScanner.js
│   ├── middleware/           # authMiddleware, rateLimitMiddleware, validateMiddleware, errorMiddleware
│   ├── models/               # User, Challenge, Room, Submission, AuditLog
│   ├── routes/               # Express API routes
│   ├── services/             # competitionEngine, rankingService, auditService
│   ├── sockets/              # socketHandler.js
│   ├── tests/                # executor.test.js, arena.test.js
│   ├── utils/                # roomCode.js, seedChallenges.js, seedRunner.js
│   ├── app.js
│   └── server.js
│
├── TASK.md
├── FEATURES.md
├── .gitignore
└── README.md
```

---

## ⚙️ Installation and Setup

### Prerequisites
- Node.js (v20+ or v22+ recommended for Node `--permission` support)
- npm
- Python 3 (for executing Python submissions)
- MongoDB (local `mongod`, Docker MongoDB, or MongoDB Atlas — for local development without a system `mongod`, `ALLOW_IN_MEMORY_FALLBACK=true` automatically launches an embedded `mongodb-memory-server` instance)

### 1. Clone the Repository
```bash
git clone https://github.com/pranavsomawar17/algorithm-racing-arena.git
cd algorithm-racing-arena
```

### 2. Install Backend Dependencies
```bash
cd server
npm install
```

### 3. Install Frontend Dependencies
```bash
cd ../client
npm install
```

### 4. Configure Environment Variables

Copy `server/.env.example` to `server/.env`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/algorithm_arena
ALLOW_IN_MEMORY_FALLBACK=true
USE_IN_MEMORY_DB=false
CLIENT_URL=http://localhost:5173
JWT_SECRET=your_secure_random_secret
JWT_EXPIRES_IN=7d
EXECUTION_MODE=subprocess
EXECUTION_TIMEOUT_MS=2000
EXECUTION_MEMORY_MB=128
SUBMISSION_COOLDOWN_MS=4000
SUBMISSION_MAX_PER_MINUTE=12
ADMIN_EMAIL=admin@codyza.dev
ADMIN_PASSWORD=Admin@Codyza2026!
```

Copy `client/.env.example` to `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

> Use strong secrets and keep `.env` files out of version control.

### 5. Seed Database (Optional — Auto-Seeds on Server Startup)
The backend automatically seeds 10 algorithm challenges across all 10 categories and creates the configured admin account if the database is empty. You can also run seeding manually against your `MONGODB_URI`:
```bash
cd server
npm run seed
```

### 6. Start the Backend
```bash
cd server
npm run dev
```

### 7. Start the Frontend
Open another terminal:
```bash
cd client
npm run dev
```

Open the local URL displayed by Vite (typically `http://localhost:5173`).

---

## 🧪 Testing & Production Build

### Run Backend Unit & Integration Tests
```bash
cd server
npm test
```
This runs:
- `tests/executor.test.js` — verifies all 10 challenges against JavaScript and Python reference solutions, compilation/runtime/TLE/MLE handling, hidden test-case masking, and security guards.
- `tests/arena.test.js` — end-to-end API + Socket.IO multiplayer competition lifecycle (registration, room creation/joining, readiness, synchronized start, code evaluation, leaderboard ranking & tie-breakers, rate limiting, disconnect/reconnect recovery, timer expiration, and admin endpoints).

### Build Frontend for Production
```bash
cd client
npm run build
```

---

## 🔐 Security Considerations

- **Isolated Execution:** Submitted code never runs inside the Express/Socket.IO process (`eval`/`new Function`/`vm` in the server process are never used). Development uses isolated `/tmp` subprocesses with Node `--permission`, Python `-I` + `resource.setrlimit`, RSS memory monitoring, and wall-clock `SIGKILL` timeouts. In production (`NODE_ENV=production`), `EXECUTION_MODE=docker` is required by default (or explicit `RESTRICTED_CONTAINER_ISOLATED=true` inside a restricted container) and a non-default `JWT_SECRET` is mandatory at startup.
- **Hidden Test-Case Protection:** `Challenge.toPublicDTO()` strips all `isHidden` inputs and expected outputs before returning challenge payloads to clients.
- **Server-Authoritative State:** Timers, competition transitions, ranking calculations, and winner declarations are strictly computed on the server.
- **Rate Limiting & Audit Logging:** Express rate limits, per-user submission cooldowns, duplicate submission detection, and suspicious activity audit logs (`AuditLog`) protect competition integrity.

---

Built with passion for developers and competitive programmers.

**Powered by Codyza 🚀**

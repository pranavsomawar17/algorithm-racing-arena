import http from 'node:http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { Server as SocketIOServer } from 'socket.io';
import { env } from './config/env.js';
import { getDbMode } from './config/db.js';
import { apiRateLimiter } from './middleware/rateLimitMiddleware.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import challengeRoutes from './routes/challengeRoutes.js';
import roomRoutes from './routes/roomRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { registerSocketHandlers } from './sockets/socketHandler.js';
import { setSocketIO } from './services/competitionEngine.js';

export function createAppServer() {
  const app = express();
  const httpServer = http.createServer(app);

  const allowedOrigins = env.clientUrl.split(',').map((s) => s.trim());

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: (origin, cb) => {
        if (!origin || allowedOrigins.includes(origin) || env.nodeEnv !== 'production') {
          cb(null, true);
        } else {
          cb(new Error('Origin not allowed by CORS'));
        }
      },
      credentials: true,
    },
    pingInterval: 10000,
    pingTimeout: 10000,
  });

  setSocketIO(io);
  registerSocketHandlers(io);

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin || allowedOrigins.includes(origin) || env.nodeEnv !== 'production') {
          cb(null, true);
        } else {
          cb(new Error('Origin not allowed by CORS'));
        }
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '256kb' }));
  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/api/health', (req, res) => {
    res.json({
      success: true,
      service: 'Multiplayer Algorithm Racing Arena',
      brand: 'Powered by Codyza',
      dbMode: getDbMode(),
      executionMode: env.executionMode,
      uptime: Math.round(process.uptime()),
    });
  });

  app.use('/api', apiRateLimiter);
  app.use('/api/auth', authRoutes);
  app.use('/api/challenges', challengeRoutes);
  app.use('/api/rooms', roomRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, httpServer, io };
}

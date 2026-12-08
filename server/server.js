import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { createAppServer } from './app.js';
import { ensureSeedData } from './utils/seedChallenges.js';
import {
  clearAllEngineTimers,
  recoverActiveRoomsOnStartup,
} from './services/competitionEngine.js';

async function bootstrap() {
  await connectDB();
  await ensureSeedData();

  const { httpServer, io } = createAppServer();
  await recoverActiveRoomsOnStartup();

  httpServer.listen(env.port, () => {
    console.log(
      `[Server] Algorithm Racing Arena listening on http://localhost:${env.port} (Powered by Codyza)`
    );
  });

  const shutdown = async () => {
    console.log('[Server] Shutting down gracefully...');
    clearAllEngineTimers();
    io.close();
    httpServer.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});

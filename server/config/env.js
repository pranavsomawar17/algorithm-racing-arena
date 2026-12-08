import dotenv from 'dotenv';

dotenv.config();

const parseIntEnv = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const env = {
  port: parseIntEnv(process.env.PORT, 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/algorithm_arena',
  allowInMemoryFallback: process.env.ALLOW_IN_MEMORY_FALLBACK !== 'false',
  useInMemoryDb: process.env.USE_IN_MEMORY_DB === 'true',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || 'codyza_dev_fallback_secret_change_in_prod',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  executionMode: process.env.EXECUTION_MODE || 'subprocess',
  executionTimeoutMs: parseIntEnv(process.env.EXECUTION_TIMEOUT_MS, 2000),
  executionMemoryMb: parseIntEnv(process.env.EXECUTION_MEMORY_MB, 128),
  submissionCooldownMs: parseIntEnv(process.env.SUBMISSION_COOLDOWN_MS, 4000),
  submissionMaxPerMinute: parseIntEnv(process.env.SUBMISSION_MAX_PER_MINUTE, 12),
  adminEmail: process.env.ADMIN_EMAIL || 'admin@codyza.dev',
  adminPassword: process.env.ADMIN_PASSWORD || 'Admin@Codyza2026!',
};

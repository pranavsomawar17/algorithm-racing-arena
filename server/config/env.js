import dotenv from 'dotenv';

dotenv.config();

const DEV_JWT_FALLBACK = 'codyza_dev_fallback_secret_change_in_prod';
const INSECURE_PLACEHOLDER_SECRETS = new Set([
  DEV_JWT_FALLBACK,
  'change_this_to_a_long_random_secret_in_production',
  'codyza_arena_dev_jwt_secret_9834752983475293',
]);

const parseIntEnv = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export function buildEnv(rawEnv = process.env) {
  const nodeEnv = rawEnv.NODE_ENV || 'development';
  const isProduction = nodeEnv === 'production';

  const rawJwtSecret = typeof rawEnv.JWT_SECRET === 'string' ? rawEnv.JWT_SECRET.trim() : '';
  if (isProduction) {
    if (!rawJwtSecret || INSECURE_PLACEHOLDER_SECRETS.has(rawJwtSecret)) {
      throw new Error(
        'JWT_SECRET must be set to a strong non-default secret when NODE_ENV=production.'
      );
    }
  }

  const executionMode =
    rawEnv.EXECUTION_MODE || (isProduction ? 'docker' : 'subprocess');
  const restrictedContainerIsolated = rawEnv.RESTRICTED_CONTAINER_ISOLATED === 'true';

  if (isProduction && executionMode !== 'docker' && !restrictedContainerIsolated) {
    throw new Error(
      'Production code execution requires Docker isolation (EXECUTION_MODE=docker) or running inside a properly restricted container (RESTRICTED_CONTAINER_ISOLATED=true).'
    );
  }

  return {
    port: parseIntEnv(rawEnv.PORT, 5000),
    nodeEnv,
    mongodbUri: rawEnv.MONGODB_URI || 'mongodb://localhost:27017/algorithm_arena',
    allowInMemoryFallback: rawEnv.ALLOW_IN_MEMORY_FALLBACK !== 'false',
    useInMemoryDb: rawEnv.USE_IN_MEMORY_DB === 'true',
    clientUrl: rawEnv.CLIENT_URL || 'http://localhost:5173',
    jwtSecret: rawJwtSecret || DEV_JWT_FALLBACK,
    jwtExpiresIn: rawEnv.JWT_EXPIRES_IN || '7d',
    executionMode,
    restrictedContainerIsolated,
    executionTimeoutMs: parseIntEnv(rawEnv.EXECUTION_TIMEOUT_MS, 2000),
    executionMemoryMb: parseIntEnv(rawEnv.EXECUTION_MEMORY_MB, 128),
    submissionCooldownMs: parseIntEnv(rawEnv.SUBMISSION_COOLDOWN_MS, 4000),
    submissionMaxPerMinute: parseIntEnv(rawEnv.SUBMISSION_MAX_PER_MINUTE, 12),
    adminEmail: rawEnv.ADMIN_EMAIL || 'admin@codyza.dev',
    adminPassword: rawEnv.ADMIN_PASSWORD || 'Admin@Codyza2026!',
  };
}

export const env = buildEnv(process.env);

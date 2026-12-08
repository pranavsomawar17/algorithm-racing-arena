import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;
let dbMode = 'external';

export function getDbMode() {
  return dbMode;
}

export async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  mongoose.set('strictQuery', true);

  if (!env.useInMemoryDb && env.mongodbUri) {
    try {
      await mongoose.connect(env.mongodbUri, {
        serverSelectionTimeoutMS: env.nodeEnv === 'production' ? 10000 : 2500,
      });
      dbMode = 'external';
      console.log(`[DB] Connected to MongoDB: ${env.mongodbUri}`);
      return mongoose.connection;
    } catch (error) {
      if (!env.allowInMemoryFallback || env.nodeEnv === 'production') {
        console.error('[DB] Failed to connect to MongoDB:', error.message);
        throw error;
      }
      console.warn(
        `[DB] External MongoDB unavailable (${error.message}). Falling back to embedded MongoMemoryServer for local development.`
      );
    }
  }

  const { MongoMemoryServer } = await import('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create({
    instance: {
      dbName: 'algorithm_arena',
    },
  });
  const uri = memoryServer.getUri();
  await mongoose.connect(uri);
  dbMode = 'memory-server';
  console.log(`[DB] Connected to embedded MongoMemoryServer: ${uri}`);
  return mongoose.connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

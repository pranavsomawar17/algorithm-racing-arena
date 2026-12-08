import { connectDB, disconnectDB } from '../config/db.js';
import { ensureSeedData } from './seedChallenges.js';

async function run() {
  try {
    await connectDB();
    await ensureSeedData();
    console.log('[Seed] Database seeding complete.');
  } finally {
    await disconnectDB();
  }
}

run().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});

import env from '../config/env.js';
import { connectDB } from '../config/db.js';
import { ensureSeedAdmin } from '../services/adminService.js';
import mongoose from 'mongoose';

async function run() {
  await connectDB(env.mongodbUri);
  const admin = await ensureSeedAdmin();
  console.log(`Seeded admin account: ${admin.email}`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

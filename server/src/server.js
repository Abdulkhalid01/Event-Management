import app from './app.js';
import env from './config/env.js';
import { connectDB } from './config/db.js';
import { ensureSeedAdmin } from './services/adminService.js';

async function startServer() {
  try {
    await connectDB(env.mongodbUri);
    await ensureSeedAdmin();

    app.listen(env.port, () => {
      console.log(`Server running on http://localhost:${env.port} (${env.nodeEnv})`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

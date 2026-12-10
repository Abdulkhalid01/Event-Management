import app from './app.js';
import env from './config/env.js';
import { connectDB } from './config/db.js';
import { ensureSeedAdmin } from './services/adminService.js';

async function startServer() {
  try {
    if (env.nodeEnv === 'production' && env.allowedOrigins.length === 0) {
      console.warn(
        '[CORS] Warning: CLIENT_URL / FRONTEND_URL is not set in production. Browser requests from Vercel will be blocked.'
      );
    }

    await connectDB(env.mongodbUri);
    await ensureSeedAdmin();

    app.listen(env.port, '0.0.0.0', () => {
      console.log(`Server running on http://0.0.0.0:${env.port} (${env.nodeEnv})`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

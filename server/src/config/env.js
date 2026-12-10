import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function parseOrigins(...values) {
  const origins = values
    .flatMap((val) => (val ? String(val).split(',') : []))
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  return [...new Set(origins)];
}

const nodeEnv = process.env.NODE_ENV || 'development';
const configuredOrigins = parseOrigins(
  process.env.CLIENT_URL,
  process.env.FRONTEND_URL,
  process.env.CORS_ORIGINS
);
const allowedOrigins =
  configuredOrigins.length > 0
    ? configuredOrigins
    : nodeEnv !== 'production'
      ? ['http://localhost:5173']
      : [];

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  mongodbUri: process.env.MONGODB_URI?.trim() || '',
  mongodbDbName: process.env.MONGODB_DB_NAME?.trim() || 'event_management_platform',
  jwtSecret: process.env.JWT_SECRET || 'dev_org_jwt_secret_change_in_production_2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  adminJwtSecret: process.env.ADMIN_JWT_SECRET || 'dev_admin_jwt_secret_change_in_production_2026',
  clientUrl: allowedOrigins[0] || '',
  allowedOrigins,
  serverUrl: process.env.SERVER_URL || 'http://localhost:5000',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || '"EventHub Platform" <noreply@eventhub.local>',
  },
  adminSeed: {
    email: process.env.ADMIN_EMAIL || 'admin@eventhub.local',
    password: process.env.ADMIN_PASSWORD || 'Admin@123456',
    name: process.env.ADMIN_NAME || 'Platform Administrator',
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
};

export default env;

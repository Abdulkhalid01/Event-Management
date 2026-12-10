import mongoose from 'mongoose';
import env from './env.js';

function getDatabaseNameFromUri(uri) {
  try {
    const parsed = new URL(uri);
    return parsed.pathname.replace(/^\/+/, '').trim();
  } catch {
    return '';
  }
}

export async function connectDB(uri) {
  const cleanUri = typeof uri === 'string' ? uri.trim() : '';
  if (!cleanUri) {
    throw new Error('MONGODB_URI is not configured. Please set MONGODB_URI in server/.env.');
  }

  try {
    mongoose.set('strictQuery', true);

    const uriDbName = getDatabaseNameFromUri(cleanUri);
    const options = uriDbName ? {} : { dbName: env.mongodbDbName };

    if (!uriDbName) {
      console.warn(
        `[MongoDB] MONGODB_URI did not include a database name; defaulting to "${env.mongodbDbName}" instead of "test".`
      );
    }

    const conn = await mongoose.connect(cleanUri, options);
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    throw error;
  }
}

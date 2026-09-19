import dotenv from 'dotenv';
dotenv.config();

const env = process.env.NODE_ENV || 'development';
const isProduction = env === 'production';

const jwtSecret = process.env.JWT_SECRET || (isProduction ? '' : 'fallback_secret_key_for_dev_only_change_in_prod');

if (isProduction) {
  if (!jwtSecret || jwtSecret === 'fallback_secret_key' || jwtSecret.includes('fallback')) {
    throw new Error('FATAL SECURITY ERROR: JWT_SECRET must be set to a secure, private secret in production.');
  }
  if (jwtSecret.length < 32) {
    throw new Error('FATAL SECURITY ERROR: JWT_SECRET must be at least 32 characters long for production security.');
  }
  if (!process.env.DATABASE_URL) {
    throw new Error('FATAL SECURITY ERROR: DATABASE_URL is required in production.');
  }
} else {
  if (!process.env.JWT_SECRET) {
    console.warn('[SECURITY WARNING] JWT_SECRET is not set in your .env file. Using an insecure fallback for development only.');
  }
  if (!process.env.DATABASE_URL) {
    console.warn('[DATABASE WARNING] DATABASE_URL is not set in your .env file. Database connections will fail.');
  }
}

export const config = {
  port: process.env.PORT ? parseInt(process.env.PORT as string, 10) : 5000,
  dbUrl: process.env.DATABASE_URL || '',
  jwtSecret,
  env,
  corsOrigin: process.env.CORS_ORIGIN || (isProduction ? '' : '*'),
};
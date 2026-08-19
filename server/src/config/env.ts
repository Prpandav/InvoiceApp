import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: process.env.PORT ? parseInt(process.env.PORT as string, 10) : 5000,
  dbUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || 'fallback_secret_key',
  env: process.env.NODE_ENV || 'development',
  corsOrigin: process.env.CORS_ORIGIN || '*',
};

// Fail-safe warning so you don't spend hours debugging a missing .env file
if (!config.dbUrl) {
  console.warn('WARNING: DATABASE_URL is not set in your .env file. Database connections will fail.');
}
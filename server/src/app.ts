// server/src/app.ts
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes';
import businessRoutes from './routes/businessRoutes';
import syncRoutes from './routes/syncRoutes';
import reportRoutes from './routes/reportRoutes';
import { globalErrorHandler } from './middleware/errorHandler';
import { apiLimiter, authLimiter } from './middleware/rateLimiter';
import { logger } from './utils/logger';

const app = express();

// 1. Trust proxy (Crucial for rate limiter if behind a load balancer/cloud host)
app.set('trust proxy', 1);

app.use(cors({
  origin: '*', // Allow all origins for now; adjust as needed for production
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// CRITICAL FIX: Increased limits to 50mb to support large offline batch syncs
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Apply global rate limiting to all routes
app.use(apiLimiter);

// Log incoming requests
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.url}`);
  next();
});

app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'InvoiceApp Backend Live' });
});

// Apply stricter rate limit to auth routes
// NOTE: Your routes are prefixed with /api/v1/. Make sure your mobile app's API client points here!
app.use('/api/v1/auth', authLimiter, authRoutes);
app.use('/api/v1/business', businessRoutes);
app.use('/api/v1/sync', syncRoutes);
app.use('/api/v1/reports', reportRoutes);

// Global Error Handler MUST be the last middleware
app.use(globalErrorHandler);

export default app;
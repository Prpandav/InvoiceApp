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

app.use(cors({
  origin: '*', // Allow all origins for now; adjust as needed for production
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());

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
app.use('/api/v1/auth', authLimiter, authRoutes);
app.use('/api/v1/business', businessRoutes);
app.use('/api/v1/sync', syncRoutes);
app.use('/api/v1/reports', reportRoutes);

// Global Error Handler MUST be the last middleware
app.use(globalErrorHandler);

export default app;
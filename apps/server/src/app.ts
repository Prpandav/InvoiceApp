// server/src/app.ts
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import authRoutes from './routes/authRoutes';
import businessRoutes from './routes/businessRoutes';
import syncRoutes from './routes/syncRoutes';
import reportRoutes from './routes/reportRoutes';
import { globalErrorHandler } from './middleware/errorHandler';
import { apiLimiter, authLimiter, syncLimiter } from './middleware/rateLimiter';
import { logger } from './utils/logger';
import { config } from './config/env';

const app = express();

// 1. Trust proxy (Crucial for rate limiter if behind a load balancer/cloud host)
app.set('trust proxy', 1);

// 2. HTTP Security Headers with Helmet
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // Allows serving invoice logos/assets
}));
app.disable('x-powered-by');

// 3. CORS Configuration
const allowedOrigins: string[] = config.corsOrigin ? config.corsOrigin.split(',').map((o: string) => o.trim()) : [];

app.use(cors({
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    // Allow non-browser requests (e.g. mobile apps React Native/Axios, curl) where origin is undefined
    if (!origin) return callback(null, true);
    if (config.corsOrigin === '*' || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Blocked by CORS security policy'));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Scope large 50mb body limit strictly to batch sync endpoint; keep global limit tight
app.use('/api/v1/sync', express.json({ limit: '50mb' }), express.urlencoded({ extended: true, limit: '50mb' }));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Apply global rate limiting to all routes
app.use(apiLimiter);

// Log incoming requests
app.use((req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.info(`${req.method} ${req.url}`);
  next();
});

app.get('/health', (req: express.Request, res: express.Response) => {
  res.json({ status: 'OK', message: 'InvoiceApp Backend Live' });
});

// Apply specialized rate limiters to sensitive routes
app.use('/api/v1/auth', authLimiter, authRoutes);
app.use('/api/v1/business', businessRoutes);
app.use('/api/v1/sync', syncLimiter, syncRoutes);
app.use('/api/v1/reports', reportRoutes);

// Global Error Handler MUST be the last middleware
app.use(globalErrorHandler);

export default app;
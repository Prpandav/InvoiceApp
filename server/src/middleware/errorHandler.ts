// server/src/middleware/errorHandler.ts
import { Request, Response, NextFunction } from 'express';

export const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  console.error(`[ERROR] ${req.method} ${req.url} >>`, err.message || err);

  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'Internal Server Error';

  res.status(statusCode).json({
    status: 'error',
    statusCode,
    error: message, // CRITICAL FIX: Changed 'message' to 'error' to match all other controllers
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};
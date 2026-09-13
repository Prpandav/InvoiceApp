// server/src/middleware/errorHandler.ts
import { Request, Response, NextFunction } from 'express';
import { config } from '../config/env';

export const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  console.error(`[ERROR] ${req.method} ${req.url} >>`, err.message || err);

  const statusCode = err.statusCode || err.status || 500;
  const isDev = config.env === 'development';

  // In production, never leak internal database errors, query parameters, or unexpected 500 stack traces
  let clientMessage = err.message || 'Internal Server Error';
  if (!isDev && statusCode >= 500) {
    clientMessage = 'An unexpected internal server error occurred. Please try again later.';
  }

  res.status(statusCode).json({
    status: 'error',
    statusCode,
    error: clientMessage,
    ...(isDev && { stack: err.stack }),
  });
};
import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/authService';
import { prisma } from '../config/database';

// Interface for requests that pass through your auth middleware
export interface AuthenticatedRequest extends Request {
  user?: { userId: string; email: string };
}

export const registerUser = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      res.status(400).json({ error: 'Name, email, and password are required' });
      return;
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      res.status(400).json({ error: 'Please provide a valid email address' });
      return;
    }
    if (String(password).length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long' });
      return;
    }

    const result = await authService.registerUser(String(name).trim(), normalizedEmail, String(password));

    res.status(201).json({
      message: 'User registered successfully',
      ...result
    });
  } catch (error: any) {
    if (error?.statusCode && error.statusCode < 500) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    next(error);
  }
};

export const loginUser = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    const result = await authService.loginUser(String(email).trim().toLowerCase(), String(password));

    res.status(200).json({
      message: 'Login successful',
      ...result
    });
  } catch (error: any) {
    if (error?.statusCode && error.statusCode < 500) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    next(error);
  }
};

// Auto-login endpoint for when the mobile/web app is reopened
export const getMe = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const business = await prisma.businessProfile.findFirst({
      where: { userId: user.id }
    });

    res.status(200).json({
      user: { id: user.id, name: user.name, email: user.email },
      business,
    });
  } catch (error) {
    next(error);
  }
};
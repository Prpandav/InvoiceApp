import { Request, Response } from 'express';
import { authService } from '../services/authService';
import { prisma } from '../config/database';

// Interface for requests that pass through your auth middleware
export interface AuthenticatedRequest extends Request {
  user?: { userId: string; email: string };
}

export const registerUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      res.status(400).json({ error: 'Name, email, and password are required' });
      return;
    }

    const result = await authService.registerUser(name, email, password);
    
    res.status(201).json({
      message: 'User registered successfully',
      ...result
    });
  } catch (error: any) {
    console.error('Register Error:', error);
    const status = error.statusCode || 500;
    res.status(status).json({ error: error.message || 'Internal server error' });
  }
};

export const loginUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    const result = await authService.loginUser(email, password);

    res.status(200).json({
      message: 'Login successful',
      ...result
    });
  } catch (error: any) {
    console.error('Login Error:', error);
    const status = error.statusCode || 500;
    res.status(status).json({ error: error.message || 'Internal server error' });
  }
};

// Auto-login endpoint for when the mobile app is reopened
export const getMe = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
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
    console.error('Get Me Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/database';
import { config } from '../config/env';

const JWT_SECRET = config.jwtSecret;

export const authService = {
  registerUser: async (name: string, email: string, password: string) => {
    // 1. Check if user exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw { statusCode: 400, message: 'User with this email already exists' };
    }

    // 2. Hash password and save user
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword },
    });

    // 3. Generate Token
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: '30d',
    });

    return { 
      token, 
      user: { id: user.id, name: user.name, email: user.email }, 
      business: null 
    };
  },

  loginUser: async (email: string, password: string) => {
    // 1. Find user
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw { statusCode: 401, message: 'Invalid email or password' };
    }

    // 2. Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw { statusCode: 401, message: 'Invalid email or password' };
    }

    // 3. Fetch business profile for mobile app routing
    const business = await prisma.businessProfile.findFirst({
      where: { userId: user.id }
    });

    // 4. Generate Token
    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, {
      expiresIn: '30d',
    });

    return {
      token,
      user: { id: user.id, name: user.name, email: user.email },
      business,
    };
  }
};
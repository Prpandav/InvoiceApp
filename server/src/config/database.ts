import { PrismaClient } from '@prisma/client';

// Prevent multiple instances of Prisma Client in development
declare global {
  var prisma: PrismaClient | undefined;
}

export const prisma = global.prisma || new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

if (process.env.NODE_ENV !== 'production') {
  global.prisma = prisma;
}

// CRITICAL FIX: Teach JSON.stringify how to handle BigInts
// This prevents Express res.json() from crashing when sending prices/balances to mobile
(BigInt.prototype as any).toJSON = function () {
  return Number(this);
};
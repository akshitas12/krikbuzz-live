import { prisma } from './lib/prisma.js';

try {
  await prisma.$queryRaw`SELECT 1`;
  console.log('Database connected');
} catch (error) {
  console.error('Database connection failed:', error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
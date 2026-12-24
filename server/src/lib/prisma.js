import { PrismaPg } from '@prisma/adapter-pg';
import pkg from '../generated/prisma/index.js';

const { PrismaClient } = pkg;
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

export const prisma = new PrismaClient({ adapter });
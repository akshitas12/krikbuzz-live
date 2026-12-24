import bcrypt from 'bcrypt';
import { prisma } from './lib/prisma.js';

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

if (!email || !password || password.length < 12) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters) in .env');
  process.exit(1);
}

const passwordHash = await bcrypt.hash(password, 12);

await prisma.user.upsert({
  where: { email },
  update: { passwordHash, role: 'ADMIN' },
  create: { email, passwordHash, name: 'Admin', role: 'ADMIN' },
});

console.log('Admin account is ready');
await prisma.$disconnect();
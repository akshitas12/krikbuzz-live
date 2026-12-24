if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be set in .env (at least 32 characters)');
}

export const JWT_SECRET = process.env.JWT_SECRET;

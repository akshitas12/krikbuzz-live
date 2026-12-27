import { Redis } from 'ioredis';

// Redis is optional: without it the app runs as a single server. Tests never use it.
export const redisUrl = process.env.NODE_ENV === 'test' ? '' : process.env.REDIS_URL || '';

export function createRedis(options) {
  const client = new Redis(redisUrl, options);
  let lastError = '';
  client.on('error', (error) => {
    if (error.message !== lastError) console.error('Redis error:', error.message);
    lastError = error.message;
  });
  client.on('ready', () => { lastError = ''; });
  return client;
}

// For sending commands. It fails fast when Redis is down, so we can fall back.
export const redis = redisUrl ? createRedis({ maxRetriesPerRequest: 1, commandTimeout: 2000 }) : null;
import { redis } from '../lib/redis.js';

const WINDOW_MS = 10000;
const MAX_MESSAGES = 5;
const recent = new Map(); // userId -> times of recent messages

// Runs inside Redis as one step, so two servers cannot both allow the last message
const SCRIPT = `
redis.call('ZREMRANGEBYSCORE', KEYS[1], 0, ARGV[1] - ARGV[2])
if redis.call('ZCARD', KEYS[1]) >= tonumber(ARGV[3]) then return 0 end
redis.call('ZADD', KEYS[1], ARGV[1], ARGV[4])
redis.call('PEXPIRE', KEYS[1], ARGV[2])
return 1`;

function allowHere(userId, now) {
  const times = (recent.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);
  const allowed = times.length < MAX_MESSAGES;
  recent.set(userId, allowed ? [...times, now] : times);
  return allowed;
}

async function allow(userId) {
  const now = Date.now();
  if (!redis) return allowHere(userId, now);
  try {
    const id = `${now}-${Math.random()}`;
    return (await redis.eval(SCRIPT, 1, `chat:${userId}`, now, WINDOW_MS, MAX_MESSAGES, id)) === 1;
  } catch {
    return allowHere(userId, now); // Redis is down: limit on this server only
  }
}

export async function chatLimit(req, res, next) {
  if (await allow(req.user.id)) return next();
  res.status(429).json({
    error: { code: 'TOO_FAST', message: 'Slow down: 5 messages in 10 seconds is the limit' },
  });
}
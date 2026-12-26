const WINDOW_MS = 10000;
const MAX_MESSAGES = 5;
const recent = new Map(); // userId -> times of recent messages

// Phase 11 moves these counts to Redis so all servers share them
export function chatLimit(req, res, next) {
  const now = Date.now();
  const times = (recent.get(req.user.id) ?? []).filter((t) => now - t < WINDOW_MS);

  if (times.length >= MAX_MESSAGES) {
    recent.set(req.user.id, times);
    return res.status(429).json({
      error: { code: 'TOO_FAST', message: 'Slow down: 5 messages in 10 seconds is the limit' },
    });
  }

  recent.set(req.user.id, [...times, now]);
  next();
}
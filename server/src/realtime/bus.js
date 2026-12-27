// Carries new balls, chat and reactions to the WebSocket hub.
// With REDIS_URL set, every server instance receives what any instance publishes.
import { EventEmitter } from 'node:events';
import { createRedis, redis } from '../lib/redis.js';

const CHANNEL = 'krikbuzz';
const local = new EventEmitter();

if (redis) {
  // A connection that is listening cannot send commands, so it needs its own
  const subscriber = createRedis();
  subscriber.subscribe(CHANNEL)
    .then(() => console.log('Redis connected: sharing live updates between servers'))
    .catch((error) => console.error('Redis subscribe failed:', error.message));
  subscriber.on('message', (channel, raw) => {
    const { kind, data } = JSON.parse(raw);
    local.emit(kind, data);
  });
}

function publish(kind, data) {
  if (!redis) return local.emit(kind, data);
  // If Redis fails, fans on this server still get the update
  redis.publish(CHANNEL, JSON.stringify({ kind, data })).catch(() => local.emit(kind, data));
}

export const publishBall = (ball) => publish('ball', ball);
export const onBall = (handler) => local.on('ball', handler);
export const offBall = (handler) => local.off('ball', handler);

export const publishEvent = (event) => publish('event', event);
export const onEvent = (handler) => local.on('event', handler);
export const offEvent = (handler) => local.off('event', handler);
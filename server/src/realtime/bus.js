// Carries new balls, chat and reactions to the WebSocket hub.
// Phase 11 swaps the inside of this file for Redis Pub/Sub.
import { EventEmitter } from 'node:events';

const bus = new EventEmitter();

export const publishBall = (ball) => bus.emit('ball', ball);
export const onBall = (handler) => bus.on('ball', handler);
export const offBall = (handler) => bus.off('ball', handler);

export const publishEvent = (event) => bus.emit('event', event);
export const onEvent = (handler) => bus.on('event', handler);
export const offEvent = (handler) => bus.off('event', handler);
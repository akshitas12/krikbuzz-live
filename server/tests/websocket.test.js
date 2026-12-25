import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import app from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { attachHub } from '../src/realtime/hub.js';
import { ensureMatch, playNextBall } from '../src/simulator/store.js';

const id = `ws-test-${Date.now()}`;
let server;
let wss;

const play = async (count) => {
  for (let i = 0; i < count; i += 1) await playNextBall(id, { force: true });
};

// Connects and collects ball numbers until the one we expect arrives
function collect(since, until, onSynced) {
  return new Promise((resolve, reject) => {
    const url = `ws://localhost:${server.address().port}/ws?matchId=${id}&since=${since}`;
    const socket = new WebSocket(url);
    const seqs = [];
    socket.on('message', (raw) => {
      const message = JSON.parse(raw);
      if (message.type === 'sync_complete') onSynced?.();
      if (message.type !== 'ball') return;
      seqs.push(message.seq);
      if (message.seq >= until) {
        socket.close();
        resolve(seqs);
      }
    });
    socket.on('error', reject);
  });
}

beforeAll(async () => {
  await ensureMatch(id, 'WebSocket test');
  await play(5);
  server = app.listen(0);
  wss = attachHub(server);
});

afterAll(async () => {
  wss.close();
  server.close();
  await prisma.match.delete({ where: { id } });
  await prisma.$disconnect();
});

describe('websocket delivery', () => {
  it('replays missed balls in order', async () => {
    expect(await collect(2, 5)).toEqual([3, 4, 5]);
  });

  it('continues with live balls after the replay', async () => {
    let playing;
    const seqs = await collect(3, 8, () => { playing = play(3); });
    await playing;
    expect(seqs).toEqual([4, 5, 6, 7, 8]);
  });

  it('has no gaps or repeats when balls arrive during replay', async () => {
    const received = collect(0, 14);
    await play(6);
    expect(await received).toEqual(Array.from({ length: 14 }, (_, i) => i + 1));
  });
});
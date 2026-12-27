import { setViewerCounter } from './viewers.js';
import { WebSocketServer } from 'ws';
import { prisma } from '../lib/prisma.js';
import { formatBall } from '../simulator/format.js';
import { offBall, offEvent, onBall, onEvent } from './bus.js';

const PAGE_SIZE = 500;
const MAX_UNSENT_BYTES = 1_000_000;

export function attachHub(server) {
  const rooms = new Map(); // matchId -> Set of clients

  const wss = new WebSocketServer({
    server,
    path: '/ws',
    maxPayload: 1024,
    // Only our own websites may connect from a browser
verifyClient: ({ origin }) =>
  !origin || [process.env.CLIENT_ORIGIN, process.env.RENDER_EXTERNAL_URL].includes(origin),
  });

  function send(client, data) {
    if (client.socket.readyState === client.socket.OPEN) {
      client.socket.send(JSON.stringify(data));
    }
  }

  // Sends the ball only if it is the next one. Returns false when there is a gap.
  function deliver(client, ball) {
    if (ball.seq <= client.lastSent) return true; // already sent
    if (ball.seq !== client.lastSent + 1) return false;
    send(client, ball);
    client.lastSent = ball.seq;
    return true;
  }

  // Replays from the database, then sends whatever arrived in the meantime
  async function catchUp(client) {
    client.syncing = true;
    let again = true;

    while (again) {
      const rows = await prisma.ball.findMany({
        where: { matchId: client.matchId, seq: { gt: client.lastSent } },
        orderBy: { seq: 'asc' },
        take: PAGE_SIZE,
      });
      rows.forEach((row) => deliver(client, formatBall(row)));

      again = rows.length === PAGE_SIZE;
      const waiting = client.pending.splice(0).sort((a, b) => a.seq - b.seq);
      for (const ball of waiting) {
        if (!deliver(client, ball)) again = true;
      }
    }

    client.syncing = false; // no await since the last check, so nothing slips through
  }

  function fail(client, error) {
    console.error('WebSocket sync error:', error.message);
    client.socket.close(1011, 'Sync failed');
  }

  function handleBall(ball) {
    for (const client of rooms.get(ball.matchId) ?? []) {
      if (client.syncing) {
        client.pending.push(ball);
      } else if (client.socket.bufferedAmount > MAX_UNSENT_BYTES) {
        client.socket.terminate(); // too slow; it can reconnect and replay
      } else if (!deliver(client, ball)) {
        client.pending.push(ball);
        catchUp(client).catch((error) => fail(client, error));
      }
    }
  }

    // Chat and reactions have no sequence number, so they are sent straight away
  function handleEvent(event) {
    for (const client of rooms.get(event.matchId) ?? []) send(client, event);
  }

    setViewerCounter((matchId) => rooms.get(matchId)?.size ?? 0);
  onBall(handleBall);
  onEvent(handleEvent);

  wss.on('connection', async (socket, req) => {
    socket.isAlive = true;
    socket.on('pong', () => { socket.isAlive = true; });
    socket.on('error', () => socket.terminate());

    const params = new URL(req.url, 'http://localhost').searchParams;
    const matchId = params.get('matchId');
    const since = Number(params.get('since') ?? 0);

    if (!matchId || !Number.isSafeInteger(since) || since < 0 || since > 2147483647) {
      socket.close(1008, 'Bad matchId or since');
      return;
    }

    // Join the room first, in buffering state, so no live ball is missed
    const client = { socket, matchId, lastSent: since, syncing: true, pending: [] };
    if (!rooms.has(matchId)) rooms.set(matchId, new Set());
    rooms.get(matchId).add(client);

    socket.on('close', () => {
      rooms.get(matchId)?.delete(client);
      if (rooms.get(matchId)?.size === 0) rooms.delete(matchId);
    });

    try {
      const match = await prisma.match.findUnique({ where: { id: matchId } });
      if (!match) {
        socket.close(1008, 'Match not found');
        return;
      }
      await catchUp(client);
      send(client, { type: 'sync_complete', lastSeq: client.lastSent });
    } catch (error) {
      fail(client, error);
    }
  });

  // Drop connections that stopped answering
  const heartbeat = setInterval(() => {
    for (const socket of wss.clients) {
      if (!socket.isAlive) {
        socket.terminate();
        continue;
      }
      socket.isAlive = false;
      socket.ping();
    }
  }, 30000);

  wss.on('close', () => {
    clearInterval(heartbeat);
    offBall(handleBall);
    offEvent(handleEvent);
  });

  return wss;
}
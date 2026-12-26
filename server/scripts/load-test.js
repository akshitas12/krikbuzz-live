// Connects many fans to a server and checks that each one gets every ball.
// Run: node scripts/load-test.js https://your-server.onrender.com
import WebSocket from 'ws';

const BASE = (process.argv[2] || 'http://localhost:4000').replace(/\/$/, '');
const WS_BASE = BASE.replace(/^http/, 'ws');
const CLIENTS = 50;
const DURATION_MS = 60_000;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Opens one fan connection; resolves once the replay has finished
function connect(since, onBall) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(`${WS_BASE}/ws?matchId=demo&since=${since}`);
    const timer = setTimeout(() => reject(new Error('Connection timed out')), 30_000);
    socket.on('error', reject);
    socket.on('message', (raw) => {
      const message = JSON.parse(raw);
      if (message.type === 'ball') onBall(message.seq, performance.now());
      if (message.type === 'sync_complete') {
        clearTimeout(timer);
        resolve({ socket, syncedAt: message.lastSeq });
      }
    });
  });
}

// True when the list is exactly from, from + 1, ... with nothing missing or repeated
const inOrder = (seqs, from) => seqs.every((seq, i) => seq === from + i);

console.log(`Testing ${BASE} (waking a sleeping server can take a minute)`);
const state = await (await fetch(`${BASE}/api/matches/demo/state`, { signal: AbortSignal.timeout(90_000) })).json();

const fans = Array.from({ length: CLIENTS }, () => ({ seqs: [], times: new Map() }));
const results = await Promise.allSettled(
  fans.map(async (fan) => {
    Object.assign(fan, await connect(state.lastSeq, (seq, at) => {
      fan.seqs.push(seq);
      fan.times.set(seq, at);
    }));
  }),
);
const connected = fans.filter((fan) => fan.socket);
console.log(`Connected ${connected.length}/${CLIENTS} clients`);
if (connected.length < CLIENTS) {
  console.log(results.find((r) => r.status === 'rejected')?.reason.message);
  process.exit(1);
}
const startSeq = Math.max(...fans.map((fan) => fan.syncedAt));

// One extra fan drops for 10 seconds and then asks for what it missed
const rejoiner = [];
const first = await connect(startSeq, (seq) => rejoiner.push(seq));
console.log(`Watching for ${DURATION_MS / 1000} seconds...`);
await wait(15_000);
first.socket.terminate();
await wait(10_000);
const lastSeen = rejoiner.at(-1) ?? startSeq;
const second = await connect(lastSeen, (seq) => rejoiner.push(seq));
await wait(DURATION_MS - 25_000);

const endSeq = Math.max(...fans.map((fan) => fan.seqs.at(-1) ?? 0));
await wait(2000); // give slow clients time to receive the last ball
[second, ...fans].forEach((c) => c.socket.close());

const total = endSeq - startSeq;
const complete = fans.filter((fan) => {
  const got = fan.seqs.filter((seq) => seq > startSeq && seq <= endSeq);
  return got.length === total && inOrder(got, startSeq + 1);
}).length;

// Spread = time between the first and the last client receiving the same ball
const spreads = [];
for (let seq = startSeq + 1; seq <= endSeq; seq += 1) {
  const times = fans.map((fan) => fan.times.get(seq)).filter(Boolean);
  if (times.length) spreads.push(Math.max(...times) - Math.min(...times));
}
spreads.sort((a, b) => a - b);
const worst = spreads.at(-1) ?? 0;
const typical = spreads[Math.floor(spreads.length / 2)] ?? 0;

const replayed = rejoiner.filter((seq) => seq > lastSeen && seq <= endSeq);
const recovered = replayed.length === endSeq - lastSeen && inOrder(replayed, lastSeen + 1);

console.log(`Balls during test: ${total}`);
console.log(`Clients with every ball in order: ${complete}/${CLIENTS}`);
console.log(`Spread between clients: typical ${typical.toFixed(0)} ms, worst ${worst.toFixed(0)} ms`);
console.log(`Reconnected client recovered everything: ${recovered ? 'yes' : 'NO'}`);

const passed = total > 0 && complete === CLIENTS && worst < 1000 && recovered;
console.log(passed ? 'PASS' : 'FAIL');
process.exit(passed ? 0 : 1);
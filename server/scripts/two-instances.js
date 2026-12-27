// Shows that two servers both deliver every ball, whichever one created it.
// Start servers on ports 4000 and 4001, then run: node scripts/two-instances.js
import WebSocket from 'ws';

const SERVERS = ['http://localhost:4000', 'http://localhost:4001'];
const SECONDS = 20;

const state = await (await fetch(`${SERVERS[0]}/api/matches/demo/state`)).json();

const clients = SERVERS.map((server) => {
  const seqs = [];
  const socket = new WebSocket(`${server.replace('http', 'ws')}/ws?matchId=demo&since=${state.lastSeq}`);
  socket.on('message', (raw) => {
    const message = JSON.parse(raw);
    if (message.type === 'ball') seqs.push(message.seq);
  });
  socket.on('error', () => console.log(`Cannot connect to ${server}. Is it running?`));
  return { server, seqs, socket };
});

console.log(`Listening to both servers for ${SECONDS} seconds...`);
await new Promise((resolve) => setTimeout(resolve, SECONDS * 1000));

for (const { server, seqs, socket } of clients) {
  socket.close();
  console.log(`${server}: ${seqs.length} balls, seq ${seqs[0] ?? '-'} to ${seqs.at(-1) ?? '-'}`);
}

// The last ball may still be on its way to one server, so compare what both should have
const [a, b] = clients.map((c) => c.seqs);
const shared = Math.min(a.length, b.length);
const same = shared > 0 && Math.abs(a.length - b.length) <= 1
  && a.slice(0, shared).every((seq, i) => seq === b[i] && seq === state.lastSeq + 1 + i);
console.log(same ? 'PASS: both servers delivered the same balls in order' : 'FAIL');
process.exit(same ? 0 : 1);
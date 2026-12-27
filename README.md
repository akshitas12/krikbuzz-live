# Krikbuzz Live

**Every Ball. Every Fan. Every Moment.**

A mobile-first, real-time cricket match centre with ball-by-ball updates, over predictions, fan chat and an AI match assistant.

> **All match data is simulated.** The teams and players are invented.

- **Live app:** https://krikbuzz-api-xwov.onrender.com (website, API and WebSocket)
- Health check: https://krikbuzz-api-xwov.onrender.com/api/health
- Second copy of the website: https://krikbuzz-live-eight-blue.vercel.app

**The free server sleeps when idle. Allow about a minute for the first load.**

## For evaluators
| What to check | Where |
|---|---|
| Replay after reconnect | `server/src/realtime/hub.js` |
| Redis across 2 instances | `server/src/realtime/bus.js`, `server/scripts/two-instances.js` |
| AI guardrails | `server/src/ai/` |
| 50-client test | `server/scripts/load-test.js` |
| API contract tests | `server/tests/contract.test.js` |

## Features
- Live scoreboard, ball-by-ball feed and scorecard
- WebSocket updates that replay missed balls after a reconnect
- Over predictions with a leaderboard
- Fan chat with rate limiting and moderation, plus reactions
- AI commentary, "Ask Krikbuzz" (typed or spoken) and innings summaries
- Sign up and log in, with fan and admin roles checked on the server
- Installable app with an offline scorecard
- Push notifications for wickets

## Tech stack
| Part | Used |
|---|---|
| Client | React, Vite, Tailwind CSS, React Router, Axios |
| Server | Node.js 22, Express, `ws` |
| Database | PostgreSQL (Neon) with Prisma 7 |
| AI | Google Gemini |
| Scaling | Redis Pub/Sub (Upstash) |
| Tests | Vitest, Supertest, custom load test |
| Hosting | Render (app), Vercel (second copy of the website) |

## Run two servers
With `REDIS_URL` set, start the server twice on ports 4000 and 4001 (set `PORT` for the second), then run `node scripts/two-instances.js`.

## Run locally
You need Node 22 and a PostgreSQL database.

### Server
```bash
cd server
npm ci
```
Create `server/.env` (never commit it):
```
PORT=4000
CLIENT_ORIGIN=http://localhost:5173
DATABASE_URL=your database address
JWT_SECRET=at least 32 random characters
ADMIN_EMAIL=your admin email
ADMIN_PASSWORD=at least 12 characters
GEMINI_API_KEY=your key
GEMINI_MODEL=gemini-3.5-flash-lite
REDIS_URL=optional, needed to run more than one server
VAPID_PUBLIC_KEY=optional, for wicket alerts
VAPID_PRIVATE_KEY=optional, for wicket alerts
VAPID_SUBJECT=mailto:you@example.com
```
Then:
```bash
npx prisma migrate deploy
npx prisma generate
node --env-file=.env src/seed-admin.js
npm run dev
```

### Client
```bash
cd client
npm ci
```
Create `client/.env` containing `VITE_API_URL=http://localhost:4000`, then run `npm run dev`.

## Testing
From `server`:
```bash
npm test
node scripts/load-test.js https://your-server-address
```
Tests use the database in `DATABASE_URL` and remove their test matches and users afterwards.

The load test connects 50 clients and passes if each one gets every ball in order, the gap between the first and last client is under 1 second, and a reconnecting client recovers what it missed. It does not measure the delay from the server to a phone.

## Documentation
- [Architecture](docs/ARCHITECTURE.md)
- [API contract](docs/API_CONTRACT.md)

## Known limitations
- The simulator pauses while the free server sleeps and resumes from the saved ball.
- Each ball gets a template line at once. AI rewrites lines at the end of an over, only while someone is watching and within a daily cap.
- With several servers, AI commentary runs only if the server that created the ball has a viewer.
- If the AI is unavailable, chat moderation relies on a word filter.
- Offline mode shows the last saved score; chat, predictions and questions need internet.
- Voice input depends on the browser's speech recognition.
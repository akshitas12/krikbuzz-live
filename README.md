# Krikbuzz Live

**Every Ball. Every Fan. Every Moment.**

A mobile-first, real-time cricket match centre with ball-by-ball updates, over predictions, fan chat and an AI match assistant.

> **All match data is simulated.** The teams and players are invented.

- **Live app:** https://krikbuzz-api-xwov.onrender.com (website, API and WebSocket)
- Health check: https://krikbuzz-api-xwov.onrender.com/api/health
- Second copy of the website: https://krikbuzz-live-eight-blue.vercel.app

**The free server sleeps when idle. Allow about a minute for the first load.**

## Test logins
Demo accounts for evaluation only.

| Role | Email | Password |
|---|---|---|
| Fan | judge.fan@example.com | KrikJudge-Fan-2026 |
| Admin | judge.admin@example.com | KrikJudge-Admin-2026 |

## For evaluators
| What to check | Where |
|---|---|
| Replay after reconnect | `server/src/realtime/hub.js` |
| Redis across 2 instances | `server/src/realtime/bus.js`, `server/scripts/two-instances.js` |
| AI guardrails | `server/src/ai/` |
| 50-client test | `server/scripts/load-test.js` |
| API contract tests | `server/tests/contract.test.js` |

## Feature status
| Feature | Status |
|---|---|
| M1 Sign up, log in, fan and admin roles checked on the server | Done |
| M2 Sequenced ball feed, scoreboard and scorecard | Done |
| M3 WebSocket updates with replay after reconnect | Done |
| M4 Over predictions and leaderboard | Done |
| M5 Chat, rate limit, AI moderation with backup filter | Done |
| M6a Commentary for every ball | Partial: template line at once, AI rewrite for some overs |
| M6b Ask the match | Done |
| M7 Mobile layout, loading, empty and error states, accessibility basics | Done, no full accessibility audit |
| G1 Two instances with Redis Pub/Sub | Done, tested with two local servers; the live site runs one |
| G2 Innings summary with 3 highlights | Done, automatic text if AI is unavailable |
| Bonus: wicket push notifications | Done |
| Bonus: offline scorecard (installable app) | Done |
| Bonus: voice "Ask the match" | Done, needs browser speech recognition |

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
GEMINI_MODEL=gemini-3.1-flash-lite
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
node scripts/load-test.js https://krikbuzz-api-xwov.onrender.com
```
Tests use the database in `DATABASE_URL` and remove their test matches and users afterwards.

The load test connects 50 clients and passes if each one gets every ball in order, the gap between the first and last client is under 1 second, and a reconnecting client recovers what it missed. It does not measure the delay from the server to a phone.

## Documentation
- [Architecture](ARCHITECTURE.md)
- [API contract](docs/API_CONTRACT.md)

## Known limitations
- The simulator pauses while the free server sleeps and resumes from the saved ball.
- Each ball gets a template line at once. AI rewrites lines at the end of an over, only while someone is watching and within a daily cap.
- With several servers, AI commentary runs only if the server that created the ball has a viewer.
- If the AI is unavailable, chat moderation relies on a word and phrase filter.
- Offline mode shows the last saved score; chat, predictions and questions need internet.
- Voice input depends on the browser's speech recognition.

## AI usage log
| Tool | Used for |
|---|---|
| Claude (Anthropic) | Planning, most of the application code and tests, debugging, and drafts of these documents |
| My own work | Creating the project step by step, running commands and tests, setting up the database, keys and hosting, testing on the live site and reporting faults |
| Google Gemini (inside the app) | Commentary, reading questions, innings summaries and chat moderation |
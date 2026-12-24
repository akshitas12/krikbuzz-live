# Architecture

## 1. System view
```
 React client ──HTTPS (REST)──┐        ┌── Gemini API
      │                       ▼        │
      └──WSS /ws──────►  API instance(s) ──► PostgreSQL (source of truth)
                          │  REST, ws hub,   ▲
                          │  simulator       │
                          └──► Redis: Pub/Sub, locks, rate limits, job queue
                                             │
                                       AI worker (BullMQ)
```
- REST carries commands and history. WebSocket only pushes events, server to client.
- Rule: commit to PostgreSQL first, publish second.

## 2. Folder structure (target)
```
krikbuzz-live/
├── client/src/
│   ├── api/            Axios instance and calls
│   ├── realtime/       socket hook: lastSeq, reconnect, gap detection
│   ├── components/     ui/, layout/, match/, predict/, fanzone/
│   ├── pages/          one file per page
│   ├── context/        auth, match state
│   └── styles/         colour tokens
├── server/
│   ├── prisma/         schema, migrations, seed
│   ├── src/
│   │   ├── config/     environment validation
│   │   ├── routes/     URL to handler
│   │   ├── controllers/ request and response only
│   │   ├── services/   business logic and transactions
│   │   ├── engine/     pure scoring functions (no I/O)
│   │   ├── simulator/  outcome generator, tick loop, leader lock
│   │   ├── realtime/   ws hub, rooms, replay, Redis bus
│   │   ├── ai/         Gemini client, commentary, ask, moderation, summary
│   │   ├── jobs/       BullMQ queues and workers
│   │   ├── middleware/ auth, role, validation, rate limit, errors
│   │   └── app.js, server.js
│   └── tests/
├── docs/
├── loadtest/
└── docker-compose.yml
```

## 3. Data model
`Match` is the permanent channel (`demo`). Each simulated play-through is a `Game`.

| Table | Key fields | Relations and constraints |
|---|---|---|
| User | email, passwordHash, name, role (FAN or ADMIN) | email unique |
| Team, Player | name, team, batting and bowling profile | Team 1-N Player |
| Match | id, lastSeq, status | 1-N Game |
| Game | matchId, gameNo, teams, result | 1-N Innings |
| Innings | gameId, number, runs, wickets, legalBalls, target | unique (gameId, number) |
| Ball | matchId, seq, inningsId, over, ballInOver, striker, nonStriker, bowler, batterRuns, extraType, extraRuns, isLegal, wicketType, dismissedId, commentary, commentarySource | unique (matchId, seq) |
| Prediction | userId, inningsId, over, bucket, points | unique (userId, inningsId, over) |
| ChatMessage | userId, matchId, text, moderationStatus | N-1 User, Match |
| ModerationLog | userId, text, reason, source | rejected messages |
| Reaction | userId, matchId, ballSeq, type | unique (userId, ballSeq, type) |
| InningsSummary | inningsId, facts (JSON), text | 1-1 Innings |
| UserAchievement | userId, badge | unique (userId, badge) |
| Notification | matchId, type, payload | |

Innings totals are a cache updated in the same transaction as the ball. They can always be rebuilt from `Ball`. The leaderboard is a query over scored predictions.

## 4. Simulator
1. One instance holds a Redis lock `sim:demo` (with expiry and renewal).
2. Every 2.5 s: load state, generate an outcome, apply the scoring engine.
3. One transaction: lock the Match row, `lastSeq + 1`, insert Ball, update Innings.
4. Publish to Redis.

A restart reads state from the database, so nothing resets. If two instances ever believe they lead, the row lock and unique (matchId, seq) stop duplicate sequence numbers; the loser rolls back. Innings and games roll over automatically, and `seq` keeps increasing.

## 5. Scoring rules
- Only legal balls advance the over. Overs are stored as an integer count of legal balls.
- Wide and no-ball: not legal, at least 1 extra.
- Byes and leg-byes: team runs, not batter or bowler runs.
- Bowler concedes: batter runs + wide runs + no-ball penalty.
- Free hit after a no-ball (limited-overs rule): only run out among our simulated dismissals.
- Strike changes on odd runs run, and at the end of an over.

## 6. Real time and replay
On connect to `/ws?matchId&since`:
1. Join the room in `buffering` state.
2. Read balls with `seq > since` from PostgreSQL, send in order.
3. Flush buffered live balls, skipping any seq already sent.
4. Switch to `live`.

If an instance sees a jump in seq from Redis (Pub/Sub can drop messages), it backfills from PostgreSQL before sending. The client also ignores duplicates and reconnects from its last seq on a gap. Slow clients are disconnected when their send buffer passes a limit, then catch up by replay.

## 7. Predictions
- Only the next unstarted over is open.
- The first delivery of an over closes it, inside the ball transaction. Prediction writes lock the same Match row, so a request cannot slip in during that moment.
- Exact bucket 10, adjacent 3, otherwise 0. Over runs include extras.
- An over cut short by the end of an innings is void.
- Scoring only updates rows where points is null, so a repeated job cannot double-score.

## 8. AI services
| Service | Design | Fallback |
|---|---|---|
| Commentary | one call per over, returns a line per ball, only while fans are connected | template from ball data |
| Ask | question to intent, fixed database query, answer built from result | refusal for unsupported intents |
| Moderation | local word filter, then Gemini with 2 s timeout, before save and broadcast | local filter only, message flagged for review |
| Innings summary | facts computed in SQL, Gemini only words them | facts as a template |

The model never writes SQL and never calculates. Numbers in AI text are checked against the supplied facts. User text is treated as data, not instructions.

## 9. Security
bcrypt hashing; short-lived JWT; role read on the server, never from signup input; admin seeded by script; input validation on every route; CORS and WebSocket Origin allow-list; rate limits on auth, chat and ask; Helmet headers; message and payload size limits; secrets only in `.env`; no passwords or tokens in logs.

## 10. Scaling (hypotheses until load tested)
At 100,000 fans the likely first limits are WebSocket fan-out per instance (memory, open sockets, serialisation) and reconnect storms hitting PostgreSQL. Responses: more gateway instances separate from the API, serialise each event once, keep recent balls in Redis for replay, jittered reconnect backoff.
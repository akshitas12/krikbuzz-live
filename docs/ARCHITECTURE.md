# Architecture

```
Browser (React on Vercel)
   |  REST (HTTPS)          WebSocket (WSS)
   v                              ^
Node server (Express + ws, on Render)
   |  routes -> database          |
   |  simulator -> save ball -> event bus -> hub
   |                         \-> AI jobs (Gemini)
   v
PostgreSQL (Neon)
```

## Life of a ball
1. Every 2.5 seconds the simulator asks for the next ball.
2. A database transaction locks the match row, applies the scoring rules and saves the ball with the next sequence number.
3. In the same transaction, a finished over scores its predictions.
4. Only after saving, the ball is published through Redis Pub/Sub to the WebSocket hub of every server.
5. AI work then runs in the background, so it never delays the score.

## Running more than one server
- Each server keeps its own WebSocket connections and subscribes to one Redis channel.
- All servers run the simulator; the database lock and minimum gap let only one create each ball.
- The chat limit is counted in Redis, so it holds across servers.
- Without `REDIS_URL`, or if publishing fails, a server still updates its own fans.

## One address
On Render the Node server also serves the built website, so pages, API and WebSocket share one address.

## Offline and alerts
A service worker saves the website and latest score. On a wicket, the server that created the ball sends a Web Push message to subscribers.

## Folders (server/src)
| Folder | Job |
|---|---|
| `engine` | Scoring, scorecard and prediction rules, with no database code |
| `simulator` | Creates, saves and formats balls |
| `realtime` | Event bus, WebSocket hub, viewer count |
| `routes` | REST endpoints |
| `services` | Settling predictions, leaderboard, reactions |
| `ai` | Gemini client, commentary, questions, summaries, moderation |
| `middleware` | Login checks and chat rate limit |

## Data
| Table | Holds |
|---|---|
| User | Email, password hash, role |
| Match, Game, Innings | Match state and progress |
| Ball | Every delivery, with a unique sequence number per match |
| Prediction | One per fan, per innings, per over |
| ChatMessage, ModerationLog, Reaction | Fan activity |
| InningsSummary | Figures and text for a finished innings |
| PushSubscription | Browsers that asked for wicket alerts |

Teams and players are fixed lists in the code.

## Key decisions
- **Plain WebSocket (`ws`)**: the required `/ws?matchId=&since=` address is a plain WebSocket.
- **One writer at a time**: a row lock, a unique sequence number and a minimum gap between balls stop duplicates.
- **Save before sending**: a client can never see a ball that is not in the database.
- **AI never calculates**: all numbers come from our code and database.
- **Predictions**: the over locks when it starts. Exact range scores 10, the neighbouring range 3. The database allows one prediction per fan per over. The first over of an innings cannot be predicted.

## Security
- Passwords are hashed with bcrypt; login tokens expire after one day.
- Roles are read from the database, never from the signup request.
- Failed login attempts and questions are rate limited; chat allows 5 messages in 10 seconds.
- Only the website's address may connect from a browser.
- Secrets are kept in environment variables.
# API contract

Protected endpoints need `Authorization: Bearer <token>`.

| Method and path | Login | Body | Returns |
|---|---|---|---|
| GET `/api/health` | no | | `{ "status": "ok" }` |
| POST `/api/auth/signup` | no | `email`, `password`, `name` | `{ token, user }` |
| POST `/api/auth/login` | no | `email`, `password` | `{ token, user }` |
| GET `/api/me` | yes | | `{ user }` |
| GET `/api/matches` | no | | `{ matches }` |
| GET `/api/matches/:id/state` | no | | current score and recent balls |
| GET `/api/matches/:id/scorecard` | no | | batting and bowling by innings |
| GET `/api/matches/:id/balls?since=<seq>` | no | | `{ balls }` after `seq`, oldest first |
| POST `/api/matches/:id/predictions` | yes | `innings`, `over`, `bucket` | the prediction |
| GET `/api/matches/:id/predictions` | yes | | open over and your history |
| GET `/api/matches/:id/leaderboard` | optional | | `{ leaderboard, me }` |
| GET `/api/matches/:id/chat` | no | | `{ messages }` |
| POST `/api/matches/:id/chat` | yes | `text` | `{ message }`, 422 if abusive, 429 if too fast |
| GET `/api/matches/:id/reactions` | no | | fan pulse |
| POST `/api/matches/:id/reactions` | yes | `type` | adds a reaction |
| POST `/api/matches/:id/ask` | yes | `question` | `{ answer }` |
| GET `/api/matches/:id/summary` | no | | `{ summaries }` |
| POST `/api/matches/:id/simulate` | admin | | `{ ball }` |
| GET `/api/push/key` | no | | `{ key }` |
| POST `/api/push/subscribe` | yes | browser subscription | `{ subscribed: true }` |
| POST `/api/push/unsubscribe` | yes | `endpoint` | `{ subscribed: false }` |

`bucket` is `0-5`, `6-10` or `11+`. The demo match id is `demo`.

## WebSocket
`/ws?matchId=<id>&since=<seq>`

1. The server first sends every ball after `since`, in order.
2. It then sends `{ "type": "sync_complete", "lastSeq": n }`.
3. Live balls follow, each with `"type": "ball"` and an increasing `seq`.

Chat, reaction and commentary messages use the same connection.
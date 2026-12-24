# API and WebSocket contract

Auth header: `Authorization: Bearer <token>`. Errors: `{ "error": { "code": "...", "message": "..." } }`.

## Required routes (paths and required fields are fixed by the event brief)
| Method and path | Auth | Request | Success | Errors |
|---|---|---|---|---|
| GET /api/health | none | | `{"status":"ok"}` | |
| POST /api/auth/signup | none | email, password, name | 201 `{token,user}` | 400, 409 |
| POST /api/auth/login | none | email, password | 200 `{token,user}` | 400, 401 |
| GET /api/matches | none | | match list | |
| GET /api/matches/:id/balls?since=seq | none | | `{"balls":[...]}` all seq > since, ascending | 400, 404 |
| POST /api/matches/:id/predictions | fan | innings, over, bucket | 201 | 400, 401, 409 duplicate or locked |
| GET /api/matches/:id/leaderboard | optional | | ranking, plus own position if signed in | 404 |
| POST /api/matches/:id/chat | fan | text | 201 | 401, 422 abusive, 429 over 5 in 10 s |
| POST /api/matches/:id/ask | fan | question | 200 `{"answer":"..."}` | 400, 401, 429 |
| POST /api/matches/:id/simulate | admin | optional action | 200 | 401, 403 |

Our own choices where the brief is silent: auth levels, status codes other than 422, `over` numbered from 1, `user` = `{id,email,name,role}`.

`simulate` with no body plays one ball. `pause` and `resume` apply only to a `sandbox` match, never `demo`.

## Additional routes
`GET /api/matches/:id/state` (snapshot with `lastSeq`), `/scorecard`, `/analytics`, `/chat` (history), `POST /api/matches/:id/reactions`, `GET /api/me`.

## WebSocket: `/ws?matchId=demo&since=0`
Public and read-only. Server sends JSON.

```json
{ "type": "ball", "seq": 1042, "matchId": "demo", "gameNo": 3, "innings": 1,
  "over": 5, "ball": 2, "batterRuns": 4, "extraType": null, "extraRuns": 0,
  "isLegal": true, "wicket": null, "striker": {"id": "p1", "name": "..."},
  "bowler": {"id": "p9", "name": "..."}, "score": {"runs": 48, "wickets": 1} }
```
Other types carry no `seq` field: `sync_complete`, `commentary` (uses `ballSeq`), `chat`, `reactions`, `leaderboard`, `notification`.

Clients first load `/state`, then connect with `since=lastSeq`, so they do not download all history.
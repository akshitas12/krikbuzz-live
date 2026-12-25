# Krikbuzz Live

**Every Ball. Every Fan. Every Moment.**

A real-time cricket match centre with a self-running match simulator, over predictions, fan chat and an AI assistant grounded in match data.

> Status: Phase 0 (planning). No features are implemented yet. All players, teams and matches are simulated.

## Planned stack
| Layer | Choice |
|---|---|
| Frontend | React, Vite, JavaScript, Tailwind CSS, shadcn/ui, Lucide, Recharts, React Router, Axios |
| Backend | Node.js 24 LTS, Express, JWT, bcrypt |
| Real time | `ws` (plain WebSocket), Redis Pub/Sub |
| Data | PostgreSQL, Prisma ORM 7 |
| Jobs | BullMQ |
| AI | Gemini API with deterministic fallbacks |
| Testing | Vitest, Supertest, `ws` client, k6 |

## Documents
- [Architecture](docs/ARCHITECTURE.md)
- [API and WebSocket contract](docs/API_CONTRACT.md)
- [Development checklist](docs/CHECKLIST.md)
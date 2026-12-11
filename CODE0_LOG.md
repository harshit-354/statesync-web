# AI Development Log (Code0)

How AI tooling was used to build StateSync Web, phase by phase: what I asked for, what it produced, what I changed or rejected, and what I learned.

## Phase 1 — Scaffold

- **Asked for:** Monorepo scaffold: Express server skeleton (app/server split, error handling, validate middleware, health route), Vite + React Router client, root `npm run dev`.
- **Decisions made:** npm workspaces, plain JS, Express 5 (async errors reach the error handler without a wrapper), `node --watch` instead of nodemon, Vite proxy for `/api` in dev.
- **What I reviewed / changed:** _TODO_
- **What I learned:** _TODO_

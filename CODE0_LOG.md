# AI Development Log (Code0)

How AI tooling was used to build StateSync Web, phase by phase: what I asked for, what it produced, what I changed or rejected, and what I learned.

## Phase 1 — Scaffold

- **Asked for:** Monorepo scaffold: Express server skeleton (app/server split, error handling, validate middleware, health route), Vite + React Router client, root `npm run dev`.
- **Decisions made:** npm workspaces, plain JS, Express 5 (async errors reach the error handler without a wrapper), `node --watch` instead of nodemon, Vite proxy for `/api` in dev.
- **What I reviewed / changed:** _TODO_
- **What I learned:** _TODO_

## Phase 2 — Auth

- **Asked for:** User model, register/login/me, JWT middleware, login and register pages, protected routes, tests.
- **Decisions made:** `bcryptjs` (no native binary), one 7-day JWT holding only the user id, token in localStorage, duplicate emails caught by the unique index, only a 401 logs the user out (so an offline refresh keeps the session).
- **Also fixed:** the API port is 5050 everywhere, because macOS AirPlay uses 5000.
- **Fixed after an AI security review:** the example JWT secret was usable as a real one; tabs could show a different user than the one logged in; a wrong password could end a session opened in another tab; startup didn't wait for the unique email index.
- **What I reviewed / changed:** _TODO_
- **What I learned:** _TODO_

## Phase 3 — Dashboards and datasets

- **Asked for:** Dashboard and dataset models, CRUD API with ownership checks, dataset seed script, dashboard list page, tests.
- **Decisions made:** someone else's dashboard returns 404 (a 403 would reveal it exists), PATCH updates only the fields sent in one atomic operation, datasets live in MongoDB and are loaded with `npm run seed`, sample data uses fixed numbers.
- **Fixed after an AI code review:** a badly encoded id in the URL gave a 500; a dashboard already deleted on another device couldn't be removed from the list; switching account in another tab could mix two users' lists.
- **Left for Phase 4:** the API doesn't check that a widget's field belongs to the chosen dataset, so the builder must handle widgets when the dataset changes.
- **What I reviewed / changed:** _TODO_
- **What I learned:** _TODO_

## Phase 4 — Builder workflow

- **Asked for:** 3-step builder, adding, editing, ordering and removing widgets, Recharts previews, Save and Publish, and an unsaved-change counter.
- **Decisions made:** all edits go through one pure reducer, whose state is the shape Phase 5 will sync; the counter compares the draft with the saved dashboard instead of counting clicks; changing the dataset keeps the widgets and replaces only fields that no longer exist; a KPI shows the latest month.
- **Fixed after an AI code review:** one wrong click on a dataset reset widget fields for good, so it now asks first; a published dashboard could be saved empty; the counter's tests didn't cover a changed type or field on its own; charts had no name for screen readers.
- **What I reviewed / changed:** _TODO_
- **What I learned:** _TODO_

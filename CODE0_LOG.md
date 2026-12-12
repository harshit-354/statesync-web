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

## Phase 5 — State sync

- **Asked for:** SessionState model, PUT/GET with optimistic concurrency, `useStateSync` hook, localStorage-first capture, debounced sync, status pill, tests, and a line-by-line explanation.
- **Decisions made:** the version check is part of the update filter, so check and write are one atomic step; the sync logic is plain JavaScript (`stateSync.js`) and the hook only connects it to React; only one request runs at a time; opening a dashboard without changing anything writes nothing; unsent local changes always win over the server copy when a dashboard opens.
- **Beyond the spec:** a fifth status, "Sync failed", because calling a server error "Offline" would be wrong; deleting a dashboard also deletes its session state.
- **Edge cases handled:** a write that arrived but whose reply was lost looks like a conflict with yourself, so it is resent; a late reply after leaving the page can't replace newer local changes; scroll isn't captured until the old position is restored, because charts load late.
- **Known limitations:** two tabs in one browser count as one device, so the last write wins; "Conflict" can't be resolved in the UI until Phase 6.
- **Checked by the AI:** automated tests, plus a scripted run in headless Chrome with two separate browser sessions (refresh, second device, conflict, offline, save).
Tool: Claude Code CLI (Code0 allowance exhausted after Phase 4)
Workflow: plan mode → reviewed plan → manually approved each edit
Verified: 59 server + 49 client tests; tested cross-device restore and a 409 conflict with two browser windows (screenshots)
- **What I reviewed / changed:** _TODO_
- **What I learned:** _TODO_

## Phase 6 — Offline and conflicts

- **Tool:** Claude Code CLI, plan mode first.
- **Asked for:** offline detection, simulate-offline toggle, sending pending changes on reconnect, conflict dialog, resume banner. Also two Phase 5 gaps: send on the `online` event without an edit or reload, and keep the sync status visible on long pages.
- **Decisions made:** the toggle fires the browser's own `online`/`offline` events and blocks every request in `api.js`, so simulated and real offline run the same code; the offline queue is the existing localStorage record per dashboard, because a snapshot contains every change before it; Resume and both conflict choices reload the page from the stored record, which also fetches the saved dashboard again in case the other device pressed Save.
- **Beyond the spec:** reconnecting also sends changes of dashboards that aren't open; returning to the tab retries too, for Wi-Fi that stays connected without internet; `GET /state/latest` includes the dashboard name for the banner.
- **Edge cases handled:** the connection returning before the old request has failed; another write arriving while the conflict dialog is open (the dialog comes back); a version already seen isn't offered again.
- **Known limitations:** no field-level merge, the user picks one whole version; scroll position is part of the snapshot, so scrolling on an outdated device can cause a conflict; opening or reloading a dashboard needs a connection.
- **Checked by the AI:** 60 server + 74 client tests, plus a scripted run in headless Chrome with two separate browser sessions (offline both ways, closed dashboard, resume, dismiss, both conflict choices, long page).
- **What I reviewed / changed:** _TODO_
- **What I learned:** _TODO_


## Phase 7 — Hardening

- **Tool:** Claude Code CLI.
- **Asked for:** error cases, loading and empty states, client form validation, ESLint and Prettier, all tests, known limitations. Also: show the server's error message instead of "Request failed with status 500".
- **Cause of "status 500":** the client already showed the API's messages. This text appeared when the API was down: the Vite proxy then answers with an empty 500, so there is no message to show. The client now says the server is not responding.
- **Bugs found and fixed:** with the database down, every request waited 30 seconds and then gave a vague 500 (now a 503 with a clear message after 5 to 10 seconds); with the port in use, the server printed "API listening" and quit without an error; an unknown charset or encoding in a request gave a 500 instead of a 415; a name of only spaces was sent to the server.
- **Decisions made:** the login and register forms show their own messages next to each field instead of the browser's popups; the server still checks everything again; ESLint uses only the recommended rules.
- **Left alone:** `npm audit` reports issues that need major upgrades (Mongoose 9, Zod 4, Vitest), too risky this close to the deadline.
- **Checked by the AI:** 63 server + 87 client tests, lint, build, and a scripted run in headless Chrome (forms, database down, API down).
- **What I reviewed / changed:** _TODO_
- **What I learned:** _TODO_

## Phase 8 — Docs and deployment prep

- **Tool:** Claude Code CLI.
- **Asked for:** README for a reviewer, deployment prep for Atlas, Render and Vercel, `DEPLOY.md`, a screenshots folder. Not asked to deploy.
- **Decisions made:** the client reads the API's address from `VITE_API_URL` and keeps relative URLs when it is unset; Render builds from the repo root, because the only lockfile is there; Node is pinned to 24.x, the version the tests run on.
- **Checked by the AI:** 63 server + 88 client tests, lint, build, and the Render commands in a clean copy of the repo with a temporary database (seed, health check, CORS preflight). Nothing was deployed.
- **What I reviewed / changed:** _TODO_
- **What I learned:** _TODO_

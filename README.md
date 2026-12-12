
# StateSync Web

**A dashboard builder that lets you stop on one device and continue on another, exactly where you were.**

Most apps save your *data*. They don't save your *working state*: the step you were on, the widget you had selected, how far you had scrolled, and the edits you hadn't saved yet. If your laptop loses its connection halfway through a dashboard and you open the app on another device, you see the last saved version and have to remember the rest.

StateSync Web treats that working state as something worth storing. It captures it as you work, syncs it to the server, and rebuilds it on the next device:

> You were editing **Sales Q4** on Chrome on Windows, 3 min ago, at Step 2: Arrange widgets, with 3 unsaved changes. **[Resume] [Dismiss]**

## Links

Live demo: https://statesync-web-wine.vercel.app
Repo: https://github.com/harshit-354/statesync-web
note: "Backend runs on Render's free tier; the first request may take ~50s to wake up."
Deployment issues fixed section (optional but strong): health-check path mein backtick, VITE_API_URL mein trailing slash, macOS port 5000 AirPlay

> The demo API runs on a free Render instance that sleeps when idle. The first request can take about a minute.

## Features

- **Accounts:** register and log in. Each user sees only their own dashboards.
- **Dashboards:** create, rename, delete and open.
- **3-step builder:** choose a sample dataset, arrange widgets (KPI, bar, line, table), then review and save or publish.
- **Unsaved-change counter:** compares the draft with the saved dashboard, so undoing an edit by hand lowers the count again.
- **Working state sync:** route, step, selected widget, draft, unsaved-change count and scroll position.
- **Refresh and crash safety:** every change goes to localStorage immediately.
- **Offline editing:** keep working in an open dashboard; changes are sent when the connection returns.
- **Resume banner:** offers to continue what you were doing on another device.
- **Conflict dialog:** if two devices changed the same dashboard, you compare both versions and pick one.
- **"Simulate offline" switch:** shows offline behaviour without touching the Wi-Fi.

## Tech stack

| Part | Technology |
| --- | --- |
| Client | React 19, React Router, Vite, Recharts, plain CSS |
| Server | Node.js, Express 5, Mongoose, Zod (validation), JWT and bcrypt (auth) |
| Database | MongoDB |
| Tests | Jest, Supertest and mongodb-memory-server (server); Vitest (client) |
| Tooling | npm workspaces, ESLint, Prettier |

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI["React UI<br/>3-step builder"]
    Sync["useStateSync hook<br/>and stateSync.js"]
    LS[("localStorage<br/>one snapshot per dashboard")]
    Api["api.js<br/>fetch wrapper"]
    UI --> Sync
    Sync <--> LS
    Sync --> Api
    UI --> Api
  end

  subgraph Server["Express API"]
    Auth["JWT auth"] --> Val["Zod validation"] --> Ctl["Controllers"]
  end

  subgraph DB["MongoDB"]
    Col[("users<br/>dashboards<br/>datasets<br/>sessionstates")]
  end

  Api -- "REST, JSON, Bearer token" --> Auth
  Ctl -- "Mongoose" --> Col
```

A **dashboard** is what the user saved. A **session state** is where the user is in that dashboard, including edits that aren't saved yet. They are separate collections, so syncing a draft never changes the saved dashboard.

### Sync flow

```mermaid
sequenceDiagram
  actor User
  participant App as Client (this device)
  participant LS as localStorage
  participant API as Express API
  participant DB as MongoDB

  User->>App: Edits a widget
  App->>LS: Write snapshot immediately (pending)
  Note over App: Debounce: wait until 1s after the last change
  App->>API: PUT /api/state/:dashboardId with baseVersion 4
  API->>DB: findOneAndUpdate where version = 4, set state, version + 1

  alt Version is still 4
    DB-->>API: Updated document, version 5
    API-->>App: 200 with version 5
    App->>LS: Mark as sent, baseVersion 5
    App-->>User: Synced ✓
  else Another device wrote first
    DB-->>API: No match
    API->>DB: Read the current state
    DB-->>API: Version 5 from the other device
    API-->>App: 409 with the server's state
    App-->>User: Conflict dialog compares both versions
    alt Keep this device's
      App->>API: PUT the local state with baseVersion 5
      API-->>App: 200 with version 6
    else Use the other device's
      App->>LS: Replace the local snapshot with the server's
    end
  end
```

## How sync works

- **Local first.** Every change is written to localStorage right away, so a refresh, crash or closed tab loses nothing.
- **Debounced.** The server gets one request about a second after the last change, not one per keystroke.
- **Optimistic concurrency.** Each state has a `version`. A device sends the version it started from as `baseVersion`; nothing is ever locked.
- **Check and write are one step.** The version is part of the `findOneAndUpdate` filter, so MongoDB checks and writes atomically. Reading first and writing later would leave a gap for another device.
- **Concurrent creates.** With no state to match yet, two devices could both try to create one. A unique index on `{ userId, dashboardId }` lets only one succeed; the other gets the same 409 as any conflict.
- **A 409 carries the winning state.** The client can show both versions without another request, and stops sending until the user chooses.
- **Keeping your version is safe.** It is resent with the server's current version as `baseVersion`. If the other device writes again in between, the result is a new 409, not a silent overwrite.
- **A conflict with yourself isn't shown.** If a write arrived but its reply was lost, the 409 contains our own `deviceId`, so the client continues from that version.
- **The offline queue is one snapshot per dashboard.** Each snapshot is the complete state, so the newest one already contains every earlier change. There is nothing to replay.
- **Reconnecting sends what is waiting,** including dashboards that are no longer open. Returning to the tab retries too.

The code: [`stateSync.js`](client/src/utils/stateSync.js), [`localState.js`](client/src/utils/localState.js), [`useStateSync.js`](client/src/hooks/useStateSync.js) and [`state.controller.js`](server/src/controllers/state.controller.js).

## Setup

You need **Node.js 24** and a **MongoDB** connection string (local or Atlas).

```bash
git clone <REPO_URL>
cd statesync-web
npm install                          # installs root, client and server
cp server/.env.example server/.env   # then fill in MONGO_URI and JWT_SECRET
```

### Environment variables

| Variable | Where | Required | Description |
| --- | --- | --- | --- |
| `MONGO_URI` | server | Yes | MongoDB connection string, including the database name |
| `JWT_SECRET` | server | Yes | Signs login tokens; at least 32 characters. `server/.env.example` has a command that generates one |
| `CLIENT_ORIGIN` | server | In production | The client's address, for CORS. Default: `http://localhost:5173` |
| `PORT` | server | No | Default: `5050`. Render sets it |
| `NODE_ENV` | server | No | `development` (default) also logs requests |
| `VITE_API_URL` | client | In production | The API's address, without `/api`. Leave it unset in development, where Vite forwards `/api` to port 5050 |

### Run

```bash
npm run seed    # loads the sample datasets; run once, safe to repeat
npm run dev     # client on http://localhost:5173, API on http://localhost:5050
```

### Test

```bash
npm test        # server and client tests; no database needed
npm run lint
npm run build   # production build of the client
```

To deploy, see [DEPLOY.md](DEPLOY.md).

## 2-minute demo

Use a normal window (**A**) and an incognito window (**B**). They don't share storage, so the app sees two devices.

**Restore after a refresh**
1. In A, register, create a dashboard called "Sales Q4" and open it.
2. Choose **Sales**, go to **Arrange widgets**, and add two widgets. Wait for **Synced ✓**.
3. Refresh. You are back on step 2 with the same widget selected and the same unsaved changes.

**Resume on another device**

4. In B, log in with the same account. The banner says what you were editing in A.
5. Click **Resume**. B opens the same step, draft and selected widget.

**Offline and conflict**

6. In A, tick **Simulate offline** and change a widget's title. The status says **Offline — changes saved locally**.
7. In B, change a title to something else and wait for **Synced ✓**.
8. In A, untick **Simulate offline**. The conflict dialog compares both versions.
9. Choose **Keep this device's** or **Use the other device's**, and the dashboard continues from that version.

To see offline changes sync without a conflict, repeat step 6 and reconnect without editing in B.

## Screenshots

The images are in [docs/screenshots/](docs/screenshots/).

| | |
| --- | --- |
| **Before sync: a refresh loses unsaved work** | ![Unsaved work lost after a refresh](docs/screenshots/before-refresh-lost.png) |
| **Working state restored on a second device** | ![State restored in a second browser](docs/screenshots/cross-device-restore.png) |
| **Conflict dialog** | ![Dialog comparing two versions](docs/screenshots/conflict-modal.png) |
| **Resume banner** | ![Banner offering to resume](docs/screenshots/resume-banner.png) |
| **Offline status** | ![Status showing changes saved locally](docs/screenshots/offline-status.png) |

## Testing

**151 automated tests: 63 server and 88 client.**

| Area | What is covered |
| --- | --- |
| Auth | Register, login, wrong credentials, missing, expired and forged tokens, password hashing |
| Dashboards | Create, read, update and delete; another user can't read or change yours |
| Datasets | Listing, reading, seeding twice without duplicates |
| State API | First write creates; current version increments; stale version gives 409 with the server's state; exactly one of several simultaneous writes wins; latest state across dashboards |
| Errors | Validation details, malformed JSON and ids, database unavailable |
| Sync logic (client) | Debounce, edits during a request, lost replies, late replies, offline and reconnect, both conflict choices |
| Other client logic | Unsaved-change counter, builder reducer, local-or-server choice, API wrapper, form validation, device labels |

Server tests run real queries against an in-memory MongoDB. There are no automated tests of React components; the Phase 5–7 entries in the [development log](CODE0_LOG.md) describe the browser checks.

## Known limitations

- **Two tabs in one browser count as one device.** They share a device ID, so the last write wins and no conflict is shown.
- **The login token is stored in localStorage.** This is simple, but a script injected into the page (XSS) could read it. An httpOnly cookie would prevent that, but needs CSRF protection.
- **Logging out doesn't revoke the JWT.** It is only removed from the browser; a copied token works until it expires (7 days). Fixing this needs a server-side denylist or short-lived tokens with refresh tokens.
- **No field-level merge.** In a conflict you keep one whole version, and the other is lost.
- **Scrolling counts as a change.** Scroll position is part of the synced state, so scrolling on an outdated device can cause a conflict.
- **Opening or reloading a dashboard needs a connection.** Offline editing works only once it is open.
- **No rate limiting on login.**
- **The Mongoose 9 upgrade is deferred.** Mongoose 8 uses a MongoDB driver with known advisories. Upgrading is a breaking change that needs its own round of testing.

## AI development experience

AI tools wrote much of this code, working from my spec one phase at a time. The full record is in [CODE0_LOG.md](CODE0_LOG.md).

- **Phases 1–4: Code0.** I used Plans mode, plan verification, the Security Reviewer and the PR Reviewer. The approved task lists are in [`.code0/tasks/`](.code0/tasks/).
- **Phases 5–8: Claude Code CLI.** My Code0 allowance ran out after Phase 4. In Phase 5 I reviewed a plan first and approved each edit by hand, and Phase 6 also started from a plan.

### Code0 tasks

| Task | What Code0 did | What I verified myself | Outcome |
| --- | --- | --- | --- |
| **Scaffold** (Phase 1) | Set up the monorepo, the Express skeleton with error handling and validation, and the Vite client | _TODO_ | Chose Express 5, so async errors reach the error handler without a wrapper |
| **Auth and security review** (Phase 2) | Built register, login, JWT middleware, protected routes and tests, then reviewed the result | _TODO_ | The review led to four fixes: the example JWT secret was usable as a real one; tabs could show a different user than the one logged in; a wrong password could end a session in another tab; startup didn't wait for the unique email index |
| **Dashboards and code review** (Phase 3) | Built the models, CRUD API with ownership checks, seed script, list page and tests, then reviewed them | _TODO_ | Three fixes: a badly encoded id gave a 500; a dashboard deleted on another device couldn't be removed from the list; switching accounts could mix two users' lists |
| **Builder and code review** (Phase 4) | Built the 3-step builder, charts, Save and Publish, and the unsaved-change counter, then reviewed them | _TODO_ | Four fixes: a wrong click on a dataset reset widget fields for good; a published dashboard could be saved empty; the counter's tests had gaps; charts had no name for screen readers |

After Phase 5, I tested cross-device restore and a 409 conflict myself in two browser windows.

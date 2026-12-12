# StateSync Web

A small dashboard builder that restores your exact working state across devices.

> Full documentation comes in a later phase. For now, here is how to run it.

## Run locally

Requires Node 20+ and a MongoDB connection string (local or Atlas).

```bash
npm install                              # installs root, client and server (npm workspaces)
cp server/.env.example server/.env       # then fill in MONGO_URI and JWT_SECRET
npm run seed                             # loads the sample datasets (once; safe to repeat)
npm run dev                              # server on :5050, client on :5173
```

- `npm test`: server tests (Jest + Supertest)
- `npm run build`: production build of the client

See [CODE0_LOG.md](CODE0_LOG.md) for the AI development log.

# Deployment

Three free services: **MongoDB Atlas** (database), **Render** (API) and **Vercel** (client). Do them in this order, because each one needs an address from the one before.

Button names were checked against the Render and Vercel docs in December 2026 and may change. The Atlas steps were not checked this way.

## Before you start

- Merge this branch, so that `main` on GitHub contains `client/vercel.json`.
- Generate a **new** JWT secret for production. Don't reuse the one in your local `.env`:

  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```

## 1. MongoDB Atlas

1. Create a free cluster.
2. **Database Access** → add a user with a password and the role **Read and write to any database**. Use only letters and digits in the password; other characters must be URL-encoded in the connection string.
3. **Network Access** → **Add IP Address**:
   - Add your own IP, for the seed step below.
   - Add `0.0.0.0/0` (anywhere) so Render can connect. The database is then protected only by its password, so make it long. A stricter option is to add only Render's IP ranges once the service exists: open it in Render, then **Connect** → **Outbound**.
4. On the cluster, click **Connect** → **Drivers** and copy the connection string.
   - Put the database name `statesync` before the `?`. Without it, MongoDB uses a database called `test`.
   - Prefer the standard `mongodb://` format. Atlas shows it when you pick an old Node.js driver version (2.2.12 or later). The `mongodb+srv://` format also works, but a known advisory in this project's MongoDB driver affects it ([GHSA-qmhq-mh7j-xr7c](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c)).

   ```
   mongodb://USER:PASSWORD@HOST1:27017,HOST2:27017,HOST3:27017/statesync?ssl=true&replicaSet=...&authSource=admin
   ```

5. Load the sample datasets **from your computer**, because Render's free plan has no shell. In the project folder, with `server/.env` already set up:

   ```bash
   MONGO_URI='<your Atlas connection string>' npm run seed
   ```

   It should print `Seeded 3 datasets`. The variable applies to this command only and wins over the one in `.env`.

## 2. Render (API)

1. Go to the [Render dashboard](https://dashboard.render.com) → **New** → **Web Service**.
2. Select **Git Provider**, connect GitHub if asked, and pick this repository.
3. Fill in the form:

   | Field | Value |
   | --- | --- |
   | Name | `statesync-api` (or any free name) |
   | Region | The one closest to your Atlas cluster |
   | Branch | `main` |
   | Language | `Node` |
   | Root Directory | **Leave empty** (the only `package-lock.json` is at the root) |
   | Build Command | `npm ci --omit=dev -w server` |
   | Start Command | `npm start -w server` |
   | Plan | Free |

4. Add the environment variables (under **Advanced** if you don't see them):

   | Name | Value |
   | --- | --- |
   | `MONGO_URI` | The Atlas connection string, with `/statesync` |
   | `JWT_SECRET` | The new secret you generated |
   | `CLIENT_ORIGIN` | `http://localhost:5173` for now; you change it in step 4 |
   | `NODE_ENV` | `production` |

   Don't add `PORT`: Render sets it and the server reads it. You don't need `NODE_VERSION` either: Render reads `engines` in `package.json` (Node 24).

5. Under **Advanced**, set **Health Check Path** to `/api/health`.
6. Click **Deploy web service** and wait for `API listening` in the logs.
7. Open `https://YOUR-API.onrender.com/api/health`. You should see `"status":"ok"` and `"db":"connected"`.

## 3. Vercel (client)

1. Go to [vercel.com/new](https://vercel.com/new) and import this repository.
2. Configure the project:

   | Field | Value |
   | --- | --- |
   | Framework Preset | `Vite` |
   | Root Directory | `client` |
   | Build Command | `npm run build` (default) |
   | Output Directory | `dist` (default) |
   | Install Command | Leave the default |

3. Under **Environment Variables**, add:

   | Name | Value |
   | --- | --- |
   | `VITE_API_URL` | `https://YOUR-API.onrender.com` (no `/api`, **no slash at the end**) |

   This value ends up in the public JavaScript, so never put a secret in a `VITE_` variable.

4. Click **Deploy**, then copy the **production** address, such as `https://statesync.vercel.app`.

`client/vercel.json` sends every path to `index.html`, so refreshing `/dashboards/:id` works. The Node version comes from `engines` in `client/package.json`.

## 4. Connect the two

1. In Render, open the service → **Environment** and set `CLIENT_ORIGIN` to the Vercel production address. It must match exactly: `https://`, and **no slash at the end**.
2. Save and let the service redeploy.

Only this one address may call the API. Vercel's preview deployments have other addresses, so they can't log in.

## 5. Check the live app

1. Open the Vercel address in a private window, where you aren't logged in to Vercel. If Vercel asks for a login, check **Settings** → **Deployment Protection**.
2. Register, create a dashboard and open it. Step 1 should list three datasets.
3. Refresh on `/dashboards/:id`. You should stay on the page, not get a 404.
4. Follow the demo in the [README](README.md#2-minute-demo).
5. Replace `<LIVE_DEMO_URL>` and `<REPO_URL>` in the README.

The free Render service sleeps after 15 minutes without traffic and takes about a minute to wake up. Open the health URL shortly before a demo.

## If something goes wrong

| Problem | Likely cause |
| --- | --- |
| "Could not reach the server", and the browser console mentions CORS | `CLIENT_ORIGIN` doesn't match the Vercel address exactly; check for a slash at the end |
| "The server sent an unexpected reply (status 200)" | `VITE_API_URL` was missing when Vercel built the client. Set it, then **redeploy**: Vite reads it only during the build |
| "Route not found: …" | `VITE_API_URL` ends with `/api` or a slash |
| Render log: `MONGO_URI is not set` or `JWT_SECRET must be at least 32 characters` | The variable is missing or too short |
| Render log: `Failed to start server`, mentioning server selection or a timeout | Atlas **Network Access** doesn't allow Render |
| Render log: `bad auth` | Wrong database user or password, or special characters that aren't URL-encoded |
| "No datasets found" in step 1 | The seed didn't run, or it ran against another database. Check that both connection strings contain `/statesync` |

# Deploying to Render

How to publish the map on [Render](https://render.com) from this repo. Render builds and serves the map site and its API from [`render.yaml`](../render.yaml) (a Render "Blueprint"), and redeploys them when `main` changes and CI passes.

The database is **not** on Render. It runs on the hosted Supabase project, which is deployed from SSSC's internal repository (see its deployment guide). The data portal is published from that repository too.

## Overview

```
                       Render                                          Supabase (hosted)
┌───────────────────────────────────────────────────────┐   ┌──────────────────────────────┐
│ sssc-map          static site (map/frontend)           │   │                              │
│   /api/*  ── rewrite ──▶ sssc-map-api                   │   │                              │
│ sssc-map-api      Python web service (map/backend)  ───┼──▶│ map_stations(),              │
│                   gunicorn, publishable key only       │   │ map_filter_options()         │
└───────────────────────────────────────────────────────┘   └──────────────────────────────┘
```

| Service | What it is | Built from | Plan |
| --- | --- | --- | --- |
| `sssc-map-api` | The map's Flask API, served by gunicorn (`backend.wsgi:app`) | `map/backend/` (uv) | Free (see [Plans](#plans-and-cold-starts)) |
| `sssc-map` | The map site. Its `/api/*` requests are forwarded to `sssc-map-api`, so the browser only ever talks to one address. | `map/frontend/` | Static sites are free |

Only public values reach Render: the Supabase project URL and the **publishable** key. The backend refuses a secret key.

## Quickstart

If you've done this before, with the [values below](#values-render-asks-for) at hand:

1. Do the [security checks](#security-checks-before-the-first-deploy) against the hosted project. **Don't skip this on a first deploy.**
2. Render dashboard → **New** → **Blueprint**.
3. **Connect** the `WWU-2026-Environmental-Monitoring-Map` repo, and pick the `main` branch. Leave **Blueprint Path** as `render.yaml`.
4. Fill in the values Render asks for, then **Deploy Blueprint**.
5. Do the [after the first deploy](#after-the-first-deploy) checks.

## Setup

### Before you start

- **The hosted Supabase project is ready:** the migrations are deployed and the map's masking secret exists (see the deployment guide and `supabase/README.md` in SSSC's internal repository). Without the masking secret the map shows "Station locations are temporarily unavailable".
- **A Render account** with access to the GitHub organization. If Render can't see the repo, add it under GitHub → Settings → Applications → Render → Repository access.

### Values Render asks for

Render asks for these once, when the Blueprint is first created (`sync: false` in `render.yaml`). They're never committed.

| Service | Key | Value | Where to find it |
| --- | --- | --- | --- |
| `sssc-map-api` | `SUPABASE_URL` | `https://<project-ref>.supabase.co` | Supabase dashboard → Project Settings → Data API |
| `sssc-map-api` | `SUPABASE_KEY` | `sb_publishable_…` | Supabase dashboard → Project Settings → API Keys. **Never** the secret key: the backend refuses to start with one. |

Everything else (`PYTHON_VERSION`, `NODE_VERSION`, `CACHE_MAX_AGE`) is set in `render.yaml`.

### Security checks before the first deploy

These come from the map's security review (see [map/issues.md](map/issues.md)). Do them in this order, **before** creating the Render services, so the map doesn't go public against a backend that isn't ready.

1. **The hosted database has the latest migrations,** including `mask_point_secret_length` (map 1.1.4). They arrive through the gated deploy when the change is merged to `main` in SSSC's internal repository. Check its deploy workflow's run in GitHub Actions.
2. **The masking secret is at least 32 characters.** In the Supabase dashboard's SQL editor:
   ```sql
   select length(decrypted_secret) >= 32 as long_enough
   from vault.decrypted_secrets where name = 'map_location_mask_secret';
   ```
   It must return one row with `true`. If it returns nothing or `false`, the map refuses to show stations (503). Create or replace the secret as `supabase/README.md` in SSSC's internal repository describes. Don't paste the secret anywhere else.
3. **The anon role reaches only the map functions, and masking works end to end.** From `map/backend/`, with the hosted URL and **publishable** key:
   ```sh
   SUPABASE_URL=https://<ref>.supabase.co SUPABASE_KEY=sb_publishable_... \
     uv run python scripts/smoke_supabase.py --check-coordinates
   ```
   Every check must pass. The coordinate check prompts for the hosted secret key. Type it at the prompt only. It's used to compare true and served points, and never stored or printed.
4. **The key going into Render is the publishable key** (`sb_publishable_…`) for `SUPABASE_KEY`. The API refuses a secret key, and any key it doesn't recognize as an anon key.

### Create the services

1. In the [Render dashboard](https://dashboard.render.com), choose **New** → **Blueprint**.
2. Click **Connect** next to the repo. Give the Blueprint a name (for example "SSSC environmental monitoring"), and choose the `main` branch.
3. Render reads `render.yaml` and lists the two services it will create. Fill in the [values above](#values-render-asks-for).
4. Click **Deploy Blueprint**. The first builds take a few minutes.

### After the first deploy

1. **Check the API's address.** Open `sssc-map-api` in the dashboard and look at its URL. If it isn't exactly `https://sssc-map-api.onrender.com` (Render adds a suffix when a name is taken), change the `/api/*` route's destination in `render.yaml` to the real address, and merge that change. Until then, the map shows "The map couldn't load its layers."
2. **Check the API:** open `https://<sssc-map-api address>/api/health`. It should return `{"status": "ok"}`. On the free plan the first request can take about a minute (see [Plans](#plans-and-cold-starts)).
3. **Check the map:** open the `sssc-map` address. Stations should appear, and clicking one shows its name, code, status and "Approximate location".
   - Open the browser's developer console. It should show **no** "Content-Security-Policy" errors. If it does, the policy in `render.yaml` is blocking something the map needs; fix the policy, don't remove it.
   - In the Network tab, a request to `/api/layers` should carry `X-Content-Type-Options: nosniff`.
4. Optionally, run the map's masking check against the hosted project (see [map/README.md](../map/README.md#testing)). It needs the hosted secret key, typed at the prompt, never stored.

### Moving the map from the internal repository's Blueprint

The map used to be published from SSSC's internal repository, whose `render.yaml` also defines the data portal. If `sssc-map` and `sssc-map-api` already exist on Render from that Blueprint:

1. In the internal repository, remove the two map services from its `render.yaml` and merge that change, so its Blueprint manages only the portal. Removing a service from a Blueprint doesn't delete it on Render.
2. Delete the two old services in the Render dashboard, then create them again from this repo (see [Create the services](#create-the-services)). Deleting first frees the `sssc-map-api` name, which the `/api/*` route in `render.yaml` expects. Their environment values aren't carried over: enter them again.
3. Do the [after the first deploy](#after-the-first-deploy) checks.

## Usage

### How deploys work

- **Code:** each service redeploys when `main` changes *and* every CI check on that commit passes (`autoDeployTrigger: checksPass`). A commit that fails CI isn't deployed.
- **Only what changed:** each service has a build filter, so a frontend-only change doesn't rebuild the API, and the reverse. Changes to tests, specs and Markdown don't redeploy anything. The map site also rebuilds when the root `package.json`, `package-lock.json` or `.nvmrc` changes.
- **`render.yaml` itself:** the Blueprint syncs automatically when the file changes on `main` (Render's **Auto Sync**, on by default). Removing a service from the file doesn't delete it on Render; delete it in the dashboard.
- **Values set at creation** (`sync: false`) aren't touched by later syncs. To change one, edit it on the service's **Environment** page. Static sites need a redeploy to pick up a change, because the value is built into the site.
- **Pull requests** don't get preview deployments.
- **Manual deploy:** a service's page → **Manual Deploy** → **Deploy latest commit**.

### Plans and cold starts

The API is on Render's **free** plan. A free web service stops after 15 minutes without traffic, and the next request waits about a minute while it starts again. The map shows its loading state meanwhile, and a slow first load can show the error box with **Retry**. Free services also share 750 instance hours per month in the workspace.

For a public launch, consider the **Starter** plan for `sssc-map-api` (`plan: starter` in `render.yaml`), which doesn't stop. The static site is free either way.

### Custom domains

Add a domain on a service's **Settings** → **Custom Domains** page, and follow Render's DNS instructions.
- **Map site:** nothing else changes.
- **Map API:** update the `/api/*` route in `render.yaml` if you want it to use the custom domain (optional: the onrender.com address keeps working).

### Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| A page under the map shows Render's 404 | The `/*` → `/index.html` route is missing from `sssc-map`. Resync the Blueprint. |
| The map says "The map couldn't load its layers." | The `/api/*` route points at the wrong address, or the API is starting from a cold start. Check the API's URL against `render.yaml`, and open `/api/health` directly. |
| The map says "Station locations are temporarily unavailable." | The hosted project has no masking secret, or it's under 32 characters. See [Security checks](#security-checks-before-the-first-deploy). |
| `/api/layers/stations/features` returns 502 and the API log says "unexpected row" | `map_stations` returned something the API can't parse (for example a station without valid coordinates). The log gives the station id; fix that station's data. |
| The API's deploy fails with "SUPABASE_KEY isn't a publishable key" or "SUPABASE_URL must use https://" | The key isn't an anon key, or the URL is plain http or has extra parts. Use `https://<ref>.supabase.co` and the `sb_publishable_…` key. |
| The browser console shows "Refused to load … because it violates the following Content Security Policy directive" | The site now uses a host its policy doesn't list (for example a new tile server). Add that host to the right directive in `render.yaml`. |
| `/api/...` returns 503 `database_not_configured` | `SUPABASE_URL` or `SUPABASE_KEY` isn't set on `sssc-map-api`. |
| The API's deploy fails at startup with a config error | A value is malformed, for example a URL without `https://`, a non-number `CACHE_MAX_AGE`, or a secret key in `SUPABASE_KEY`. The log names the variable. |
| A commit on `main` didn't deploy | A CI check failed on it (`checksPass`), or the commit only changed files the build filter ignores. |
| The Python build fails with an unknown version | Render doesn't have that `PYTHON_VERSION` yet. Set it to the newest 3.13 release Render lists. |

## Directory guide

| Path | Contents |
| --- | --- |
| [`render.yaml`](../render.yaml) | The Blueprint: the two services, their build and start commands, routes, headers and build filters |
| [`map/issues.md`](map/issues.md) | Known gaps and the security risks accepted before the first deploy |
| `map/backend/src/backend/wsgi.py` | The API's production entry point, which gunicorn loads. It sets up logging and builds the app from the environment. |
| `.nvmrc`, `map/backend/.python-version` | Local Node and Python versions. Render uses `NODE_VERSION` and `PYTHON_VERSION` from `render.yaml`. |

# Environmental Monitoring Map

A public web map of the Sitka Sound Science Center's environmental monitoring stations, built with Western Washington University. Stations are shown at **approximate (masked) locations**. They can be filtered by project, organization and station category, and colored by an organization's role at each station.

- **Map** (`map/`): an Angular + Leaflet frontend and a Flask API.
- **Data:** the API reads a Supabase (Postgres) database through two functions that return only masked points and public fields. True coordinates and contact details never leave the database.
- **Hosting:** Render publishes the map site and its API from this repo (`render.yaml`).

The database, the data portal used to enter data, and day-to-day development live in SSSC's internal repository. This repo holds the parts that are safe to publish.

## Quickstart

**Prerequisites:** [Node.js](https://nodejs.org/) 24.15 or newer (`nvm install && nvm use` in the repo root reads `.nvmrc`), and [uv](https://docs.astral.sh/uv/) for the map backend. You don't need the Angular CLI installed globally.

```sh
npm install                                       # once, from the repo root
cp map/backend/.env.example map/backend/.env      # then set SUPABASE_URL and SUPABASE_KEY
npm run dev:map                                   # API on 5001, map on http://localhost:4200
```

`SUPABASE_KEY` must be the **publishable** key. The backend refuses a secret key. See [map/README.md](map/README.md) for where the database comes from, and for troubleshooting.

## Setup

1. Install Node.js and uv (see the prerequisites above).
2. Run `npm install` from the repo root. Always install from the root, not inside `map/frontend/`: the root `package.json` is an npm workspace.
3. Copy `map/backend/.env.example` to `map/backend/.env` and fill it in (see [map/backend/README.md](map/backend/README.md#configuration)). `.env` is git-ignored: never commit it.

| Command | What it does |
| --- | --- |
| `npm run dev:map` | Runs the API and the frontend together |
| `npm run start:map` / `npm run backend:map` | Runs the frontend or the API on its own |
| `npm run lint`, `npm run format:check` | ESLint and Prettier on the frontend |
| `npm test` | Frontend unit tests, with coverage thresholds |
| `npm run build` | Frontend production build |
| `npm run lint:backend`, `npm run test:backend` | Ruff, and the backend's unit tests (fails under 95% coverage) |

To publish the map, see [docs/render_deployment.md](docs/render_deployment.md). Agents and maintainers: the rules for working in this repo are in [docs/AI/CLAUDE.md](docs/AI/CLAUDE.md).

## Directory guide

| Path | Contents |
| --- | --- |
| `map/frontend/` | Angular + Leaflet web map |
| `map/backend/` | Flask API for the map (uv project) |
| `docs/` | Map design, API contract, layer guide, issues, changelogs, deployment, and the instructions for AI agents. See [docs/README.md](docs/README.md). |
| `.github/workflows/ci.yml` | CI: lint, unit tests with coverage, and the build. Render deploys only commits that pass. |
| `render.yaml` | Render Blueprint: the map site and the map API |
| `LICENSE`, `NOTICE` | The Apache License 2.0, and the copyright and trademark notice |
| `CLAUDE.md` | Points Claude Code at `docs/AI/CLAUDE.md` |

## License

Copyright 2026 Sitka Sound Science Center. Licensed under the [Apache License 2.0](LICENSE). The Science Center's name and logo aren't covered by the license (see [NOTICE](NOTICE)).

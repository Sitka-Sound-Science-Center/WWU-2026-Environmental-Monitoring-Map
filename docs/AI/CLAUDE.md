# Instructions for AI agents and maintainers

How to work in this repo: the rules that protect the data, the workflow every change follows, and the code, visual and writing style. Claude Code reads this through the root [`CLAUDE.md`](../../CLAUDE.md). Human maintainers should follow the same rules.

## The repo in one minute

This is the **public** repository for the map: a public web map of SSSC's monitoring stations. A Flask backend (`map/backend`) serves a generic layer API. An Angular 22 + Leaflet frontend (`map/frontend`) draws whatever the API's manifest describes. Stations are shown at **masked** locations. Render publishes the map from this repo (`render.yaml`).

The map reads a Supabase (Postgres) database through two database functions. The database itself (migrations, seed data, pgTAP tests, the deploy workflows), the data portal and its Edge Functions live in SSSC's **internal** repository, which is also where development happens. References below to `supabase/...` paths, the portal, or the deployment guide mean that repository.

## What belongs in this repo

Everything here is public. Before adding a file, check that it is safe for anyone to read.

- **Yes:** the map's code, tests and docs, and the hosting and CI config that publish it. Everything here is published under the Apache License 2.0 (`LICENSE`, `NOTICE`), so add only what SSSC can license that way.
- **No:** secrets of any kind (keys, the masking secret, `.env` files), real station coordinates or other data copied from the hosted project, contact details, the portal, the database migrations and deploy workflows, the internal repo's `historic/` folder, and the SSSC Brand & Style Guide PDF.
- Copy map changes here from the internal repo after they are merged there, so the two stay in step.

## Read before you change

| You're changing | Read first |
| --- | --- |
| Anything under `map/`, or `map_*` database functions | [docs/map/README.md](../map/README.md), then [adding_layers.md](../map/adding_layers.md) and [api.md](../map/api.md) |
| Tables, policies, functions or grants | The deployment guide and `supabase/README.md` in the internal repo |
| Hosting, `render.yaml`, CSP headers | [docs/render_deployment.md](../render_deployment.md) |
| Known gaps and accepted risks | [docs/map/issues.md](../map/issues.md) |

## Rules that must not be broken

### Map

1. **True coordinates never leave Postgres for the map.** The backend reads data only through `db.rpc()` calls to `map_stations` and `map_filter_options`. Never query a table, and never return `Longitude`, `Latitude` or `CoordinateLocation` from any route. Every point the API serves comes from a database function that runs it through `map_private.mask_point`: 250–500 m off, stable per id, rounded to 4 decimals.
2. **Anon key only.** `Config` accepts only a publishable key or an anon JWT (an allowlist) and refuses everything else at startup. Don't turn it back into a denylist. The one place a service-role key is used is `scripts/smoke_supabase.py --check-coordinates`, which prompts for it (or reads it from standard input in CI) and never stores it. Never take it as an argument, or put it in `.env`, a test or a log.
3. **No contact data, ever.** No names, emails or notes from `Contacts`, `StationContact` or any `*Notes` column, in any layer, property, detail or log.
4. **Fail closed.** If masking isn't configured (no Vault secret, or one under 32 characters), `map_stations` raises, the API returns `503 masking_unavailable`, and the frontend shows an error. Never fall back to unmasked or approximate-in-Python points. A database row that doesn't parse (`parse_station_row`) fails the whole response as a 502. Never skip it or send it half-built.
5. **Allowlisted columns.** A new public field means a reviewed migration changing the function's `returns table`. Its pgTAP tests check the exact column list, and `supabase/tests/03_anon_rls.test.sql` checks the anon function allowlist.
6. **Landmarks are public places only.** `layers/landmarks.ts` draws a few fixed, unmasked points from code constants (the Science Center). Never put a station or any other sensitive location there.
7. **Don't imply precision.** Keep zoom capped at 14 (`MAX_ZOOM` in `map/map.ts`), and keep "Approximate location" in the popup.

### Database (in the internal repo)

1. **Migrations are the only way to change the schema.** Add a new file in `supabase/migrations/`. Never edit a migration that has been merged: it has already run on the hosted project. Fix it with a new migration.
2. **Never push to the hosted project by hand.** The `database-deploy.yml` workflow is the only path. Supabase CLI 3 targets the *local* database unless given `--remote`, so don't add `--remote` to schema commands.
3. **Anon gets nothing by default.** Every table has RLS on with no anon policies. A function anon can execute must be on the allowlist in `03_anon_rls.test.sql`, which is a decision to review.
4. **Masking secrets and service-role keys are never committed**, and never printed by a script or test.

## Workflow

### Branches, commits and PRs

- Never commit to `main`. Branch as `<area>/<topic>`, for example `map/landmark-toggle` or `docs/reorganize`.
- Commit subjects follow `<type>/<Section>: <summary> (<section> <version>). <One sentence on what and why>.`
  - Types: `feature`, `fix`, `security`, `tests`, `docs`, `chore`, `plan`.
  - Example: `feature/Map fit button (map 1.7.5). Adds a button under the zoom buttons that fits the view to every marker drawn.`
- One commit per plan step, and one PR per chunk of a plan. Each commit has its changelog entry and version bump in it.
- Before committing, run whichever of these the change touches (CI runs them all):

  | Area | Commands (from the repo root) |
  | --- | --- |
  | Map frontend | `npm run lint`, `npm run format:check`, `npm test`, `npm run build` |
  | Map backend | `npm run lint:backend`, `npm run test:backend` (enforces 95% coverage) |

  The map's integration tests and the masking check need the local database, so they run in the internal repo.

### Versioning and changelogs

Every change gets a changelog entry, in the changelog of the section it changes:

| Changelog | Covers |
| --- | --- |
| [docs/map/CHANGELOG.md](../map/CHANGELOG.md) | `map/`, the `map_*` database functions, and the map's CI jobs. `map/backend/pyproject.toml` keeps the same version (also run `uv lock` so `uv.lock` matches). Kept identical to the internal repo's copy. |
| [docs/CHANGELOG.md](../CHANGELOG.md) | This repo's own setup: the root files, CI, `render.yaml` and the docs outside `docs/map/` |

Versions are `xx.yy.zz`:
- `xx` is a major feature.
- `yy` is a step or commit toward a major feature, such as a step of a written plan.
- `zz` is a small update: a revision to a plan midway, user feedback, a fix.

An entry is `## x.y.z — YYYY-MM-DD`, then a short summary of what changed and why, then **Files changed**, a list of every file the commit touches. A change that spans sections gets an entry in each. If a section has no changelog, build one from the commit history.

### Plans

A major change gets a plan document in `docs/map/` before work starts. Each step names its version. As steps land, record anything the implementation decided that the plan didn't say. When the plan is done:
1. Move what's still true and useful into the section's `README.md`, `issues.md`, or this file.
2. Delete the plan. Git keeps it, and the changelog says where it went.

### Issues

`docs/map/issues.md` lists known gaps, accepted risks and planned work. When you defer something or accept a risk, add it there with the reason. When you fix one, remove it and say so in the changelog.

## Code style

### Everywhere

- Every code file starts with a brief comment giving its role and how to use it. In Python that's a module docstring. In TypeScript it's a `/** @fileoverview ... */` block.
- Every function and class has a docstring with its arguments and a usage example, including test functions. Classes get at least a one-line summary.
- Code should broadly follow object-oriented design and the SOLID principles where they fit. Each module has one job, and depends on abstractions (the map's `Layer` and `Database` protocols) rather than on Supabase directly.
- Prefer clear names and small functions over comments. A comment explains *why*, not what.
- No new dependency without a reason. Say what it's for in the changelog.

### Python (`map/backend`)

- PEP 8 and Google's Python style guide, enforced by ruff (`pyproject.toml`: line length 100, rule sets `E W F I N D UP B`, Google docstring convention).
- Google-style docstrings: `Args:`, `Returns:`, `Raises:`, plus a `Usage:` example.
- Managed with uv. Run things through `uv run`.

### TypeScript and Angular (`map/frontend`)

- The Angular v22 style guide and Google's TypeScript style guide.
- Standalone components, signals for state, and the `inject()` function.
- Prettier: 100 columns, single quotes (`map/frontend/.prettierrc`). ESLint from the root `eslint.config.js`. Run `npm run format` and `npm run lint` before committing.
- JSDoc with `@param`, `@return` and usage, with no types in the JSDoc.
- Never build markup from data. Use Angular templates or `textContent`, never `innerHTML` with database values.
- Install packages from the repo root only (npm workspaces). Never run `npm install` inside an app folder.

## Visual style

The map follows the **SSSC Brand & Style Guide**. It's SSSC's document and isn't published here: ask a maintainer for a copy. If you keep it at `docs/SSSC Style Guide .indd.pdf`, `.gitignore` keeps it out of git. The rules below are what the apps take from it.

### Palette

The hex values are `--sssc-*` tokens in `map/frontend/src/styles.scss`.

| Color | Hex | Kind | Use |
| --- | --- | --- | --- |
| Ocean Blue | `#284782` | Primary | Small text and labels, links, focus rings, checkboxes |
| Tidepool Teal | `#297a86` | Primary | Headings and accents |
| Deep Ink | `#0a343a` | Primary | Body text. Shadows are Deep Ink at low opacity. |
| Earth Brown | `#a76d4f` | Secondary | The map's 4px panel top bars |
| Summer Yellow | `#fcd26f` | Secondary | Hover tints (the map uses `#fdf3d9`) |
| Rainforest Green | `#81c566` | Secondary | Data colors |
| Rusty Red | `#eb6f47` | Secondary | Data colors. Errors use the darker `#a8401f`. |
| Aquarium Blue | `#00b2ad` | Secondary | Data colors |
| Off-white | `#fdfcf7` | Neutral | Map panel backgrounds (at 92% opacity) |

- **Primary colors carry the page. Secondary colors are accents**, taking up no more than about 20% of a page.
- **Text meets 4.5:1 contrast.** Small text is Ocean Blue or Deep Ink. Brown, yellow and green go on bars, fills and markers, not on text. A darker or lighter shade of a palette color is fine where the original isn't readable; never introduce an off-palette hue.
- **Data colors are checked for color blindness.** The map's role palette (`BRAND_ROLE_COLORS` in `map/frontend/src/app/layers/registry.ts`) is in an order checked with a simulator, and the first three are the safest. Reordering it means repeating that check. Color is never the only signal: legends and titles carry the labels.

### Typography

- The brand's typefaces are **Museo** (headers and body), **Museo Sans** (display) and **Museo Sans Condensed** (subheaders). They're licensed, so no font files are in the repo.
- **Map:** free stand-ins, self-hosted with `@fontsource` packages: Roboto Slab for body text and popups, Nunito Sans 900 for headings, and Encode Sans Condensed 700 for small UPPERCASE labels.
- Fonts are self-hosted, never loaded from a CDN, so the CSP's `font-src 'self'` holds.
- Running text stays at a readable width (about 65 characters).

### Map look

The map follows the SSSC marine debris map, in the brand's earth palette.
- A full-screen map with every control floating on top of it.
- **One panel style:** off-white at 92%, a 1px warm border (`#d9cdbf`), a **4px Earth Brown bar along the top edge**, a soft Deep Ink shadow, and 5–8px corners.
- **Layout:** filters top left, as separate floating boxes, with the summary bar beside them. The chart is top right (about 320px), the legend bottom right with the SSSC logo button below it, and the zoom, fit, landmark and basemap buttons bottom left. Positions come from shared size tokens on `:root` in `map/frontend/src/styles.scss`, never from pixel offsets set by hand.
- **Markers are circles**, or pies for several roles, never pins: a circle reads as "around here", which suits masked locations. Inactive stations are drawn at reduced opacity with a gray outline.
- **Below 768px**, the filters go behind a "Filters" button and the chart is hidden.
- Honest names: the basemaps are "Satellite" and "Street map".

### Accessibility

- Every control has a label. A visually hidden one is fine where the design has none.
- Everything works with the keyboard alone, with visible focus rings. Markers are focusable, and modals can be opened and closed from the keyboard.
- Decorative SVG is hidden from screen readers, and there's a text version beside it (the chart's list).
- Check a visual change at phone width, and with a color-blindness simulator when it adds or reorders colors.

### Content-Security-Policy

The map site is served with a strict CSP from `render.yaml`: scripts only from the site itself, and images, fonts and API calls only from listed hosts. A new outside host (tiles, fonts, an API) must be added there. After a visual change, serve the production build with those headers and check the browser console for CSP errors (see [render_deployment.md](../render_deployment.md)).

## Writing docs

- Plain English. Short sentences, active voice, and one idea per paragraph. Say what something does and why. Leave out marketing words and filler.
- Put code identifiers, file paths and commands in backticks. Link to files with relative links.
- Use a table to compare things, a numbered list for steps, and a short example for anything abstract.
- Every README has at least a **quickstart**, **setup instructions** and a **directory guide**. When you add a folder, update the directory guide that covers it.
- Docs live in `docs/`, by section. Code READMEs (`map/README.md` and those under it) explain how to run and change the code beside them. Don't repeat the same explanation in both: link to it.

## Map context

### Layout

```
map/backend/src/backend/
  __init__.py      create_app(config, database, layers), get_config, main
  config.py        Config from env / map/backend/.env; refuses service-role keys
  db.py            Database protocol, SupabaseDatabase (10 s timeout), error translation
  errors.py        {"error": {code, message}}; 502 / 503 / 500 never leak causes
  http_hooks.py    Cache-Control (public on 200 layer responses, no-store otherwise), request log
  api.py           /api/health, /api/layers, /features, /features/<int:id>
  layers/base.py   Layer protocol, FilterDef/FilterOption/StyleBy/Detail, parse_filters
  layers/stations.py   the stations layer: _RPC_PARAMS and _OPTION_BUILDERS per filter
  layers/__init__.py   REGISTRY (manifest order), get_layer(s)
map/backend/tests/  fakes.py (FakeDatabase, FakeLayer), test_*.py, test_integration.py (-m integration)
map/frontend/src/app/
  core/models.ts       types mirroring docs/map/api.md exactly (snake_case, readonly)
  core/map-api.ts      MapApi, filterParams, describeApiError
  core/map-state.ts    signals: manifest, filters (setFilter applies implies), layerLoads, reload
  map/                 MapView: draws visible layers via an effect; empty and error states
  layers/              registry.ts (styles and sizes, BRAND_ROLE_COLORS), style-by.ts, markers.ts,
                       popup.ts, landmarks.ts, svg-slices.ts
  filter-panel/, legend/, status-badge/
  map-controls/        zoom, fit, landmark and basemap buttons; owns the basemap (basemaps.ts)
  info/                SSSC logo button and "About this map" modal
  summary/             summary bar and the breakdown donut (Angular template, never string markup)
```

### Conventions

- **Layers own the content.** Wording, fields, filters and display formatting live in the backend layer module. The frontend must not know layer or filter names. The only exception is optional styles in `layers/registry.ts`.
- **Properties are display-ready** (`"Yes"`/`"No"`/`"Unknown"`, `"—"` for a missing code), plus `muted`, plus the `style_by` property only when it applies.
- **Filters:** a filter is a `FilterDef` mapped to a function parameter in `_RPC_PARAMS`, with options from `map_filter_options` built in `_OPTION_BUILDERS`. Unset filters aren't sent to the RPC. Query parsing (`base.py`) refuses unknown or invalid parameters with a 400 that names them.
- **Frontend safety and accessibility:** popups are built with `textContent`, and marker SVG takes only palette constants, so database values never become markup. Markers are keyboard-focusable, and their titles name the roles while coloring is active.
- **Tests:** backend tests always build the app with an explicit `Config` and fakes, and fixture rows mirror real function output. Frontend tests use a fake `MapApi` and real Leaflet in jsdom. The internal repo's CI runs the integration tests and the masking check against a local stack.
- **The API contract** is [docs/map/api.md](../map/api.md). Keep `core/models.ts` in step with it.

### Gotchas

- **Empty results without the secret.** `map_stations` with filters that match nothing can return `[]` without raising even when the masking secret is missing. Don't treat an empty result as proof that masking is configured.
- **Upstream deprecation warnings.** supabase-py 2.33 triggers `timeout`/`verify` deprecation warnings in postgrest-py, which pytest ignores on purpose (see `pyproject.toml`).
- **Locally, `vault.secrets` belongs to `supabase_admin`.** To test a missing masking secret by hand, rename it as `supabase_admin` and rename it back afterwards. `npm run db:reset` also restores it.
- **CI's local stack needs auth.** Supabase CLI 3.x leaves the keys out of `supabase status` unless auth (`gotrue`) is running, so don't exclude it in CI.

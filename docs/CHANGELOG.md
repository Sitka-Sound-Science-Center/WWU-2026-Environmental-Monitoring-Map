# Changelog

Changes to this repo's own setup: the root files, CI, `render.yaml`, and the docs outside `docs/map/`. Map changes are in [map/CHANGELOG.md](map/CHANGELOG.md).

## 1.0.1 — 2026-12-11

Adds the license: the Apache License 2.0, with the Sitka Sound Science Center as copyright holder. `LICENSE` is the license's text, unchanged, so GitHub recognizes it. `NOTICE` holds the copyright line, and says that the Science Center's name and logo aren't licensed (the License's section 6). The README gets a License section, and the root `package.json` names the license.

**Files changed**
- `LICENSE` (new), `NOTICE` (new)
- `README.md`, `package.json`, `package-lock.json`, `docs/AI/CLAUDE.md`
- `docs/CHANGELOG.md`

## 1.0.0 — 2026-12-11

The public repository for the map. It copies the map (at map 1.7.7) and its docs from SSSC's internal repository, which stays the home of the database, the data portal and development, so Render can publish the map from a repo anyone can read. Left out on purpose: the portal and its Edge Functions, the database migrations, seed data and deploy workflows, and the internal repo's `historic/` folder, which has old project URLs and staff contact details.

- `map/` and `docs/map/` are copied unchanged, except for links to files that stay internal, which now name the internal repository.
- The root `package.json` has only the map workspace and the map's scripts. Deno and the Supabase CLI are dropped, since nothing here uses them. `package-lock.json` is pruned to match, with no version changes.
- `render.yaml` has only `sssc-map-api` and `sssc-map`. The portal is still published from the internal repository's Blueprint.
- CI runs the frontend and backend jobs. The integration and masking checks need the local database, so they stay in the internal repository's CI.
- The docs are rewritten for a map-only repo: what belongs here and what never does (`docs/AI/CLAUDE.md`), and how to move the map's Render services over from the internal Blueprint (`docs/render_deployment.md`).

**Files changed**
- `.github/workflows/ci.yml`
- `.gitignore`
- `.nvmrc`
- `CLAUDE.md`
- `README.md`
- `docs/AI/CLAUDE.md`
- `docs/CHANGELOG.md`
- `docs/README.md`
- `docs/map/` (all files)
- `docs/render_deployment.md`
- `eslint.config.js`
- `map/` (all files)
- `package-lock.json`
- `package.json`
- `render.yaml`

# Map Changelog

Versioning follows `xx.yy.zz` (see [docs/AI/CLAUDE.md](../AI/CLAUDE.md#versioning-and-changelogs)):
`xx` = major feature, `yy` = steps/commits toward a major feature, `zz` = small updates and revisions.

Older entries name documents that were removed in docs 1.0.0 (the plans, the security audit and the design references). Read them from git history, as [README.md](README.md#retired-documents) describes.

## 1.7.7 — 2026-12-11

Removes the author's personal email from `map/backend/pyproject.toml`, because the map is now also published in a public repository. The author's name stays. No code changes.

**Files changed**
- `map/backend/pyproject.toml`, `map/backend/uv.lock` (1.7.7)
- `docs/map/CHANGELOG.md`, `docs/map/README.md` (version)

## 1.7.6 — 2026-11-30

Feedback: the Science Center landmark is bigger, slightly translucent, and drawn on top, and it can be hidden.
- The logo marker is 56 px instead of 40 px, at 90% opacity, so a station beneath it still shows through.
- It's drawn above the station markers (`zIndexOffset` +1000, above a hovered station's rise), instead of beneath them. A station under the logo can't be clicked where the logo covers it.
- A **Hide Science Center** / **Show Science Center** button in the bottom-left controls, above the basemap toggle, removes or restores it. `MapControls` emits `toggleLandmarks`, and `MapView` keeps the landmarks in one layer group that it adds or removes. They start shown.
- The landmark's popup sentence is now the Science Center's mission statement.
- CI: the integration job no longer excludes auth (`gotrue`) when starting the local stack. Supabase CLI 3.x leaves the keys out of `supabase status` without it, so the job had been failing since 2026-11-26, on `main` too.

**Files changed**
- `map/frontend/src/app/layers/landmarks.ts`, `landmarks.spec.ts`, `map/frontend/src/styles.scss`
- `map/frontend/src/app/map-controls/map-controls.ts`, `.html`, `.scss`, `.spec.ts`
- `map/frontend/src/app/map/map.ts`, `map.html`, `map.spec.ts`
- `map/backend/pyproject.toml`, `map/backend/uv.lock` (1.7.6)
- `map/README.md`, `map/frontend/README.md`
- `.github/workflows/ci.yml`
- `documentation/map/map_app_plan.md`, `documentation/map/CHANGELOG.md`

## 1.7.5 — 2026-11-25

Feedback: a fit button under the zoom buttons ("Fit all markers on screen") fits the view to every marker drawn, following the filters and keeping markers clear of the panels. It's disabled while nothing is drawn. `MapControls` emits `fitAll`, and `MapView` fits through the same padded fit as the first view (`fitTo`, now shared by both).

**Files changed**
- `map/frontend/src/app/map-controls/map-controls.ts`, `.html`, `.scss`, `.spec.ts`
- `map/frontend/src/app/map/map.ts`, `map.html`, `map.spec.ts`
- `map/backend/pyproject.toml`, `map/backend/uv.lock` (1.7.5)
- `map/README.md`, `map/frontend/README.md`
- `documentation/map/map_app_plan.md`, `documentation/map/CHANGELOG.md`

## 1.7.4 — 2026-11-25

Feedback: a fixed landmark at the Sitka Sound Science Center (834 Lincoln Street), drawn with the SSSC logo in a white circle with a Deep Ink ring. Its popup gives the name, a sentence and a link to sitkascience.org.
- `layers/landmarks.ts` holds the landmarks as code constants. They aren't a backend layer and aren't masked, because they're public places, not monitoring data.
- The landmark is keyboard-focusable and named by its title. It's drawn beneath the station markers and doesn't count toward fitting the view.
- The logo is served from the site, so the CSP doesn't change. Checked on both basemaps at zoom 14 with no CSP errors.

**Files changed**
- `map/frontend/src/app/layers/landmarks.ts`, `landmarks.spec.ts` (new)
- `map/frontend/src/app/map/map.ts`, `map.spec.ts`, `map/frontend/src/styles.scss`
- `map/backend/pyproject.toml`, `map/backend/uv.lock` (1.7.4)
- `map/frontend/README.md`, `documentation/CLAUDECODE/map_context.md`, `documentation/map/security_audit.md`
- `documentation/map/map_app_plan.md`, `documentation/map/CHANGELOG.md`

## 1.7.3 — 2026-11-25

Feedback: the SSSC logo button now has a visible "About this map" label under it, on a small panel background so it stays readable over satellite imagery. The label is the button's accessible name, replacing the `aria-label`.

**Files changed**
- `map/frontend/src/app/info/info.html`, `info.scss`, `info.ts`, `info.spec.ts`
- `map/backend/pyproject.toml`, `map/backend/uv.lock` (1.7.3)
- `documentation/map/map_app_plan.md`, `documentation/map/CHANGELOG.md`

## 1.7.2 — 2026-11-25

Docs only: `station_categories.md` (since docs 1.0.0, [The station categories filter](adding_layers.md#the-station-categories-filter) in `adding_layers.md`), a short guide to how the station categories filter relates to the database. Using the demo stations, it covers how each type's list of measurements is derived from `Stations` and `StationObservations` (the union over the type's stations; nothing is configured). The worked example is the Air quality monitor type: air temperature, PM2.5 and relative humidity, though only one monitor records all three. It also covers a measurement shared by two types, the OR and AND rules, and what to change in the data to change the filter. The examples were checked against the local stack.

**Files changed**
- `documentation/map/station_categories.md` (new)
- `documentation/README.md`, `map/README.md`, `documentation/CLAUDECODE/map_context.md`, `documentation/map/CHANGELOG.md`

## 1.7.1 — 2026-11-25

Plan only: the open question on Esri's imagery terms is settled. The maintainer reviewed Esri's terms for a public, non-commercial map and judged the satellite basemap's use allowed, with Esri's attribution shown. map_app_plan.md has no open questions left.

**Files changed**
- `documentation/map/map_app_plan.md`, `documentation/map/security_audit.md`, `documentation/map/CHANGELOG.md`

## 1.7.0 — 2026-11-25

Step 24 of map_app_plan.md: the summary bar and the station types chart. This completes the style and revisions steps (19–24).
- **A generic `breakdown` on a layer's manifest entry:** `{property, title, values: [{value, label}], fallback_label}`. Each feature carries `property` as one value.
  - Stations break down by `station_type`, taken from the parsed `StationRow.station_type_id` (step 20), titled "Station types", with values from `station_types`.
  - A backend test checks that every feature's value is listed or null.
- **`summary/`:**
  - **Summary bar,** right of the filter menu: "STATIONS: n" and "INACTIVE: n", from the layer's title and `muted_label` and the counts `MapState` already tracks.
  - **Chart panel,** top right: a donut with one slice per type present and the total in the middle. A list under it gives each type's color, name and count. Slices use the brand palette, and each has a `<title>`.
  - Type names come from the database, so the donut is an Angular template with bound attributes and text, never markup built as a string.
  - Both follow the filters. On narrow screens only the summary bar shows.
- **Slice geometry** moved out of `markers.ts` into `layers/svg-slices.ts`, shared by the pie markers and the donut.
- **Checked:**
  - backend unit tests (292), frontend tests (169, coverage thresholds met), lint, format
  - against the local stack with the demo data: the integration tests (8/8), the smoke script and the masking check (34 stations, offsets 248–495 m)
  - the production build served with the `render.yaml` headers: no CSP errors
  - by eye at 1280px and 390px: the counts add up, and the chart follows the categories filter

**Files changed**
- `map/backend/src/backend/layers/base.py`, `map/backend/src/backend/layers/stations.py`
- `map/backend/tests/fakes.py`, `test_layer_base.py`, `test_stations.py`, `test_integration.py`
- `map/backend/pyproject.toml`, `map/backend/uv.lock` (1.7.0)
- `map/frontend/src/app/summary/` (new: `summary-bar.ts`, `.html`, `.scss`, `chart-panel.ts`, `.html`, `.scss`, `breakdown.ts`, `breakdown.spec.ts`, `summary.spec.ts`)
- `map/frontend/src/app/layers/svg-slices.ts`, `svg-slices.spec.ts` (new), `markers.ts`, `registry.ts`
- `map/frontend/src/app/core/models.ts`, `map/frontend/src/app/core/map-state.ts`
- `map/frontend/src/app/map/map.ts`, `map.html`, `map.scss`, `map.spec.ts`
- `documentation/map/api.md`, `documentation/map/adding_a_layer.md`, `documentation/map/security_audit.md`, `documentation/CLAUDECODE/map_context.md`
- `map/README.md`, `map/frontend/README.md`
- `documentation/map/map_app_plan.md`, `documentation/map/CHANGELOG.md`

## 1.6.0 — 2026-11-25

Step 23 of map_app_plan.md: station markers and role colors (design review: "Increase size of pie charts for stations", and the brand palette).
- **Sizes:** single-color markers go from radius 7 to 9, and pies from 7 to 13 (`radius` and the new `pieRadius` in `registry.ts`). Anchors and legend swatches follow.
- **Role palette:** `BRAND_ROLE_COLORS` replaces `OKABE_ITO`. The order is Ocean Blue, Summer Yellow, Earth Brown, Rainforest Green, Rusty Red, Tidepool Teal, checked with a color-blindness simulation, and a unit test pins it.
- **Default marker:** Summer Yellow with a Deep Ink outline. Pies keep white lines between slices and get the same outline. Inactive markers keep 50% opacity and the gray outline, and the fallback stays `#9E9E9E`.
- **Popups:** the station name (the first popup field) is the title, in Roboto Slab 800 and Ocean Blue, followed by uppercase condensed labels and their values. The "Approximate location" note stays. Popups are still built from DOM nodes.
- **Checked:**
  - frontend tests (148, coverage thresholds met), lint, format
  - on the dev server with the demo data, Demo Harbor Institute chosen, near Sitka: pies of two and three slices, and the legend matching. Through Chrome's protanopia, deuteranopia and tritanopia simulation, the first three roles stay distinct. Under protanopia the fourth and fifth drift toward them, as the simulation predicted (see the plan's note).

**Files changed**
- `map/frontend/src/app/layers/registry.ts`, `markers.ts`, `popup.ts`, `layers.spec.ts`, `style-by.spec.ts`
- `map/frontend/src/app/legend/legend.ts`, `legend.html`, `legend.scss`, `legend.spec.ts`
- `map/frontend/src/app/map/map.spec.ts`, `map/frontend/src/styles.scss`
- `map/backend/pyproject.toml`, `map/backend/uv.lock` (1.6.0)
- `documentation/map/api.md`, `documentation/map/adding_a_layer.md`, `map/frontend/README.md`, `documentation/CLAUDECODE/map_context.md`
- `documentation/map/map_app_plan.md`, `documentation/map/CHANGELOG.md`

## 1.5.0 — 2026-11-25

Step 22 of map_app_plan.md: the brand theme and layout, after the marine debris map (design review: "style focuses more on the browns, yellows, greens, and ocean blue of the style guide").
- **Theme (`styles.scss`):**
  - the brand tokens and the map's roles for them
  - self-hosted fonts from `@fontsource`, Latin subsets only: Roboto Slab, Nunito Sans 900, Encode Sans Condensed 700
  - the shared `.map-panel` look: off-white, a warm border, a 4px Earth Brown top bar, a soft Deep Ink shadow
  - Ocean Blue labels, focus rings and checkboxes
- **Filter menu, top left:**
  - Each control floats as its own box. Dropdowns show "All projects" or "All organizations" as their visible label, with a hidden `<label>` for screen readers.
  - The categories tree is a boxed section with an uppercase heading. "Clear filters" stays.
  - Below 768px the menu collapses behind a "Filters" button.
- **`map-controls/`, bottom left:**
  - Custom + and − buttons replace Leaflet's zoom control, and they're disabled at the zoom limits.
  - The basemap toggle starts on Esri World Imagery and switches to OpenStreetMap. It's labelled with the view it switches to, and both stop at zoom 14.
  - Tile URLs and attributions are constants in `basemaps.ts`.
- **`info/`, bottom right:** the SSSC logo (a new 144px copy, `public/sssc-logo-144.jpeg`) is a button named "About this map".
  - It opens a modal saying what the map shows, where the data comes from and who to contact, with fixed text. It says locations are approximate without giving a distance.
  - The status badge moved into the modal.
  - Focus moves in, Tab stays inside, Esc or a click outside closes it, and focus returns to the button.
- **Legend:** the reference's panel style, headed "Legend", above the logo. Error and empty messages are panels, and they keep `role="alert"` and `role="status"`.
- **Fit padding** is measured from the panels' rendered sizes (`map/fit-padding.ts`), not fixed numbers.
- **CSP:** `render.yaml` adds `https://server.arcgisonline.com` to the map site's `img-src`. Fonts and the logo are served from the site. The build still has no inline script.
- **Checked:**
  - frontend tests (146, coverage thresholds met; new specs for the controls, the modal and the fit padding), lint, format, the production build
  - the production build served with the `render.yaml` headers in headless Chrome: no CSP errors with both basemaps, the fonts, the logo and the modal, at 1280px and 390px wide

**Files changed**
- `map/frontend/src/styles.scss`, `map/frontend/package.json`, `package-lock.json` (`@fontsource/roboto-slab`, `@fontsource/nunito-sans`, `@fontsource/encode-sans-condensed`)
- `map/frontend/public/sssc-logo-144.jpeg` (new)
- `map/frontend/src/app/map-controls/` (new: `basemaps.ts`, `map-controls.ts`, `.html`, `.scss`, `.spec.ts`)
- `map/frontend/src/app/info/` (new: `info.ts`, `.html`, `.scss`, `.spec.ts`)
- `map/frontend/src/app/map/map.ts`, `map.html`, `map.scss`, `map.spec.ts`, `fit-padding.ts` (new), `fit-padding.spec.ts` (new)
- `map/frontend/src/app/filter-panel/filter-panel.ts`, `.html`, `.scss`, `.spec.ts`
- `map/frontend/src/app/legend/legend.html`, `legend.scss`, `legend.spec.ts`, `map/frontend/src/app/status-badge/status-badge.scss`
- `render.yaml`
- `map/backend/pyproject.toml`, `map/backend/uv.lock` (1.5.0)
- `map/README.md`, `map/frontend/README.md`, `documentation/CLAUDECODE/map_context.md`, `documentation/map/security_audit.md`
- `documentation/map/map_app_plan.md`, `documentation/map/CHANGELOG.md`

## 1.4.0 — 2026-11-25

Step 21 of map_app_plan.md: the station categories filter (design review: "filter by station type" and "station categories filter, ex. types of weather station by what they measure"). It replaces the station type and observation type filters.
- **A generic `tree` filter type.** An option can have `children` (`{value, label}`). The value is parent ids and `parent:child` pairs, `?station_category=1,2:7`.
  - The backend parses each token into a typed `TreePair`: exactly `id` or `id:id`, ASCII digits, both ids positive and at most the bigint maximum, blanks ignored, duplicates dropped, at most 100. Anything else is a 400 that names the filter without repeating the value.
- **Stations layer:** one `station_category` filter, "Station categories", built from `station_categories`. It's sent as `p_categories`, JSON built from the parsed pairs. `station_type` and `observation_type` are gone and are now unknown parameters (400).
- **Migration `20261125120000_map_stations_drop_type_arrays.sql`** drops `p_station_types` and `p_observation_types`, leaving `map_stations(p_project, p_organization, p_categories, p_station)`, with its grants restated. Deploy backend 1.4.0 before or with it.
- **Frontend:**
  - `models.ts` gains the `tree` type, `FilterChild` and `TreeChoice`, and `filterParams` writes tree choices as `parent` or `parent:child` tokens.
  - The filter panel draws each type as a checkbox with a disclosure button that lists what stations of that type measure. Ticking a type sends it alone and clears its measurement ticks. Ticking measurements narrows the type, which shows as partly ticked. Ticking every measurement sends the type alone. The panel still knows no layer by name.
  - `tree-filter.ts` (the tick rules) and `core/filter-values.ts` (type guards and the token) are new, with their own specs.
- **Checked:**
  - backend unit tests (291, 99.89% coverage), frontend tests (125, coverage thresholds met), lint, format, the production build
  - `npm run db:test` (228), `npm run db:lint`
  - against the local stack: the integration tests (8/8, one new), the smoke script and the masking check
  - with the demo data through the real backend: weather stations narrowed to wind speed return exactly the three that record it, and two entries combine as OR

**Files changed**
- `supabase/migrations/20261125120000_map_stations_drop_type_arrays.sql` (new), `supabase/tests/05_map_stations.test.sql`
- `map/backend/src/backend/layers/base.py`, `map/backend/src/backend/layers/stations.py`, `map/backend/src/backend/api.py`, `map/backend/src/backend/errors.py`
- `map/backend/tests/test_layer_base.py`, `map/backend/tests/test_stations.py`, `map/backend/tests/test_integration.py`
- `map/backend/pyproject.toml`, `map/backend/uv.lock` (1.4.0)
- `map/frontend/src/app/core/models.ts`, `map/frontend/src/app/core/map-api.ts`, `map/frontend/src/app/core/map-api.spec.ts`
- `map/frontend/src/app/core/filter-values.ts`, `map/frontend/src/app/core/filter-values.spec.ts` (new)
- `map/frontend/src/app/filter-panel/filter-panel.ts`, `.html`, `.scss`, `.spec.ts`
- `map/frontend/src/app/filter-panel/tree-filter.ts`, `tree-filter.spec.ts` (new)
- `documentation/map/api.md`, `documentation/map/adding_a_layer.md`, `documentation/map/security_audit.md`, `documentation/map/supabase_plan.md`, `documentation/CLAUDECODE/map_context.md`
- `map/README.md`, `map/backend/README.md`, `map/frontend/README.md`, `supabase/README.md`
- `documentation/map/map_app_plan.md`, `documentation/map/CHANGELOG.md`

## 1.3.0 — 2026-11-25

Step 20 of map_app_plan.md, Supabase S8: station categories in the database, for the "station type, then what it measures" filter in step 21 (design review: "filter by station type" and "station categories filter, ex. types of weather station by what they measure").
- **Migration `20261125090000_s8_station_categories.sql`:**
  - `map_filter_options()` adds `station_categories`: each station type that has stations, with the observation types recorded at stations of that type, both by name.
  - `map_stations()` gains `p_categories jsonb` (`[{"type": 1}, {"type": 2, "observation": 3}]`; a station matches if any entry does) and returns `station_type_id`. `p_station_types` and `p_observation_types` stay until step 21.
  - It is dropped and recreated, with its grants restated: anon alone can execute it.
- **Fail closed:** the new `map_private.check_station_categories` parses `p_categories` before any row is read. It must be an array of at most 100 objects, each with `type` and optionally `observation` and nothing else, both positive whole numbers that fit a `bigint`. Anything else raises `22023 invalid station categories`, which the backend reports as a 502. No API role can execute the parser.
- **Backend:** `StationRow` and `parse_station_row` take `station_type_id` (a whole number or null; anything else is a 502). It isn't sent to the browser yet. The smoke script expects eight columns and six option lists.
- **pgTAP:** 25 new checks in `05_map_stations` and `06_map_filter_options` (235 in all), covering every kind of entry, entries combined with the other filters, and every kind of malformed entry.
- **Checked:** `npm run db:test` (235), `npm run db:lint` (no lint errors, no advisor findings), backend unit tests (264), and against the local stack: the integration tests (7/7), the smoke script, and the masking check (offsets 271–348 m). By hand as anon, `map_stations(p_categories => '[{"type": 1, "observation": 3}]')` returns only station 1.

**Files changed**
- `supabase/migrations/20261125090000_s8_station_categories.sql` (new)
- `supabase/tests/05_map_stations.test.sql`, `supabase/tests/06_map_filter_options.test.sql`
- `map/backend/src/backend/layers/stations.py`, `map/backend/tests/test_stations.py`
- `map/backend/scripts/smoke_supabase.py`, `map/backend/tests/test_smoke_supabase.py`
- `map/backend/pyproject.toml`, `map/backend/uv.lock` (1.3.0)
- `supabase/README.md`, `map/backend/README.md`
- `documentation/map/supabase_plan.md`, `documentation/map/security_audit.md`, `documentation/map/map_app_plan.md`, `documentation/map/CHANGELOG.md`

## 1.2.0 — 2026-11-25

Step 19 of map_app_plan.md: demo stations for checking the map by eye (design review: "add around 30 test stations to local db with diverse data entries to test visualization").
- **`supabase/seed_demo.sql`:** 30 fictional stations (ids 101–130) around Sitka, Juneau, Ketchikan, Petersburg, Haines and Yakutat. It covers:
  - six station types and thirteen observation types, including weather stations that measure only temperature, temperature and precipitation, or the full wind suite
  - five organizations and six projects, one with no stations
  - one organization holding one, two or three roles at a station, with all five roles in use
  - five inactive and two unknown-status stations, some with no code or no project, and a long name
  - close groups that overlap at zoom 10
- **`npm run db:demo`** (`supabase/scripts/seed-demo.mjs`) loads it into the running local database container in one transaction. It takes no arguments, can only reach the local container, and refuses to run if the container isn't up. `npm run test:scripts` now also runs its tests.
- **Not part of the tests:** it stays out of `[db.seed]`, so `db reset`, the pgTAP tests and CI never load it. Reset before `npm run db:test`.
- **Security:** only rows, with no roles, grants, functions or Vault secrets. Every name, point and note is fictional, and notes say only "Demo note".
- **Checked:** `npm run db:reset && npm run db:demo` loads it, and anon's `map_stations()` returns 34 stations (6 inactive, 2 unknown). A second `db:demo` fails and changes nothing. `npm run db:reset && npm run db:test` passes (210 tests).

**Files changed**
- `supabase/seed_demo.sql`, `supabase/scripts/seed-demo.mjs`, `supabase/scripts/seed-demo.test.mjs` (new)
- `package.json` (`db:demo`, `test:scripts`)
- `map/backend/pyproject.toml`, `map/backend/uv.lock` (1.2.0)
- `supabase/README.md`, `map/README.md`, `README.md`
- `documentation/map/map_app_plan.md`, `documentation/map/CHANGELOG.md`

## 1.1.5 — 2026-11-24

Plan only: map_app_plan.md's style and revisions steps (19–24) now follow the map security audit. This takes 1.1.5 because 1.1.3 (the Render Blueprint) and 1.1.4 (the audit) are on `chore/render-yml`, which these steps depend on and which should merge first.
- **Dependency:** the steps build on 1.1.4's `parse_station_row`, the capped filter errors, and the map site's CSP, so this branch is rebased onto `main` after `chore/render-yml` merges.
- **Security rules for every step:**
  - new query input is parsed into typed values
  - new `map_stations` columns go into `StationRow`
  - database functions stay `security definer`, with an empty search path and explicit grants
  - typed parameters only
  - no coordinates, contacts, notes or the masking range in new output
  - data reaches the page only through bindings or `textContent`
  - new outside hosts go into the CSP in the same commit
- **Per step:**
  - 19: `db:demo` can only reach the local container and loads only rows.
  - 20: `map_stations` parses `p_categories` itself (an array of at most 100 objects with only `type` and `observation`, positive bigints, anything else raises `22023`) and re-grants after the drop. `station_type_id` is parsed in `StationRow`.
  - 21: tree-filter tokens are parsed into typed pairs.
  - 22: adds Esri's tile host to `img-src`, and keeps tile URLs and the modal text as constants.
  - 24: the donut is an Angular template, because type names come from the database.
- **Elsewhere in the plan:** deployment is no longer listed as out of scope. Verification adds a CSP console check after steps 22 and 24, and the coordinate check after steps 20, 21 and 24. The Esri question notes that any replacement imagery host goes into the CSP.

**Files changed**
- `documentation/map/map_app_plan.md`, `documentation/map/CHANGELOG.md`

## 1.1.4 — 2026-11-24

A lightweight security audit before the first Render deploy (security_audit.md), covering parse don't validate, fail closed, and parameterized queries. There's no SQL built from strings anywhere in the map. Ten findings are fixed:
- **Masking secret (fail closed):** a new migration, `20261124070000_mask_point_secret_length.sql`, makes `mask_point` treat a Vault secret under 32 characters as missing. The same error means the same 503, so a weak secret can no longer let anyone recompute the offsets. pgTAP: 18 tests in `04_mask_point` (from 16). Its "different secret" case now uses a long enough secret.
- **Supabase key (fail closed):** `Config` now uses an allowlist, accepting only `sb_publishable_…` keys and legacy JWTs whose role is `anon`. Before, it refused only keys it recognized as secret, and accepted anything else.
- **Supabase URL (parse):** https only, except http to `localhost`, `127.0.0.1` and `::1`. A user name, password, query, fragment or malformed port is refused.
- **`CACHE_MAX_AGE` (parse):** plain ASCII digits from 0 to 86400. The same check applies to a `Config` built in code.
- **`map_stations` rows (parse, fail closed):** `parse_station_row` turns each row into a typed `StationRow`. Coordinates must be finite and in range, and roles must be integer ids. A row that doesn't parse, a result that isn't a list, or a detail row for another station fails the response as a 502. The log gives the station id only.
- **Oversized feature ids:** the detail route takes `int(max=2**63 − 1)`, so an id above a bigint is a 404 that never reaches the database. Before, it was a 502.
- **Request log:** control characters in the path are written as `\xNN`, so an encoded newline can't forge a log line.
- **Unknown-filter 400:** it repeats at most three parameter names, each cut to 40 characters.
- **API headers:** every response, errors included, sends `X-Content-Type-Options: nosniff` and `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`.
- **Map site CSP:**
  - `render.yaml` sends a Content-Security-Policy for `sssc-map`: scripts, styles, fonts and API calls from the site itself, and tiles from OpenStreetMap only.
  - The production build now has no inline script, because `angular.json` turns off `inlineCritical`. Strict `script-src 'self'` would otherwise block the inlined stylesheet loader.
  - No browser was available here, so the guide asks for a console check on the first deploy.
- **Docs:**
  - `render_deployment.md` gains "Security checks before the first deploy": migrations deployed, secret length, the smoke script with the coordinate check, the publishable key, and sign-ups off. It also gains the CSP console check and new troubleshooting rows.
  - `api.md`, `map/backend/README.md`, `supabase/README.md` and `CLAUDECODE/map_context.md` describe the new rules.
- **Dependencies:** `pip-audit` (backend production lockfile) and `npm audit --omit=dev` (map frontend) found no known vulnerabilities.
- **Tests:** 256 backend unit tests (from 202), at 99.88% coverage. 210 pgTAP tests pass, and the 99 frontend tests are unchanged.

**Files changed**
- New: `supabase/migrations/20261124070000_mask_point_secret_length.sql`, `documentation/map/security_audit.md`
- `map/backend/src/backend/config.py`, `api.py`, `http_hooks.py`, `layers/base.py`, `layers/stations.py`, `map/backend/pyproject.toml` (version), `map/backend/uv.lock`
- `map/backend/tests/test_config.py`, `test_stations.py`, `test_http_hooks.py`, `test_layer_base.py`, `test_api.py`, `test_smoke_supabase.py`; `supabase/tests/04_mask_point.test.sql`
- `map/frontend/angular.json`, `render.yaml`
- `documentation/render_deployment.md`, `documentation/map/api.md`, `documentation/README.md`, `documentation/CLAUDECODE/map_context.md`, `map/backend/README.md`, `supabase/README.md`, `documentation/map/CHANGELOG.md`

## 1.1.3 — 2026-11-23

Publishing on Render. ([`render.yaml`](../../render.yaml) and [render_deployment.md](../render_deployment.md).) This takes 1.1.3 because 1.1.1 and 1.1.2 are on `map/style-and-revisions`.
- **Production server:** gunicorn is now a dependency. It serves the new `backend.wsgi:app`, which sets up INFO logging in the dev server's format, so the request log lines reach Render's logs, and then builds the app from the environment. `LOG_FORMAT` in `backend/__init__.py` is shared by both entry points.
- **Blueprint, `sssc-map-api`:** a Python web service with root `map/backend`.
  - It builds with `uv sync --frozen --no-dev` and starts with `uv run --no-sync gunicorn --bind 0.0.0.0:$PORT --workers 2 backend.wsgi:app`.
  - Its health check is `/api/health`.
  - It runs Python 3.13.15 on the free plan.
  - `SUPABASE_URL` and `SUPABASE_KEY` are entered in the dashboard.
- **Blueprint, `sssc-map`:** a static site. It builds with `npm ci && npm run build -w map-frontend`. A rewrite sends `/api/*` to `https://sssc-map-api.onrender.com/api/*`, so the frontend keeps calling `/api` on its own address, as it does in development.
- **Deploys:** both services deploy when CI passes on `main` (`checksPass`). Build filters skip changes to tests, specs and Markdown.
- **Checked locally:**
  - A production-only install (`uv sync --frozen --no-dev`, in a separate environment) ran gunicorn against the local Supabase stack. `/api/health` returned 200, and the features route returned 4 features with `Cache-Control: public, max-age=300`.
  - The request log lines appeared.
  - The map's production build is at the blueprint's publish path.
  - The Render side (the rewrite to the API, Python 3.13.15 on Render, uv on Render) is checked on the first deploy, as [render_deployment.md](../render_deployment.md#after-the-first-deploy) describes.
- **Tests:** 202 backend unit tests (from 201): `test_wsgi.py`.

**Files changed**
- New: `render.yaml`, `documentation/render_deployment.md`, `map/backend/src/backend/wsgi.py`, `map/backend/tests/test_wsgi.py`
- `map/backend/pyproject.toml` (gunicorn, version), `map/backend/uv.lock`, `map/backend/src/backend/__init__.py` (`LOG_FORMAT`)
- `map/backend/README.md`, `map/README.md`, `README.md`, `documentation/README.md`, `documentation/map/CHANGELOG.md`

## 1.1.2 — 2026-11-23

Adds the SSSC logo, which settles the plan's logo question.
- **Logo:** `map/frontend/public/sssc-logo.jpeg` (1181×1240). The app serves it at `/sssc-logo.jpeg`. Nothing uses it yet.
- **Plan:** step 22's info button uses it, through a 144px-wide copy that the step adds. The logo is no longer an open question.

**Files changed**
- New: `map/frontend/public/sssc-logo.jpeg`
- `documentation/map/map_app_plan.md`, `documentation/map/CHANGELOG.md`

## 1.1.1 — 2026-11-23

Plan only: map_app_plan.md gains the style and revisions work (steps 19–24, `1.2.0`–`1.7.0`), from the design review (design_feedback.txt) and the marine debris map's styling (md_map_reference.md, with a screenshot).
- **Design language:** what's kept from the marine debris map, and what changes. The accents move from Tidepool Teal to Earth Brown, Ocean Blue and Summer Yellow. A station categories tree replaces the year and weight filters, and a "Station Types" donut replaces "Debris Categories". It also covers labels for screen readers, a layout that doesn't depend on hand-set pixel offsets, and a narrow-screen layout. The section lists the color tokens and draws the screen layout.
- **Steps:**
  - 19: demo stations in a separate seed file
  - 20 and 21: a station type → measurement filter, which needs a `map_stations` change
  - 22: brand theme and layout
  - 23: bigger markers, and role colors from the brand palette in an order checked with a color-blindness simulation
  - 24: summary bar and donut chart
- **Elsewhere in the plan:** the style parity item leaves After 1.0. The clustering item now notes what pie markers need. Clicking a chart slice is added to After 1.0. There are new Verification checks, and two open questions: Esri imagery terms, and which logo to use.

**Files changed**
- `documentation/map/map_app_plan.md`, `documentation/map/CHANGELOG.md`
- New: `documentation/map/design_feedback.txt`, `documentation/map/md_map_design_references/` (`md_map_reference.md`, `md_map_reference.png`)
## 1.1.0 — 2026-11-15

Full test coverage and CI for the map (testing_plan.md). Coverage is measured and enforced for both apps. CI now runs the backend's integration tests and the end-to-end masking check against a local Supabase stack on every PR.
- **Coverage gates:**
  - Backend: `pytest-cov`, measuring `src/` and `scripts/` with branch coverage, fails under 95%. It runs with `uv run pytest --cov`, `npm run test:backend`, and in CI.
  - Frontend: `@vitest/coverage-v8`, with thresholds in `angular.json` (statements 99%, branches 95%, functions 98%, lines 99%), enforced by `npm test`. Every `.ts` file under `src/` counts except specs and `main.ts`.
- **New CI job, Map integration (local Supabase):** starts Postgres, PostgREST, and the API gateway from `supabase/migrations` and `seed.sql`. Then it runs:
  - the 7 integration tests
  - `smoke_supabase.py --check-coordinates`: the anon key's access, plus no served point at its true location and every point 235–515 m from it

  It needs no secrets. It checks that the local URL and keys are set first, so the integration tests can't silently skip.
- **Smoke script:** `--service-key-stdin` reads the service-role key from standard input, for CI. The prompt is still the default, and the key still never goes on the command line. The key is now read before any check runs, and a missing key exits 2. The module docstring is now a raw string, so the usage lines show the `\` continuations as written.
- **Tests:**
  - Backend: 201 unit tests (from 161).
    - `test_smoke_supabase.py`: every check passing and failing, the masking comparison, argument parsing, how the key is read, the exit codes, and that the output contains no coordinates or keys.
    - `test_main.py`: the dev server's host and port, and that `PORT` matches the frontend proxy.
  - Frontend: 99 tests (from 89).
    - Fitting the view to the first features drawn, but not on later redraws. Checked by breaking `fitOnce` and watching the tests fail.
    - The app's providers and routes, including the redirect of unknown paths.
    - `style_by` with a non-list property, and `impliedBy` for a layer with nothing implied.
- **Coverage now:** backend 99.85%. Frontend 99.7% statements, 96.7% branches, 99.0% functions, 100% lines.
- **Dependencies:** `pytest-cov` 7.1 and `@vitest/coverage-v8` 5.1. Vitest moved from 5.0.5 to 5.1.0, within its existing `^5.0.0` range, to match the coverage provider.
- **Root scripts:** `test:backend` runs with coverage. `test:backend:integration` is new.
- **`map/frontend/src/app/map/map.ts`:** `FIT_MAX_ZOOM` is exported, for the tests.
- **Not verified locally:** the integration job's Supabase start-up (Docker wasn't running). Its first CI run is the check.
- **Later:** browser end-to-end tests (Playwright), listed in the plan.

**Files changed**
- `.github/workflows/ci.yml`
- `package.json`
- `package-lock.json`
- `README.md`
- `supabase/README.md`
- `map/README.md`
- `map/backend/README.md`
- `map/backend/pyproject.toml`
- `map/backend/uv.lock`
- `map/backend/scripts/smoke_supabase.py`
- `map/backend/tests/test_smoke_supabase.py`
- `map/backend/tests/test_main.py`
- `map/frontend/README.md`
- `map/frontend/package.json`
- `map/frontend/angular.json`
- `map/frontend/src/app/map/map.ts`
- `map/frontend/src/app/map/map.spec.ts`
- `map/frontend/src/app/app.config.spec.ts`
- `map/frontend/src/app/core/map-state.spec.ts`
- `map/frontend/src/app/layers/style-by.spec.ts`
- `documentation/map/testing_plan.md`
- `documentation/map/CHANGELOG.md`

## 1.0.0 — 2026-11-13

Map commit 18: documentation, and the **1.0 release** of the public map. Stations at masked locations, with popups, four filters (project, organization, station type, observation type), role colors and a legend, error and empty states, caching, and the database's privacy guarantees.
- **`documentation/map/api.md`:** the API contract as built: routes and caching, the manifest (filters, `implies`, `hint`, `style_by`), features, detail, every error code, and the masking guarantees with how to check them.
- **`documentation/map/adding_a_layer.md`:** how to change a layer's fields, filters, and colors, and how to add a layer end to end: the masking database function, the anon allowlist and pgTAP tests, the backend module, the registry, tests, optional styling, and checks against a real database.
- **`map/README.md`:** every section filled in, with Overview, Architecture, Troubleshooting (each error message and its fix), Testing (unit, integration, smoke script, coordinate check), and Development. The Quickstart now includes the local database and `.env` setup.
- **`documentation/CLAUDECODE/map_context.md`:** context for coding agents: the rules that must not be broken (masking, anon key only, no contact data, fail closed), the layout, conventions, and gotchas.
- **`documentation/README.md`:** its directory guide points to the new map docs.
- **`pyproject.toml`** is at `1.0.0`.
- **Verification before 1.0:** the unit tests (161 backend, 89 frontend), lint, and build pass. The integration tests (7/7) and the coordinate check (10/10, offsets 271–348 m) pass against the local stack. Running them against the hosted project is left to the maintainer, since it needs the hosted service-role key.

**Files changed**
- `documentation/map/api.md`
- `documentation/map/adding_a_layer.md`
- `documentation/CLAUDECODE/map_context.md`
- `documentation/README.md`
- `map/README.md`
- `map/backend/pyproject.toml`
- `map/backend/uv.lock`
- `documentation/map/map_app_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.21.0 — 2026-11-13

Map commit 17: hardening.
- **Caching:** successful layer responses (manifest, features, detail) send `Cache-Control: public, max-age=CACHE_MAX_AGE` (default 300). Health and every error send `no-store`, so a temporary 503 is never cached.
- **Request logging:** one line per request: method, path with query, status, and duration.
- **Integration tests:** 7 tests against a real Supabase project, run with `SUPABASE_URL=... SUPABASE_KEY=<anon> uv run pytest -m integration`. They're deselected by default, read only the environment, and assume nothing about the data. They passed against the local stack.
- **Smoke script:** `--check-coordinates` prompts for the service-role key, which is never an argument or stored, and checks that no point the live features route serves is at its true location, and that each is 250–500 m from it (235–515 m with rounding). Locally: offsets 271–348 m.
- **Frontend error state:** when the backend is down, the manifest or a layer fails, or masking is unavailable (503), a message over the map says what failed and why, with a Retry button. A failed reload clears that layer's old markers.
- **Tests:** 161 backend unit tests (from 150), plus 7 integration tests. 89 frontend (from 83): the error messages, Retry for a layer and for the manifest, clearing stale markers, and `MapState.reload`.
- **pytest:** ignores the two deprecation warnings supabase-py 2.33 triggers in postgrest-py for every client (`timeout`, `verify`). They can't be avoided from our side.
- **Checked live** on the dev server: each route's `Cache-Control`, including a `no-store` 503 with the Vault secret renamed, and the request log.

**Files changed**
- `map/backend/src/backend/http_hooks.py`
- `map/backend/src/backend/__init__.py`
- `map/backend/scripts/smoke_supabase.py`
- `map/backend/tests/test_http_hooks.py`
- `map/backend/tests/test_integration.py`
- `map/backend/pyproject.toml`
- `map/backend/uv.lock`
- `map/backend/README.md`
- `map/frontend/src/app/core/map-state.ts`
- `map/frontend/src/app/core/map-state.spec.ts`
- `map/frontend/src/app/map/map.ts`
- `map/frontend/src/app/map/map.html`
- `map/frontend/src/app/map/map.scss`
- `map/frontend/src/app/map/map.spec.ts`
- `map/frontend/src/app/map/error-message.ts`
- `map/frontend/src/app/map/error-message.spec.ts`
- `map/frontend/README.md`
- `documentation/map/map_app_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.20.1 — 2026-11-13

Plan update before the wrap-up.
- **After 1.0:** added "style parity with the marine debris map". It compares the palette, fonts, marker look, filter panel and legend styling, and control placement, then aligns them, keeping the role colors colorblind-safe. It lists the styling files it would touch. A link to the marine debris map is to be added when the item is picked up.
- **Verification:** recorded the hand check in a browser of steps 13–16 (filters, role pies, legend, and project → organization), which the automated tests couldn't cover visually.

**Files changed**
- `documentation/map/map_app_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.20.0 — 2026-11-13

Map commit 16: a project selects its managing organization. **Feature:** picking a project shows its stations, colored by the roles of the organization that runs it.
- **Backend:** each project option `implies` its `organization_id`. A test checks that a project and its organization reach `map_stations` together, which filters by the project and colors by the organization.
- **Frontend:** `MapState.setFilter` applies an option's `implies` and records what it set. Changing or clearing the project clears the organization it implied, unless the user has set the organization by hand since (even to the same one). The organization dropdown stays editable. `impliedBy(layerId)` exposes the records.
- **Tests:** 150 backend (from 149). 83 frontend (from 74): implies applied, switched, and cleared, the user takeover, multiselect implies ignored, `clearFilters`, and the panel updating the organization dropdown.
- **Checked live** against the local stack.

**Files changed**
- `map/backend/src/backend/layers/stations.py`
- `map/backend/tests/test_stations.py`
- `map/backend/pyproject.toml`
- `map/backend/uv.lock`
- `map/frontend/src/app/core/map-state.ts`
- `map/frontend/src/app/core/map-state.spec.ts`
- `map/frontend/src/app/filter-panel/filter-panel.spec.ts`
- `map/frontend/README.md`
- `documentation/map/map_app_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.19.0 — 2026-11-13

Map commit 15: organization filter with role colors. **Feature:** pick an organization to see its stations, colored by its role at each one.
- **Backend:** an `organization` select filter (passed as `p_organization`) and a `style_by` on `roles` ("Role"), active while an organization is chosen. Its values are the roles from `map_filter_options`, in RoleID order. With an organization, each feature carries `properties.roles` (`[]` for none).
- **Frontend:**
  - Markers take Okabe–Ito colors in RoleID order while an organization is chosen: a solid circle for one role, a pie with one equal slice per role for several, and gray for none. Muted markers keep their slices but are greyed out.
  - A marker's title also names its roles, so the coloring isn't conveyed by color alone.
  - A new `legend/` shows the role colors and "No role with this organization" while an organization is chosen, plus "Inactive" whenever an inactive station is drawn.
  - The coloring rules are in a new `layers/style-by.ts`, and the palette (with optional per-role overrides) is in `registry.ts`.
- **Tests:** 149 backend (from 146): the organization parameter, `style_by` in the manifest, and `roles` only with an organization. 74 frontend (from 56): coloring rules, pie markers, the legend, and `MapView` coloring with role titles.
- **Checked live** against the local stack: organization alone and project plus organization returned the stations and roles from the interaction table.

**Files changed**
- `map/backend/src/backend/layers/stations.py`
- `map/backend/tests/test_stations.py`
- `map/backend/pyproject.toml`
- `map/backend/uv.lock`
- `map/backend/README.md`
- `map/frontend/src/app/core/map-state.ts`
- `map/frontend/src/app/layers/registry.ts`
- `map/frontend/src/app/layers/style-by.ts`
- `map/frontend/src/app/layers/style-by.spec.ts`
- `map/frontend/src/app/layers/markers.ts`
- `map/frontend/src/app/layers/layers.spec.ts`
- `map/frontend/src/app/legend/legend.ts`
- `map/frontend/src/app/legend/legend.html`
- `map/frontend/src/app/legend/legend.scss`
- `map/frontend/src/app/legend/legend.spec.ts`
- `map/frontend/src/app/map/map.ts`
- `map/frontend/src/app/map/map.html`
- `map/frontend/src/app/map/map.scss`
- `map/frontend/src/app/map/map.spec.ts`
- `map/frontend/README.md`
- `map/README.md`
- `documentation/map/map_app_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.18.0 — 2026-11-13

Map commit 14: project filter. **Feature:** pick a project to see only its stations, and see at a glance which projects have none.
- **Backend:** a `project` select filter, listed first, with every project by name. Projects with no stations carry `hint: "No stations"`. The value is passed as `p_project`.
- **Frontend:** the filter panel shows an option's hint after its label: "Project Empty — No stations" in a dropdown, and a muted tag in a checkbox list. When the selected project has a hint and no stations come back, the map says "No stations are associated with Project Empty."
- **Tests:** 146 backend (from 143): the project parameter, hinted options, and a single value only. 56 frontend (from 54): hint display in both control types, and the hinted empty message.
- **Checked live** against the local stack: each project returned its seed stations, and the empty project has the hint.

**Files changed**
- `map/backend/src/backend/layers/stations.py`
- `map/backend/tests/test_stations.py`
- `map/backend/pyproject.toml`
- `map/backend/uv.lock`
- `map/backend/README.md`
- `map/frontend/src/app/filter-panel/filter-panel.ts`
- `map/frontend/src/app/filter-panel/filter-panel.html`
- `map/frontend/src/app/filter-panel/filter-panel.scss`
- `map/frontend/src/app/filter-panel/filter-panel.spec.ts`
- `map/frontend/src/app/map/empty-message.ts`
- `map/frontend/src/app/map/empty-message.spec.ts`
- `documentation/map/map_app_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.17.0 — 2026-11-13

Map commit 13: station type and observation type filters. **Feature:** filter stations by type and by what they observe.
- **Backend:** the stations layer has `station_type` ("Station type") and `observation_type` ("Observes") multiselect filters. Their options come from one `map_filter_options` call. Selected values are passed as `p_station_types` and `p_observation_types`, and unset filters aren't sent. `pyproject.toml` is at `0.17.0` (it had stayed at `0.14.0` through the frontend-only steps).
- **Frontend:**
  - `filter-panel/` renders a control for each filter in the manifest: a dropdown with "All" for a select, a checkbox list for a multiselect, and a checkbox for a boolean. It has a "Clear filters" button and no layer-specific code.
  - `MapState` gains `setFilter` (an empty list means no filter) and `clearFilters`. `MapView` redraws when they change.
  - An empty result shows "No stations match these filters."
- **Tests:** 143 backend (from 135): filters → RPC params, invalid filters refused before any database call, and manifest options. 54 frontend (from 39): the filter panel's controls and values, `MapState` filters, the empty message, and `MapView` redrawing and showing the empty state.
- **Checked live** against the local stack: each filter combination returned the expected seed stations.
- **Also:** the 0.16.0 entry and the plan's step 12 note now record the hand check in a browser (the seeded stations showed up).

**Files changed**
- `map/backend/src/backend/layers/stations.py`
- `map/backend/tests/test_stations.py`
- `map/backend/pyproject.toml`
- `map/backend/uv.lock`
- `map/backend/README.md`
- `map/frontend/src/app/core/map-state.ts`
- `map/frontend/src/app/core/map-state.spec.ts`
- `map/frontend/src/app/filter-panel/filter-panel.ts`
- `map/frontend/src/app/filter-panel/filter-panel.html`
- `map/frontend/src/app/filter-panel/filter-panel.scss`
- `map/frontend/src/app/filter-panel/filter-panel.spec.ts`
- `map/frontend/src/app/map/map.ts`
- `map/frontend/src/app/map/map.html`
- `map/frontend/src/app/map/map.scss`
- `map/frontend/src/app/map/map.spec.ts`
- `map/frontend/src/app/map/empty-message.ts`
- `map/frontend/src/app/map/empty-message.spec.ts`
- `map/frontend/README.md`
- `map/README.md`
- `documentation/map/map_app_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.16.0 — 2026-11-12

Map commit 12: stations on the map as waypoints, with popups. **Feature:** stations show up at their masked locations, inactive ones greyed out, and show their name, code, and active status when clicked.
- **`core/map-state.ts`:** `MapState` holds signals for the manifest and its load status, filter values by layer, and each layer's load status (count or error). `visibleLayers` lists the `default_visible` layers.
- **`map/` (`MapView`):** loads the manifest, then fetches and draws each visible layer. It redraws a layer when its filters change, and cancels in-flight requests. It fits the view to the first features drawn. Zoom is capped at 14, because the points are approximate. The placeholder Sitka marker is gone.
- **`layers/registry.ts`:** a marker style per layer id (stations navy), with a default for any other layer.
- **`layers/markers.ts`:** keyboard-focusable SVG markers with a title. Muted features are drawn at 50% opacity with a gray outline.
- **`layers/popup.ts`:** the popup lists the layer's `popup_fields` with their values, then "Approximate location". It's built as text nodes, so database values can't inject markup.
- **`status-badge/`:** the backend health badge, now its own component, with `role="status"`.
- **Removed:** Leaflet's default-icon setup and `src/assets.d.ts`, which are no longer needed.
- **Tests:** 39 frontend tests (from 15):
  - `MapView` with a fake API and a real Leaflet map in jsdom: markers per visible layer, muting, popup on click, the zoom cap, and a failed load recorded with no markers
  - `MapState`: loading, errors, visible layers, and filters
  - `StatusBadge`
  - styles, markers (including no markup injection), and popups
- **Checked** with `npm run dev:map` against the local Supabase stack, through the dev proxy, and by hand in a browser: the seeded test stations show up on the map.
- **Docs:** the map and frontend READMEs (quickstart: stations need the backend's Supabase settings; directory guides), and the plan's step 12 note.

**Files changed**
- `map/frontend/src/app/core/map-state.ts`
- `map/frontend/src/app/core/map-state.spec.ts`
- `map/frontend/src/app/layers/registry.ts`
- `map/frontend/src/app/layers/markers.ts`
- `map/frontend/src/app/layers/popup.ts`
- `map/frontend/src/app/layers/layers.spec.ts`
- `map/frontend/src/app/map/map.ts`
- `map/frontend/src/app/map/map.html`
- `map/frontend/src/app/map/map.scss`
- `map/frontend/src/app/map/map.spec.ts`
- `map/frontend/src/app/status-badge/status-badge.ts`
- `map/frontend/src/app/status-badge/status-badge.html`
- `map/frontend/src/app/status-badge/status-badge.scss`
- `map/frontend/src/app/status-badge/status-badge.spec.ts`
- `map/frontend/src/styles.scss`
- `map/frontend/src/assets.d.ts` (deleted)
- `map/frontend/README.md`
- `map/README.md`
- `documentation/map/map_app_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.15.0 — 2026-11-12

Map commit 11: frontend models and API client.
- **`core/models.ts`:** TypeScript types for the whole API contract: `LayerManifest`, `FilterDef` and `FilterOption` (with `implies` and `hint`), `PopupField`, `StyleBy`, GeoJSON `Feature` and `FeatureCollection`, `Detail`, the error body, and `ApiError`. Field names match the JSON, and every field is read-only.
- **`core/map-api.ts`:** `MapApi` with `health()`, `layers()` (unwraps `{layers}`), `features(layer, filters)`, and `detail(layer, id)`. It replaces `services/api.ts`, which is deleted.
- **`filterParams`:** turns filter values into the query parameters the backend parses. Lists are comma-joined, booleans become `true`/`false`, and null or empty values are left out.
- **`describeApiError`:** reduces any failure to `{status, code, message}`: the API's own code (such as `masking_unavailable`), `network_error`, `http_error`, or `unknown_error`.
- **`MapView`** now uses `MapApi` for the health badge. No visible change.
- **Tests:** 15 frontend tests (from 2). `map-api.spec.ts` uses `HttpTestingController` to check each route's URL and parameters, the manifest unwrap, layer-id encoding, error pass-through, parameter building, and error descriptions.
- **Docs:** the map and frontend README directory guides (`core/` replaces `services/`), and the plan's step 11 note.

**Files changed**
- `map/frontend/src/app/core/models.ts`
- `map/frontend/src/app/core/map-api.ts`
- `map/frontend/src/app/core/map-api.spec.ts`
- `map/frontend/src/app/services/api.ts` (deleted)
- `map/frontend/src/app/map/map.ts`
- `map/frontend/README.md`
- `map/README.md`
- `documentation/map/map_app_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.14.0 — 2026-11-12

Map commit 10: the stations layer, the first layer the API serves.
- **`layers/stations.py`:** `features()` calls `map_stations` and returns each station as a Point at its masked location. Properties: `name`, `code` (`"—"` when null or empty), `active` (`"Yes"`, `"No"`, `"Unknown"`), and `muted` (`true` for inactive stations). Popup fields: Station, Code, Active. Location note: "Approximate location". Muted label: "Inactive".
- **Detail:** `/api/layers/stations/features/<id>` calls `map_stations` with `p_station`. It returns the same three fields in one "Overview" section, or 404. Its raw `data` holds `code` and `is_active`, and no coordinates.
- **Registry:** `REGISTRY` now lists the stations layer. It has no filters yet, so query parameters are a 400 until step 13.
- **Tests:** 135 (from 119). `test_stations.py` uses rows shaped like `map_stations` output from the local stack. It covers properties, muting, missing codes, no raw-column leaks, the manifest entry, detail and 404, and `MaskingUnavailableError` → 503 with no features. The default test app now registers no layers.
- **Checked live** on the local stack with the dev server: the manifest, 4 masked features, detail, 404, and a 503 while the Vault secret was renamed.
- **Docs:** the backend README's intro and directory guide, and the plan's step 10 note. `pyproject.toml` is at `0.14.0`.

**Files changed**
- `map/backend/src/backend/layers/stations.py`
- `map/backend/src/backend/layers/__init__.py`
- `map/backend/tests/test_stations.py`
- `map/backend/tests/test_api.py`
- `map/backend/tests/conftest.py`
- `map/backend/pyproject.toml`
- `map/backend/uv.lock`
- `map/backend/README.md`
- `documentation/map/map_app_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.13.0 — 2026-11-12

Map commit 9: the layer framework and its generic routes.
- **`layers/base.py`:**
  - the `Layer` protocol: static `id`, `title`, `default_visible`, `location_note`, `muted_label`, `popup_fields`, `filters`, `style_by`, plus `options(db)`, `features(db, filters)`, and `detail(db, id)`
  - manifest types (`PopupField`, `FilterDef`, `FilterOption` with `implies` and `hint`, `StyleBy`, `StyleValue`, `LayerOptions`) and detail types (`Detail`, `DetailSection`, `DetailField`, `Link`), each serializing to the API contract
  - filter parsing, and the `point_feature` and `feature_collection` helpers
- **Filter parsing:**
  - Ids are ASCII whole numbers up to the bigint maximum.
  - A multiselect takes repeated or comma-separated values, de-duplicated, up to 100. A boolean takes `true`/`false`/`1`/`0`.
  - A blank value means no filter.
  - An unknown parameter, an invalid value, or two values for a single-value filter is a 400 with a message naming the parameter.
- **`layers/__init__.py`:** an empty `REGISTRY`, plus `get_layer` and `get_layers`. `create_app(config, database, layers)` copies the registry into the app and refuses duplicate or non-URL-safe layer ids.
- **Routes:**
  - `/api/layers` returns `{"layers": [...]}`. With no layers, it doesn't touch the database.
  - `/api/layers/<layer>/features` returns a GeoJSON `FeatureCollection`.
  - `/api/layers/<layer>/features/<int:id>` returns a detail, or 404.
  - Unknown layers and features are a JSON 404. Database failures inside a layer keep their 502 or 503.
- **Design:** filter options and `style_by` values come from a new `options(db)` method, called only for the manifest. The features route parses filters from the static definitions, with no extra database call.
- **Tests:** 119 (from 55). `tests/fakes.py` adds `FakeDatabase` and `FakeLayer`. `test_layer_base.py` covers parsing per type, serialization, and manifest building. `test_api.py` covers each route against the fakes, filters reaching the layer, 400s, 404s, 502/503 pass-through, and registry validation. Checked by hand: a throwaway layer over `map_stations` on the local stack returned the expected stations for each filter combination.
- **Docs:** the backend README has a "Layers and routes" section and an updated directory guide. `map/README.md`'s directory guide is updated. The plan's step 9 notes what was decided. `pyproject.toml` is at `0.13.0`.

**Files changed**
- `map/backend/src/backend/__init__.py`
- `map/backend/src/backend/api.py`
- `map/backend/src/backend/layers/__init__.py`
- `map/backend/src/backend/layers/base.py`
- `map/backend/tests/conftest.py`
- `map/backend/tests/fakes.py`
- `map/backend/tests/test_api.py`
- `map/backend/tests/test_layer_base.py`
- `map/backend/pyproject.toml`
- `map/backend/uv.lock`
- `map/backend/README.md`
- `map/README.md`
- `documentation/map/map_app_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.12.0 — 2026-11-12

Map commit 8: database access, errors, and the `/api` blueprint.
- **`db.py`:** a `Database` protocol with `rpc(name, params)`, and `SupabaseDatabase`, the only code that imports `supabase`, with a 10-second timeout. The masking error (`P0001`, "location masking is not configured") becomes `MaskingUnavailableError`. Every other Supabase error, timeout, or connection failure becomes `UpstreamError`, with the cause logged on the server only. `get_database()` creates the client on first use and keeps it in `app.extensions`. Without Supabase settings, it raises `DatabaseNotConfiguredError`.
- **`errors.py`:** every error is `{"error": {"code", "message"}}`. HTTP errors keep their status (`bad_request`, `not_found`, `method_not_allowed`, ...). `UpstreamError` is 502, `MaskingUnavailableError` and `DatabaseNotConfiguredError` are 503, and anything else is 500 `internal_error`, logged with its traceback. 5xx responses never include the cause.
- **`api.py`:** a Blueprint at `/api`. `/api/health` moved into it unchanged.
- **`create_app(config=None, database=None)`:** registers the blueprint and error handlers, and accepts a fake database for tests. The dev server now logs at INFO.
- **`scripts/smoke_supabase.py`:** with the configured anon key, checks that `Stations` and `Contacts` refuse with permission denied (an empty result fails too), that `mask_point` is unreachable, and that `map_stations` (exactly seven columns) and `map_filter_options` (exactly five lists) answer. It prints no data. Locally, all 5 checks passed with both the publishable key and the legacy anon JWT. With a temporary `grant select on "Stations" to anon`, it failed as it should. Against the hosted project with its anon key, all 5 passed.
- **Naming:** the plan's `MaskingUnavailable` is `MaskingUnavailableError`, for PEP 8 and ruff N818. The plan is updated to match.
- **Tests:** 55 (from 29). `test_db.py` covers success and parameters, each error translation (shaped like what supabase-py raised against the local stack), logged-not-leaked details, the timeout, and lazy creation. `test_errors.py` covers each status and code, that no detail leaks, JSON 404 and 405, the 400 message passing through, and traceback logging. Against the live local stack, with the Vault secret renamed, `map_stations` raised `MaskingUnavailableError`.
- **Docs:** the backend README has "Database access and errors" and "Smoke test" sections and an updated directory guide. `map/README.md`'s directory guide is updated. The plan's step 8 notes what was decided. `pyproject.toml` is at `0.12.0`.

**Files changed**
- `map/backend/src/backend/__init__.py`
- `map/backend/src/backend/api.py`
- `map/backend/src/backend/config.py`
- `map/backend/src/backend/db.py`
- `map/backend/src/backend/errors.py`
- `map/backend/scripts/smoke_supabase.py`
- `map/backend/tests/test_db.py`
- `map/backend/tests/test_errors.py`
- `map/backend/pyproject.toml`
- `map/backend/uv.lock`
- `map/backend/README.md`
- `map/README.md`
- `documentation/map/map_app_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.11.0 — 2026-11-12

Map commit 7: backend config and dependencies.
- **Config:** `backend/config.py` adds a frozen `Config` with `supabase_url`, `supabase_key`, and `cache_max_age` (default 300 s), read from `SUPABASE_URL`, `SUPABASE_KEY`, and `CACHE_MAX_AGE`. In development it also loads `map/backend/.env`, and real environment variables win. Missing or blank Supabase settings are allowed, so the app boots and `/api/health` still works.
- **Refused at startup:** a `CACHE_MAX_AGE` that isn't a whole number of seconds or is negative, a `SUPABASE_URL` without `http(s)://`, and any service-role or secret key (`sb_secret_…`, or a JWT with `role: service_role`). The map backend must only use the anon key.
- **App factory:** `create_app(config=None)` stores the Config in `app.config["MAP_CONFIG"]`, and `get_config()` returns it. With no Config, it reads the environment.
- **Dependencies:** added `python-dotenv`, and moved `pytest` into the `dev` group (now 9.2.0). `pyproject.toml` is at `0.11.0` to match this changelog, with a real description.
- **`.env.example`:** the three variables, with local-stack defaults and a warning to use only the anon key.
- **Tests:** 29 (from 1). `conftest.py` builds apps with an explicit `Config`, so tests never read a real `.env`. A `clean_env` fixture unsets and restores the variables. New tests cover defaults, whitespace and blanks, validation, accepted and refused keys, `.env` loading with the environment winning, a missing `.env`, and `create_app` with and without a Config. Checked by hand: the dev server starts unconfigured and answers health, and refuses to start with a secret key.
- **Docs:** `map/backend/README.md` has a Configuration section and an updated directory guide. `map/README.md` has a Configuration section. The plan's step 7 notes what was decided.

**Files changed**
- `map/backend/src/backend/__init__.py`
- `map/backend/src/backend/config.py`
- `map/backend/.env.example`
- `map/backend/tests/conftest.py`
- `map/backend/tests/test_config.py`
- `map/backend/tests/test_health.py`
- `map/backend/pyproject.toml`
- `map/backend/uv.lock`
- `map/backend/README.md`
- `map/README.md`
- `documentation/map/map_app_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.10.1 — 2026-11-12

`supabase/README.md` now points developers who are new to the database to the new [deployment guide](../deployment_guide.md). That guide is logged in the portal and authentication changelogs.

**Files changed**
- `supabase/README.md`
- `documentation/map/CHANGELOG.md`

## 0.10.0 — 2026-11-12

Supabase step S7: deploy and drift-check workflows. Merging to `main` and approving the deploy is now the only path for schema changes to reach the hosted database.
- **Deploy (`database-deploy.yml`):** runs after the `Database` workflow passes for a push to `main`, on the commit that passed. **Plan** dry-runs the push and lists the pending migrations in the job summary, and stops if none are pending. **Deploy** waits for approval in the `supabase-production` environment. It then pushes the migrations, checks that every migration is on both sides, and runs the security advisors against the hosted database. One deploy runs at a time. It never pushes the seed, `--include-all`, custom roles, or Vault secrets (`--skip-vault`).
- **Drift check (`database-drift.yml`):** nightly at 10:17 UTC, and by hand. It fails if the migration history differs, if the hosted `public` or `map_private` schema differs from the migrations (a non-empty `db diff`), or if a security advisor reports an error. The summary shows the drift SQL and the advisor findings.
- **Guards (`.github/scripts/supabase_ci.mjs`):** before each job, checks that the database URL belongs to the project in `SUPABASE_PROJECT_ID` and isn't local. After each command, it checks that the CLI reports the hosted database as its target, then writes the summary and decides pass or fail.
- **Fewer, smaller secrets than the plan:** no Supabase access token. Every command connects with a database URL, so neither workflow runs `supabase link`. Drift checks and the deploy's dry run connect as `ci_drift_check`, a role that can read the catalog and the migration history but no table data, and can't write. The plan had `pg_read_all_data`, which can read every row. Hosted connections require TLS. Secrets are set only on the steps that use them.
- **Checked locally with CLI 3.1.0:** URL targets, the JSON output of each command, `db diff` exiting 0 on drift (hence the script's check), the role's access, and `PGSSLMODE`.
- **Hosted setup (done 2026-11-12):** `ci_drift_check` was created on the hosted project, and its privileges were confirmed from the catalog. The Session pooler accepts it over TLS. Both GitHub environments were set up. Run by hand as `ci_drift_check` before merging, the schema diff found no differences and the advisors reported no errors.
- **Docs:** `supabase/README.md` now has the environments, the role, the merge-and-approve workflow, fixing drift, and restoring from backups, and no longer says to push from a laptop. Marked S7 done in the plan. S7 took `0.10.0`, so map commits 7–17 in `map_app_plan.md` each moved up one `yy` (`0.11.0`–`0.21.0`). Added `.github/` to the root README's directory guide.

**Files changed**
- `.github/workflows/database-deploy.yml`
- `.github/workflows/database-drift.yml`
- `.github/scripts/supabase_ci.mjs`
- `supabase/README.md`
- `README.md`
- `documentation/map/supabase_plan.md`
- `documentation/map/map_app_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.9.0 — 2026-11-12

Supabase step S6: `public.map_filter_options`, the options for the public map's filter dropdowns.
- **Function:** one call returns a jsonb object with five lists: `projects` (every project by name, with its `organization_id` and `station_count`), `organizations`, `station_types`, `observation_types` (each by name), and `roles` (by id, the order the map assigns colors in). An empty table gives `[]`, not `null`.
- **Organizations:** listed when they hold a role at a station *or* manage a project. The plan listed only those with a role. But choosing a project fills in its managing organization, which must then be in the dropdown. On its own, an organization with no role shows an empty map.
- **Privacy:** only ids, names, `organization_id`, and `station_count` come out. Notes fields are never returned. The function doesn't touch coordinates and works without the Vault secret.
- **Access:** `security definer` with an empty `search_path`. Execute is revoked from `PUBLIC`, `anon`, and `authenticated`, then granted to `anon` alone. Added to the S3 test's anon allowlist, which now holds both map functions.
- **Tests:** new pgTAP tests check the definition and privileges. As anon, they check each list's exact contents and order, including the empty project's `station_count` of 0 and the organization with no role that manages a project. They also check that an organization with neither isn't listed, that `station_count` follows inserts, that an empty table gives `[]`, and that no notes key, notes text, or coordinate field appears at any depth. Finally, they check that it works without the secret and that `authenticated` can't call it.
- **Docs:** marked S6 done in the plan and updated its SQL and tests for the organization rule. The organization filter in `map_app_plan.md` now uses the same rule. `supabase/README.md` lists `map_filter_options` with `map_stations`.

**Files changed**
- `supabase/migrations/20261113024359_s6_map_filter_options.sql`
- `supabase/tests/06_map_filter_options.test.sql`
- `supabase/tests/03_anon_rls.test.sql`
- `supabase/README.md`
- `documentation/map/supabase_plan.md`
- `documentation/map/map_app_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.8.0 — 2026-11-12

Supabase step S5: `public.map_stations`, the public map's only way to read stations.
- **Function:** one call returns the map's stations with the filters applied: project, organization, station types, observation types, and one station for the detail route. `null` means "no filter", and an empty array matches nothing. It follows the org/project interaction table: the organization filters only when no project is given, and `roles` holds the organization's sorted role ids at each station (`{}` for none, `null` with no organization).
- **Privacy:** every point comes from `map_private.mask_point`, so true coordinates never leave Postgres. Only seven columns come out: `station_id`, `name`, `code`, `is_active`, `lon`, `lat`, and `roles`. Notes, elevation, the site, and true coordinates are never returned. With the Vault secret missing, any call that would return a station raises `location masking is not configured`.
- **Access:** `security definer` with an empty `search_path`. Execute is revoked from `PUBLIC`, `anon`, and `authenticated`, then granted to `anon` alone. It's the first function on the S3 test's anon allowlist.
- **Tests:** new pgTAP tests check the definition, the result columns, and the privileges. As anon, they check each row of the interaction table, the type filters (`null`, one, several, empty), `p_station`, that no point equals or sits near its true location, and that each point is exactly `mask_point`'s output whatever the filters. They also check that `authenticated` can't call it and that a missing secret raises.
- **Docs:** marked S5 done in the plan. The plan's S6 revoke now names `anon` as well, the same as S5. `supabase/README.md` lists the anon-callable functions.
- **Hosted secret:** the hosted `map_location_mask_secret` was created by hand on 2026-11-12. The plan's S4 note, `map_app_plan.md`, and the README's one-time steps now say it's done.

**Files changed**
- `supabase/migrations/20261113022518_s5_map_stations.sql`
- `supabase/tests/05_map_stations.test.sql`
- `supabase/tests/03_anon_rls.test.sql`
- `supabase/README.md`
- `documentation/map/supabase_plan.md`
- `documentation/map/map_app_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.7.0 — 2026-11-11

Supabase step S4: the masking secret and `map_private.mask_point`.
- **Masking:** `mask_point(id, lon, lat)` moves a point 250–500 m in a direction picked by `HMAC(secret, id)`, using PostGIS `ST_Project`, and rounds the result to 4 decimal places. The same id always gives the same point, so the offset can't be averaged away. The radius is fixed in the function, so no caller can ask for a smaller one.
- **Secret:** it's read from Supabase Vault (`map_location_mask_secret`) and never appears in the repo or a migration. On the hosted project it's created once by hand, and that still needs doing. Without it, `mask_point` raises `location masking is not configured`. The local seed creates a throwaway secret.
- **Lockdown:** the function lives in the new `map_private` schema, which isn't exposed through the API. Usage and execute are revoked from `PUBLIC`, `anon`, and `authenticated`. Only S5's `map_stations` will call it.
- **Tests:** new pgTAP tests check the function's definition and privileges. They check that every seeded station moves 235–515 m and never stays put, that output is deterministic, that the secret and the id both change the offset, and that a missing secret raises. They also check that anon and authenticated can't call it.
- **CI:** `map_private` is now linted in the `Database` workflow and `npm run db:lint`.
- **Docs:** marked S4 done in the plan. `supabase/README.md` lists the hosted one-time manual steps (the secret and the exposed-schemas check).

**Files changed**
- `supabase/migrations/20261112062156_s4_mask_point.sql`
- `supabase/tests/04_mask_point.test.sql`
- `supabase/seed.sql`
- `supabase/README.md`
- `.github/workflows/database.yml`
- `package.json`
- `documentation/map/supabase_plan.md`
- `documentation/map/map_app_plan.md`
## 0.6.1 — 2026-11-12

Fixed the hosted push commands in the docs. Since Supabase CLI 3, `db push` and `migration list` target the local Docker database unless given `--remote`. The documented `npx supabase db push` therefore went to the local database, and the push of S3 failed with a misleading `Remote migration versions not found` error. The hosted project wasn't touched.
- `supabase/README.md`: the "Workflow for a schema change" push step now uses `db push --remote --dry-run`, `db push --remote --yes`, and `migration list --remote`. It says how to check the `Target:` line, and what the misleading error means: don't run the `migration repair` the CLI suggests.
- `supabase_plan.md`: every hosted push in the steps and in S7 uses `--remote`, and `migration list --linked` (deprecated) is now `--remote`. S7 notes that each job should fail unless the CLI reports the hosted project as its target.
- Migration header comments still say `npx supabase db push`, because merged migrations aren't edited.

**Files changed**
- `supabase/README.md`
- `documentation/map/supabase_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.6.0 — 2026-11-11

Supabase step S3: row-level security for `anon`. The anon key is public, so the anon role can no longer touch any table.
- **Grants:** anon's privileges on every table and sequence in `public` are revoked, and so are `postgres`'s default privileges that gave anon access to new tables and sequences. An anon request for a table now fails with `permission denied` (HTTP 401) instead of returning `[]`.
- **RLS:** all 18 tables already had RLS on and no policies in the baseline, so anon reads already returned nothing and nothing could have relied on them. The migration still enables RLS on each table, to state the rule in one place.
- **Unchanged:** `authenticated` keeps its grants and is still blocked by RLS until the portal adds policies. anon keeps `USAGE` on schema `public`, which RPC calls need.
- **Tests:** new pgTAP tests read the catalog, so tables and functions added later are covered too. They check that every table has RLS on, anon has no table, column, or sequence privilege, new tables get no anon grant, no policy applies to anon or `PUBLIC`, and anon can execute no function in `public` outside an allowlist (empty until S5 and S6). As anon, selecting from every table, inserting a station, and using a sequence each raise a permission error.
- **Docs:** marked S3 done in the plan, with what the implementation found. S5 and S6 now say to add their function to the allowlist. Added an "Access rules for the anon role" section to `supabase/README.md`.

**Files changed**
- `supabase/migrations/20261112061116_s3_anon_rls.sql`
- `supabase/tests/03_anon_rls.test.sql`
- `supabase/README.md`
- `documentation/map/supabase_plan.md`
- `documentation/map/map_app_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.5.1 — 2026-11-10

Supabase step S2b: `StationSites` now handles location the same way as `Stations`. The difference between them was never intended.
- **Coordinates:** `StationSites.CoordinateLocation` is now a stored generated `geography(Point, 4326)` column built from `Longitude`/`Latitude`, and it can't be written directly. `Longitude` and `Latitude` have the same range checks as in `Stations`.
- **Uniqueness:** the old unique rule on the point was dropped with the column and not re-created, so two sites may now share a point.
- **Elevation:** `Elevation` is renamed `Elevation (FT)` to match `Stations`. It was already stored in feet.
- **Hosted data:** the hosted `StationSites` table was empty, so dropping the column lost nothing.
- **Seed:** added two sites. Stations 1 and 2 share site 1, and site 2 has no stations.
- **Tests:** new pgTAP tests check the new columns and their behavior. They also check that the location columns and range checks of `StationSites` and `Stations` match exactly, so a change to one table that isn't made to the other fails CI.
- **Docs:** updated `schema.md`, and marked S2b done in the plan.

**Files changed**
- `supabase/migrations/20261110172633_s2b_station_sites_coordinates.sql`
- `supabase/tests/02_station_sites_coordinates.test.sql`
- `supabase/seed.sql`
- `documentation/schema.md`
- `documentation/map/supabase_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.5.0 — 2026-11-10

Supabase step S2: foreign keys, identity fix, indexes, and station coordinates.
- **Delete rules:** every planned foreign key already existed. Seven cascaded deletes from lookup tables (roles, observation types, measurement units, device specifications) into the rows that used them. They now `restrict` or `set null`, as in the plan.
- **Identity fix:** the identity was dropped from the copied ID columns in the six linking tables (`StationID`, plus `SensorID` in `StationsToSensors` and `SensorsToSpecs`).
- **Indexes:** every foreign key not already covered by a primary key now has an index (16 in all).
- **Station coordinates:** `Stations.CoordinateLocation` is now a stored generated `geography(Point, 4326)` column built from `Longitude`/`Latitude`, so it can't drift and can't be written directly. `Longitude` and `Latitude` have range checks. On the hosted project, all 5 stations had a NULL `CoordinateLocation`, so dropping and re-adding the column lost nothing.
- **Seed:** no longer inserts `CoordinateLocation`, and linking-table inserts no longer use `overriding system value`.
- **Tests:** new pgTAP tests check the full set of foreign keys and their delete rules, the full set of identity columns, index coverage for every foreign key, and the coordinate column's type, sync, read-only behavior, and range checks.
- **Docs:** `schema.md` reflects the new coordinate column and the linking tables' ID columns. The plan's S2 section notes what the implementation found.
- **Plan:** added step S2b (map `0.5.1`) so `StationSites` handles coordinates the same way as `Stations`: the same generated `geography` column and range checks. It also renames `Elevation` to `Elevation (FT)` and drops the unneeded unique rule on its point. The hosted `StationSites` table was empty when this was written.

**Files changed**
- `supabase/migrations/20261110171451_s2_keys_identity_indexes_coordinates.sql`
- `supabase/tests/01_keys_identity_coordinates.test.sql`
- `supabase/seed.sql`
- `documentation/schema.md`
- `documentation/map/supabase_plan.md`
- `documentation/map/map_app_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.4.1 — 2026-11-10

Settled the Supabase plan's open question about station coordinates and added the fix to S2. `Longitude`/`Latitude` are the source of truth. `Stations.CoordinateLocation` becomes a stored generated `geography(Point, 4326)` column built from them, so the two can't drift apart and it now matches `StationSites`. S2 also adds longitude and latitude range checks, a query to find drifted rows before migrating, a seed update, and tests. `Elevation (FT)` stays a separate column.

**Files changed**
- `documentation/map/supabase_plan.md`
- `documentation/map/map_app_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.4.0 — 2026-11-09

Supabase step S1: CLI and baseline.
- Added the Supabase CLI as a root devDependency (`supabase@^3.1.0`, run with `npx supabase` or the new `db:start`, `db:stop`, `db:reset`, and `db:test` scripts) and ran `supabase init` at the repo root.
- Linked the hosted project and pulled the current schema, unchanged, as the baseline migration.
- Added `supabase/seed.sql`, a small fictional dataset with known IDs and coordinates (including a project with no stations, an organization with no roles, and an organization with two roles at one station), and a baseline pgTAP test that checks the tables, PostGIS, and the seed.
- Added `supabase/README.md` and the `supabase/` entry in the root README. The root README now lists Docker as a prerequisite for the local database and explains how to make Node 24 the nvm default.
- Regenerated `package-lock.json` with Node 24 and npm 11.
- Added a `Database` GitHub Actions workflow (`.github/workflows/database.yml`) that, for changes under `supabase/`, builds the database from the migrations and seed, runs the pgTAP tests, lints SQL functions, and runs the Supabase security advisors. On PRs, it also fails if a merged migration was edited, deleted, or renamed, or if a new migration sorts before the newest merged one. Added the `db:lint` script to match. Lint covers only the `public` schema, because PostGIS's functions in `extensions` report plpgsql_check errors that aren't ours.
- Added step S7 to the Supabase plan for a later commit: a deploy workflow (`supabase db push` after CI passes on `main`, with a dry-run summary and a required approval) and a nightly read-only drift check (migration history, schema diff, and security advisors against the hosted project).

**Files changed**
- `.github/workflows/database.yml`
- `documentation/map/supabase_plan.md`
- `documentation/map/map_app_plan.md`
- `package.json`
- `package-lock.json`
- `README.md`
- `supabase/config.toml`
- `supabase/.gitignore`
- `supabase/migrations/20261110000334_remote_schema.sql`
- `supabase/seed.sql`
- `supabase/tests/00_baseline.test.sql`
- `supabase/README.md`
- `documentation/map/CHANGELOG.md`

## 0.3.10 — 2026-10-31

Recorded the remaining map decisions in the plans:
- A station with several roles for one organization is drawn as a pie marker, with one slice per role.
- Inactive stations are greyed out, using a new generic `muted` feature property and a `muted_label` legend entry.
- The organization dropdown lists only organizations with a station role.
- Contact names are never shown to the public.
- `mask_point` now uses PostGIS `ST_Project` on `geography`, and the masking tests use `ST_Distance`.

Replaced the map plan's open questions with a single Supabase question: which of the two `Stations` coordinate columns is the source of truth.

**Files changed**
- `documentation/map/map_app_plan.md`
- `documentation/map/supabase_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.3.9 — 2026-10-31

Revised both plans after decisions on masking and Supabase:
- Masking uses the salted deterministic offset, at 250–500 m, applied in Supabase, with no stations exempt. The backend `LocationMasker` and its config are removed from the map plan.
- The Supabase steps are now commits 1–6 of the map plan (`0.4.0`–`0.9.0`) and are logged in this changelog. The map commits follow, from `0.10.0`, and `1.0.0` is now commit 18.
- Projects with no stations stay in the project dropdown, tagged "No stations", using a new `hint` on filter options and a per-project `station_count` from `map_filter_options()`. Selecting one shows a message on the map.
- Each Supabase step adds its own pgTAP tests (the separate test step is gone). `map_stations()` gains a `p_station` parameter for the detail route.
- `StationContact` keeps `StationID` as its sole key (one contact per station, by design).
- Resolved the open questions on changelogs, `StationContact`, empty projects, exemptions, Supabase setup, views, and the identity quirk.

**Files changed**
- `documentation/map/map_app_plan.md`
- `documentation/map/supabase_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.3.8 — 2026-10-31

Added a Supabase setup plan for the map, covering CLI migrations in the repo, foreign keys, the linking-table identity fix, indexes, RLS that blocks the anon role from reading any table, the masking secret in Vault, the `map_stations` and `map_filter_options` functions, and pgTAP tests. It lists how each step simplifies the map app plan's commits. The map plan's masking section now points to it.

**Files changed**
- `documentation/map/supabase_plan.md`
- `documentation/map/map_app_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.3.7 — 2026-10-31

Revised the plan with the 1.0 feature set: stations as waypoints at masked locations, popups with name, code, and active status, filters for station type, observation type, and project, and an organization dropdown that colors stations by role, which a project selection also sets. Added a location masking section (options, rules, and a recommendation) and a section on how the filters and colors interact. Split the work into 13 commits, from `0.4.0` to `1.0.0`. Moved the detail panel and layer control to a new "After 1.0" list, and fixed the schema link.

**Files changed**
- `documentation/map/map_app_plan.md`
- `documentation/map/CHANGELOG.md`

## 0.3.6 — 2026-10-30

Added a GitHub Actions CI workflow (`.github/workflows/ci.yml`) that runs on every pull request and on pushes to `main`:
- Frontend: ESLint (angular-eslint, `map` selector prefix), a Prettier format check, Vitest tests, and a production build.
- Backend: Ruff lint (PEP 8 and Google-style docstrings), a Ruff format check, and pytest.

Added the root npm scripts `lint`, `format`, `format:check`, `lint:backend`, and `test:backend`. Prettier reformatted `src/index.html`, with no behavior changes.

**Files changed**
- `.github/workflows/ci.yml`
- `eslint.config.js`
- `package.json`
- `package-lock.json`
- `map/backend/pyproject.toml`
- `map/backend/uv.lock`
- `map/frontend/src/index.html`

## 0.3.5 — 2026-10-26

Fixed the placeholder marker popup. It said "Western Washington University" even though the map has been centered on Sitka since 0.3.1, and now says "Sitka, AK".

**Files changed**
- `map/frontend/src/app/map/map.ts`

## 0.3.4 — 2026-10-26

Brought the existing map files in line with the rules in `documentation/CLAUDECODE/CLAUDE.md`:
- Added file headers and docstrings to all code. There are no behavior changes, and Prettier reformatted one import line.
- Added setup instructions and directory guides to the READMEs.
- Replaced the empty backend README and the Angular CLI boilerplate frontend README.
- Added a Conventions section to the plan.

**Files changed**
- `map/README.md`
- `map/backend/README.md`
- `map/backend/src/backend/__init__.py`
- `map/backend/tests/test_health.py`
- `map/frontend/README.md`
- `map/frontend/src/main.ts`
- `map/frontend/src/assets.d.ts`
- `map/frontend/src/app/app.config.ts`
- `map/frontend/src/app/app.routes.ts`
- `map/frontend/src/app/app.ts`
- `map/frontend/src/app/app.spec.ts`
- `map/frontend/src/app/map/map.ts`
- `map/frontend/src/app/services/api.ts`
- `documentation/map/map_app_plan.md`

## 0.3.3 — 2026-10-26

Revised the plan to cover both the frontend and the backend, and renamed it. The plan now centers on a generic layer system, so decisions about what goes on the map can be made later.

**Files changed**
- `documentation/map/flask_backend_plan.md` → `documentation/map/map_app_plan.md`

## 0.3.2 — 2026-10-26

Added a commit-by-commit plan for the Flask backend, which will serve Supabase station data to the Leaflet map.

**Files changed**
- `documentation/map/flask_backend_plan.md`

## 0.3.1 — 2026-10-21

Moved the map's initial view from WWU in Bellingham to Sitka, AK, and zoomed out from 14 to 10. (`089f45a`)

**Files changed**
- `map/frontend/src/app/map/map.ts`

## 0.3.0 — 2026-10-20

Added the map frontend and backend frame. The frontend is an Angular app with a Leaflet/OpenStreetMap map component and an `Api` service that calls the backend health check. The Flask backend has an `/api/health` endpoint on port 5001, and the dev server proxies `/api` to it. Added a root npm workspace with `dev:map`, `start:map`, and `backend:map` scripts, plus a backend health test. (`04b334f`)

**Files changed**
- `map/README.md`
- `map/backend/src/backend/__init__.py`
- `map/backend/tests/test_health.py`
- `map/frontend/.editorconfig`
- `map/frontend/.gitignore`
- `map/frontend/.prettierrc`
- `map/frontend/.vscode/extensions.json`
- `map/frontend/.vscode/launch.json`
- `map/frontend/.vscode/tasks.json`
- `map/frontend/README.md`
- `map/frontend/angular.json`
- `map/frontend/package.json`
- `map/frontend/proxy.conf.json`
- `map/frontend/public/favicon.ico`
- `map/frontend/src/app/app.config.ts`
- `map/frontend/src/app/app.html`
- `map/frontend/src/app/app.routes.ts`
- `map/frontend/src/app/app.scss`
- `map/frontend/src/app/app.spec.ts`
- `map/frontend/src/app/app.ts`
- `map/frontend/src/app/map/map.html`
- `map/frontend/src/app/map/map.scss`
- `map/frontend/src/app/map/map.ts`
- `map/frontend/src/app/services/api.ts`
- `map/frontend/src/assets.d.ts`
- `map/frontend/src/index.html`
- `map/frontend/src/main.ts`
- `map/frontend/src/styles.scss`
- `map/frontend/tsconfig.app.json`
- `map/frontend/tsconfig.json`
- `map/frontend/tsconfig.spec.json`
- Shared root files: `.gitignore`, `.nvmrc`, `.vscode/extensions.json`, `package.json`, `package-lock.json`

## 0.2.0 — 2026-10-20

Created the map backend as a uv Python project (Python 3.13) with Flask, Supabase, and pytest as dependencies. (`4b15438`)

**Files changed**
- `map/backend/.gitignore`
- `map/backend/.python-version`
- `map/backend/README.md`
- `map/backend/pyproject.toml`
- `map/backend/src/backend/__init__.py`
- `map/backend/uv.lock`

## 0.1.0 — 2026-10-20

Created the `map/` directory with a README outline. (`21f747c`)

**Files changed**
- `map/README.md`

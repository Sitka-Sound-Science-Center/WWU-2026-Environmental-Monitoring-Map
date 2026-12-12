# Map Frontend

Angular + Leaflet web map. Talks to the Flask API in [`../backend`](../backend/) through the dev proxy.

## Quickstart
From the **repo root**:

```sh
npm run dev:map      # frontend + backend together
# or frontend only:
npm run start:map
```

Open http://localhost:4200. The page reloads automatically when you edit source files.

## Setup
1. Install [Node.js](https://nodejs.org/) 24 (`nvm install && nvm use` in the repo root reads `.nvmrc`).
2. From the **repo root**, run `npm install`. Don't run it in this folder: the frontends share one `node_modules` through npm workspaces, and installing here creates a second lockfile.

You don't need the Angular CLI installed globally. Run it through npm from the repo root:

```sh
npm run ng -w map-frontend -- generate component component-name
npm run build -w map-frontend    # production build into dist/
npm test -w map-frontend         # Vitest unit tests, with coverage thresholds
```

## Testing
`npm test -w map-frontend` runs every spec (`src/**/*.spec.ts`) in jsdom, with coverage. The thresholds are under `coverageThresholds` in `angular.json` (statements 99%, branches 95%, functions 98%, lines 99%), and the run fails if coverage drops below them. Every `.ts` file under `src/` counts except the specs and `main.ts`. A file no spec loads counts as uncovered. To run without coverage, for example while working on one spec, add `--coverage=false`.

jsdom doesn't lay anything out, so elements have no size. Specs that need a sized map stub `clientWidth` and `clientHeight` (see "MapView fitting the view" in `src/app/map/map.spec.ts`).

## Directory Guide
| Path | Contents |
| --- | --- |
| `angular.json` | Angular CLI build, serve, and test configuration, including the coverage thresholds |
| `package.json` | This app's dependencies (installed from the repo root) |
| `public/` | Static assets copied as-is into the build |
| `src/main.ts` | Browser entry point |
| `src/styles.scss` | Global styles: the brand tokens (`--sssc-*` colors, the map's `--map-*` roles, fonts, layout sizes), the self-hosted fonts (`@fontsource`, Latin only), the shared `.map-panel` look (Earth Brown top bar), `.map-label`, `.visually-hidden`, and the marker, popup and attribution styles |
| `public/sssc-logo-144.jpeg` | The 144px-wide logo the info button shows. `sssc-logo.jpeg` (1181×1240) is the source. |
| `src/app/` | Root component (`app.ts`), routes (`app.routes.ts`), providers (`app.config.ts`) |
| `src/app/map/` | `MapView`: the Leaflet map. Draws each visible layer from the manifest, redraws it when its filters change, and shows an empty-state message (`empty-message.ts`) or an error with a Retry button (`error-message.ts`). Zoom is capped at 14. Lays out the corners (filter menu top left, controls bottom left, legend and logo bottom right) and fits the first features with padding measured from those panels (`fit-padding.ts`). |
| `src/app/core/` | `models.ts`: types for the API contract. `map-api.ts`: `MapApi` (health, layers, features, detail), `filterParams`, and `describeApiError`. `filter-values.ts`: type guards that tell id lists from tree choices, and a tree choice's `parent:child` token. `map-state.ts`: `MapState`, the shared signals (manifest, filter values, load status). `setFilter` applies an option's `implies` (a project sets its organization) and undoes it when that filter changes, unless the user has set the implied filter by hand. |
| `src/app/layers/` | How layers look: `registry.ts` (marker style per layer id, with a default: Summer Yellow, radius 9, pies radius 13; and the brand `style_by` palette, `BRAND_ROLE_COLORS`), `style-by.ts` (when `style_by` coloring applies and each feature's colors), `markers.ts` (SVG marker factory: solid, pie, and muted), `svg-slices.ts` (pie and donut slice geometry, shared with the chart), `landmarks.ts` (fixed public places drawn with an image, such as the Science Center; not masked, so never stations), `popup.ts` (popup built from the manifest's `popup_fields`) |
| `src/app/legend/` | `Legend`: the `style_by` colors while active, and the muted label when muted markers are drawn |
| `src/app/filter-panel/` | `FilterPanel`: one control per manifest filter (dropdown with "All", checkbox list, checkbox tree, or checkbox), writing values to `MapState`. `tree-filter.ts` holds a tree's tick rules (a parent alone, some children, or none). |
| `src/app/map-controls/` | `MapControls`: + and − buttons (disabled at the zoom limits), a fit button (emits `fitAll`; `MapView` fits the view to every drawn marker) the basemap toggle, labelled with the view it switches to, and the landmark toggle (**Hide/Show Science Center**, emits `toggleLandmarks`; `MapView` adds or removes the landmark group). It owns the basemap: Esri World Imagery first, then OpenStreetMap (`basemaps.ts`, code constants). |
| `src/app/summary/` | `SummaryBar`: "STATIONS: n" and "INACTIVE: n" for each visible layer, from `MapState`'s counts. `ChartPanel`: a donut of the drawn features by the layer's `breakdown`, with the total in the middle and a list of each value's color, name and count, as an Angular template with bound attributes. `breakdown.ts` counts features (`MapView` stores the counts in `MapState`) and builds the slices. |
| `src/app/info/` | `Info`: the SSSC logo button ("About this map") and its modal, with fixed text and the status badge. Focus moves in, Tab stays inside, Esc or a click outside closes it, and focus returns to the button. |
| `src/app/status-badge/` | `StatusBadge`: the backend health badge, inside the info modal |
| `proxy.conf.json` | Dev proxy: `/api/*` → `http://127.0.0.1:5001` |

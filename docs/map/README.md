# Map Documentation

The public web map of SSSC's monitoring stations: how it's designed, how to change what it shows, what's known to be missing, and what changed. How to run and test the code is in [map/README.md](../../map/README.md).

## Quickstart

- **Change what the map shows** (a field, wording, a filter, colors, a new layer): [adding_layers.md](adding_layers.md).
- **Change the API** between the backend and the frontend: [api.md](api.md). Keep `map/frontend/src/app/core/models.ts` in step with it.
- **See what's planned, missing or accepted as a risk:** [issues.md](issues.md).
- **See what changed:** [CHANGELOG.md](CHANGELOG.md). The map is at version 1.7.7.
- **Rules for any change:** [docs/AI/CLAUDE.md](../AI/CLAUDE.md#map).

## Setup

None. Everything here is Markdown. To run the map itself, see the [map README's quickstart](../../map/README.md).

## Directory guide

| File | Contents |
| --- | --- |
| [`README.md`](README.md) | This page: the design the rest of the docs assume |
| [`adding_layers.md`](adding_layers.md) | Changing a layer's fields, filters, colors or chart, adding a layer, and how the station categories filter is built from the tables |
| [`api.md`](api.md) | The HTTP API: the manifest, features, details, filters and errors |
| [`issues.md`](issues.md) | Planned work, known gaps and accepted risks |
| [`CHANGELOG.md`](CHANGELOG.md) | Every map version, with the files it changed |

## Design

### Layers

A **layer** is one set of things drawn on the map, such as stations. Everything about the map's *content* lives in a layer definition, and the rest of the app is generic: it doesn't know which layers exist.

```
   Supabase                     Backend                                    Frontend
┌──────────────────┐ ┌──────────────────────────────────────┐     ┌────────────────────────────────────────┐
│ map_stations()   │ │ layers/stations.py   ← CONTENT       │     │ layers/registry.ts  ← STYLE (optional) │
│  filters, roles, │◀│   id, title                          │     │   marker color/size per layer id;      │
│  masked lon/lat  │ │   rpc call + params                  │     │   palette for style_by values          │
│ map_filter_      │ │   rows → GeoJSON features            │     ├────────────────────────────────────────┤
│  options()       │ │   popup fields, filters, style_by    │     │ generic components, no layer knowledge:│
│                  │ ├──────────────────────────────────────┤     │   map view, filter panel, legend,      │
│ tables: no anon  │ │ layers/__init__.py  registry         │────▶│   popup, summary and chart             │
│  access (RLS)    │ │ api.py  generic routes               │ JSON│ MapApi service, MapState service       │
└──────────────────┘ │ db.py, config.py, errors.py          │     └────────────────────────────────────────┘
                     └──────────────────────────────────────┘
```

- To change what's on the map, edit one backend file, `layers/<name>.py`, and optionally one style entry in `layers/registry.ts`. New columns need a migration changing the function the layer calls.
- The backend sends display-ready content (labels and formatted values), so wording stays in one place.
- Four generic manifest features carry the project and organization behavior without the frontend knowing about either:
  - An option can **imply** values for other filters (a project implies its organization).
  - An option can carry a **hint** (a project with no stations is tagged "No stations").
  - A layer can declare **`style_by`** to color markers by one feature property (role ids).
  - A feature can be **`muted`** (an inactive station is greyed out).

### Location masking

Exact station locations make equipment easy to find, tamper with or steal. The map shows each station near its true position, but never at it.

**How:** `map_private.mask_point` moves each point by a bearing and a distance of **250–500 m**, both picked by `HMAC(secret, id)`. The secret is in Supabase Vault. No station is exempt.

**The rules:**
1. **True coordinates never leave Postgres for the map.** The anon role can't read any table. It can only call `map_stations()`, which returns masked points, so the backend never sees a true coordinate.
2. **Allowlisted columns only.** `map_stations()` returns a fixed set of columns. Raw coordinates, site coordinates, elevation, notes and contacts are never returned.
3. **Stable output.** A station's masked point is the same on every request. If it changed each time, averaging many responses would recover the true point.
4. **Fail closed.** If the Vault secret is missing or shorter than 32 characters, `map_stations()` raises, and the API returns `503` rather than any coordinates.
5. **Don't imply precision.** Coordinates are rounded to 4 decimal places, zoom is capped at 14, and popups say "Approximate location".
6. **New layers follow the same pattern.** Any sensitive point comes from a database function that masks it ([adding_layers.md](adding_layers.md#1-the-database-function-migration)).

**Alternatives that were rejected:**

| Option | Why not |
| --- | --- |
| Snap to a grid | Stations in one cell stack on one point, and the cell edges bound the true location. |
| Random jitter per request | Averaging repeated requests recovers the true point. |
| Masking in the Flask backend | Anyone holding the anon key could read true coordinates straight from Supabase. |

### Filter and color behavior

The stations layer has three filters. They combine with AND.

| Filter | Control | Matches a station when |
| --- | --- | --- |
| `project` | dropdown | `Stations.ProjectID` is the project. Projects with no stations are listed, tagged "No stations". |
| `organization` | dropdown | The station has a role with the organization, **only when no project is selected** |
| `station_category` | checkbox tree | The station is of a ticked type, or of a type with ticked measurements and records one of them ([details](adding_layers.md#the-station-categories-filter)) |

How the organization and project dropdowns interact:

| Selected | Stations shown | Marker color |
| --- | --- | --- |
| Neither | All | Default station style |
| Organization only | Stations with at least one role for that organization | By role |
| Project | The project's stations. The organization dropdown is set to the project's managing organization. | By role with that organization. Stations with no role for it are gray ("No role with this organization"). |
| Project, then a different organization by hand | The project's stations | By role with the organization picked |
| A project with no stations | None, with the message "No stations are associated with *project name*" | — |

In short, **the organization always sets the colors, and it filters only when no project is selected.** `map_stations()` implements the rule. Clearing the project also clears an organization the project set, but keeps one picked by hand.

- **Role colors:** one brand color per `StationRoles` row, in an order checked for color blindness. A station with several roles with the organization is a **pie** with one equal slice per role.
- **Inactive stations** (`IsActive = false`) are drawn at reduced opacity with a gray outline, still clickable, and the legend has an "Inactive" entry. Unknown status (`null`) is drawn normally.

### Database steps S1–S8

The database work lives in SSSC's internal repository: its migrations, pgTAP tests and Supabase README refer to it by step. The plan that defined the steps is retired (see [Retired documents](#retired-documents)).

| Step | Map version | What it did | Migration / files |
| --- | --- | --- | --- |
| S1 | 0.4.0 | Supabase CLI project and the baseline schema | `20261110000334_remote_schema.sql` |
| S2 | 0.5.0 | Foreign keys, an identity fix, indexes, and `Longitude`/`Latitude` as the source of truth for station coordinates | `..._s2_keys_identity_indexes_coordinates.sql` |
| S2b | 0.5.1 | The same coordinate rules for `StationSites` | `..._s2b_station_sites_coordinates.sql` |
| S3 | 0.6.0 | Row-level security: anon reaches no table, and only allowlisted functions | `..._s3_anon_rls.sql` |
| S4 | 0.7.0 | The Vault masking secret and `map_private.mask_point` | `..._s4_mask_point.sql` (and `..._mask_point_secret_length.sql`, map 1.1.4) |
| S5 | 0.8.0 | `map_stations()` | `..._s5_map_stations.sql` |
| S6 | 0.9.0 | `map_filter_options()` | `..._s6_map_filter_options.sql` |
| S7 | 0.10.0 | The gated deploy and nightly drift-check workflows | `.github/workflows/database-deploy.yml`, `database-drift.yml` |
| S8 | 1.3.0 | Station categories in both functions | `..._s8_station_categories.sql`, `..._map_stations_drop_type_arrays.sql` |

## Retired documents

The map's completed plans (the map app plan, the Supabase plan, the testing plan), its security audit and its design references were removed in docs 1.0.0. Their open items moved to [issues.md](issues.md), and their lasting rules to this page and [docs/AI/CLAUDE.md](../AI/CLAUDE.md). To read one, use git in the internal repository:

```sh
git show 9080613:documentation/map/map_app_plan.md
git show 9080613:documentation/map/supabase_plan.md
git show 9080613:documentation/map/testing_plan.md
git show 9080613:documentation/map/security_audit.md
```

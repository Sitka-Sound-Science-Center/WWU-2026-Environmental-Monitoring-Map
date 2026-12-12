# Map Issues

Planned work, known gaps and accepted risks for the map, as of map 1.7.6. When you defer something or accept a risk, add it here with the reason. When you fix one, remove it and say so in the [changelog](CHANGELOG.md).

## Planned work

Each item becomes its own `1.x` change, and touches only the files listed.

| Item | Where it lives |
| --- | --- |
| **Station detail side panel** (install date, sensors, links) | A new Supabase function, `detail()` in `stations.py`, and a new `feature-detail/` component |
| **Custom detail view for a layer** | A new component, plus a `detailComponent` entry in `registry.ts` |
| **Layer on/off control**, once there's a second layer. Until then, a layer that isn't `default_visible` isn't drawn at all. The legend panel is styled to become this control. | A new `layer-control/` component |
| **Marker clustering at low zoom.** The marine debris map uses `leaflet.markercluster` with brand-colored "halo" stacks. Pie markers need a cluster icon that shows its stations' roles, for example a ring of role colors. | `map/` and `leaflet.markercluster` |
| **Filters in the URL** (shareable links) | `core/map-state.ts` |
| **More layers** (sites? projects?) | A Supabase function, `backend/layers/*.py`, `layers/__init__.py`. If two kinds of thing can share an id at the same spot, give `mask_point` a salt per layer first (see [adding_layers.md](adding_layers.md#1-the-database-function-migration)). |
| **Clicking a chart slice ticks that station type** in the categories filter | `summary/`, plus a way for a `breakdown` to name its filter |

## Testing gaps

- **No browser end-to-end tests.** Playwright tests against the frontend, the backend and the local stack would cover what's now checked by hand: the filters and role colors, the error state and Retry, popups, the narrow layout, and the CSP. That probably means a fourth CI job, reusing the local stack the integration job starts.

## Accepted risks

From the security review before the first deploy (map 1.1.4). Each was judged low risk. Revisit one when its condition changes.

| Risk | Why it's accepted | Revisit when |
| --- | --- | --- |
| The frontend doesn't parse API responses at run time | It trusts its own same-origin API, which parses everything it sends. A bad coordinate would make Leaflet throw for that layer, not leak anything. | The frontend calls another API |
| `map_filter_options` output isn't parsed field by field | A missing key fails as a generic 500, and option labels go through Angular's escaping | More layers use it |
| `style-src 'unsafe-inline'` in the CSP | Angular adds component styles as `<style>` elements. Inline styles can't run script. Angular's hash-based `autoCsp` could remove it. | Angular's `autoCsp` fits the build |
| No rate limiting on the API | Responses are cacheable, each request is one database call, and Supabase applies its own limits | The API is abused, or moves off the free plan |
| The JWT key check decodes without verifying | It guards against pasting the wrong key; it isn't authentication. Supabase verifies the key on every call. | Never, unless the check is used for something else |
| The Science Center landmark covers stations beneath it | It's drawn on top so it stays visible near town. A station under it shows through but can't be clicked there, and the landmark can be hidden. | Feedback says it gets in the way |

## Before the first public deploy

The checks that need the hosted project are in [render_deployment.md](../render_deployment.md#security-checks-before-the-first-deploy): the latest migrations deployed, a masking secret of at least 32 characters, the smoke script with `--check-coordinates` against the hosted project, and the publishable key in Render. Remove this section once the map is live.

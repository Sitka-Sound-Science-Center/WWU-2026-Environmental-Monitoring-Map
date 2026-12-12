# Adding or Changing a Map Layer

How to change what the public map shows: a layer's fields and wording, its filters, its colors, or a whole new layer. The design behind it is in [README.md](README.md#layers), and the JSON it produces is in [api.md](api.md). The last section, [The station categories filter](#the-station-categories-filter), explains how that filter is built from the tables.

## The rule that shapes everything

**The public map never sees anything the anon key can't, and the anon key can read no table.** A layer gets its data only from a database function that:
- returns a fixed list of columns
- masks any sensitive point with `map_private.mask_point`
- can be executed by `anon` and by nothing else

The backend calls that function and turns rows into display-ready JSON. The frontend draws whatever the backend describes. So most changes are one backend file, plus a migration when the data itself changes.

| You want to | Change |
| --- | --- |
| Reword a label, popup field, note, or option text | The layer module (`map/backend/src/backend/layers/<name>.py`) |
| Show a column the function already returns | The layer module |
| Show a new column | A migration changing the database function, then the layer module |
| Add a filter on existing data | The layer module (and the function, if it lacks the parameter) |
| Change marker colors or size | `map/frontend/src/app/layers/registry.ts` |
| Add a layer | A migration (new function), a new layer module, `REGISTRY`, and optionally a style entry |

## Changing an existing layer

### Fields, wording, and popups

In `layers/<name>.py`:
- **Popup:** `popup_fields` lists which feature properties appear, in order, with their labels. The keys must be properties that `features()` sets.
- **Notes:** `location_note` and `muted_label` are plain strings.
- **Values:** properties are **display-ready**. Format values in the module (as `stations.py` does with `code` → `"—"` and `active` → `"Yes"`/`"No"`/`"Unknown"`), not in the frontend.

Update the module's tests (`map/backend/tests/test_<name>.py`), which use rows shaped exactly like the function's output, and update [api.md](api.md) if the contract changes.

### Filters

A filter is a `FilterDef(key, label, FilterType.SELECT | MULTISELECT | TREE | BOOLEAN)` in the layer's `filters` tuple, in panel order. Then:

1. **Map it to the function's parameter.** In `stations.py`, add the key to `_RPC_PARAMS` with the parameter's name and a converter: `"project": ("p_project", _as_is)` passes the parsed value through, and `"station_category": ("p_categories", _categories_param)` turns tree pairs into JSON built from the typed values. Unset filters aren't sent, so the function must treat a missing or `null` parameter as "no filter". If the function lacks the parameter, add it in a migration first (see below).
2. **Give it options** (select, multiselect and tree). Add a builder to `_OPTION_BUILDERS` that reads them from the `map_filter_options()` result. Add `hint=` or `implies=` to a `FilterOption` when it helps: `implies` sets other filters when the option is chosen (a project → its organization), and `hint` tags it ("No stations"). A tree option takes `children=` as `FilterChild(value, label)`s.
3. **Test it:** that the query parameter reaches the right function parameter, and that the manifest lists the options.

The frontend renders the new control automatically: a dropdown, a checkbox list, a checkbox tree, or a checkbox.

**A tree filter sends JSON to the database.** The backend has already parsed it into typed `TreePair`s, but the database function must parse it again and raise on anything malformed before reading a row (fail closed), as `map_stations` does with `map_private.check_station_categories` (S8). Read the entries with `jsonb_to_recordset` into typed columns. Never build SQL from them.

### Colors

- **Base marker color and size:** `LAYER_STYLES` in `map/frontend/src/app/layers/registry.ts`, by layer id.
- **Colors by value (`style_by`):** the backend layer declares `style_by` (which property, which filter turns it on, the fallback label), and its `options()` returns the values in color order. The frontend assigns the brand palette (`BRAND_ROLE_COLORS`, since 1.6.0) in that order, in an order checked for color blindness: the first three values are the safest. To pin one value's color, add it to `STYLE_BY_OVERRIDES` in `registry.ts` by label (for example `stations: { Owner: '#284782' }`). Keep it colorblind-safe: the legend and marker titles carry the labels, but color is still the main signal, and reordering the palette means repeating the simulation described in `registry.ts`.

### Chart (`breakdown`)

To give a layer a chart in the top-right panel, declare `breakdown = Breakdown(property, title, fallback_label)` on it, put that property on every feature as one id (or `None`), and return the possible values from `options()` as `LayerOptions(breakdown_values=[StyleValue(id, label), ...])`, in color order. Values come from the database function, like filter options. The frontend draws the donut and its list, and the summary bar counts the layer's features without any of this. Test that every feature's value is one of the listed values or `None`.

## Adding a layer

As an example, a "sites" layer, sketched step by step.

### 1. The database function (migration)

Database changes are made in SSSC's internal repository: follow its `supabase/README.md` ("Workflow for a schema change") and its deployment guide. Model the function on `map_stations` (`supabase/migrations/20261113022518_s5_map_stations.sql`):

```sql
create or replace function public.map_sites(p_site bigint default null)
returns table (site_id bigint, name text, lon numeric, lat numeric)   -- only public columns
language sql stable security definer set search_path = ''
as $$
  select s."SiteID", s."SiteName", m.lon, m.lat
  from public."StationSites" s
  cross join lateral map_private.mask_point(s."SiteID", s."Longitude", s."Latitude") m
  where p_site is null or s."SiteID" = p_site
  order by s."SiteID";
$$;

revoke all on function public.map_sites(bigint) from public, anon, authenticated;
grant execute on function public.map_sites(bigint) to anon;
comment on function public.map_sites(bigint) is 'Public map sites with masked coordinates.';
```

- **Mask every sensitive point** through `map_private.mask_point`. Never return raw `Longitude`, `Latitude`, or `CoordinateLocation`. Note that `mask_point` derives the offset from the id it's given. Two kinds of thing whose ids overlap (station 1 and site 1) at the same spot would get the same offset. If that matters, have a migration add a salt per layer to `mask_point`.
- **Return only allowlisted columns.** No notes, contacts, or elevation unless they're meant to be public.
- **Add the function to `anon_functions`** in `supabase/tests/03_anon_rls.test.sql`. Otherwise the S3 test fails, which is the point: making a function public is a decision to review.
- **Write pgTAP tests** like `05_map_stations.test.sql`: anon can call it, the columns are exactly right, no point equals the truth, every point is 235–515 m off, and a missing secret raises.
- If the layer has filters, add its options to `map_filter_options` (a new key), or give the layer its own options function.

### 2. The backend layer module

Create `map/backend/src/backend/layers/sites.py` implementing the `Layer` protocol from `layers/base.py`:

```python
class SitesLayer:
    """Monitoring sites, at masked locations."""

    id = "sites"                      # lowercase, URL-safe, unique
    title = "Sites"
    default_visible = False           # at 1.0 there's no layer toggle, so hidden layers aren't drawn
    location_note = "Approximate location"
    muted_label = None
    popup_fields = (PopupField("name", "Site"),)
    filters = ()
    style_by = None

    def options(self, db):            # filter options and style_by values, for the manifest only
        return LayerOptions()

    def features(self, db, filters):  # parsed filters: every key present, None = unset
        return [
            point_feature(row["site_id"], row["lon"], row["lat"], {"name": row["name"], "muted": False})
            for row in db.rpc("map_sites", {})
        ]

    def detail(self, db, feature_id):  # Detail, or None for a 404
        rows = db.rpc("map_sites", {"p_site": feature_id})
        ...

SITES = SitesLayer()
```

Give every file, class, and function the header and docstrings required by [docs/AI/CLAUDE.md](../AI/CLAUDE.md#code-style). Talk to the database only through `db.rpc(...)`, never `supabase` directly. `db.py` translates failures into the API's 502 and 503.

### 3. Register it

Add `SITES` to `REGISTRY` in `layers/__init__.py`. The order there is the manifest order. The routes, the manifest, error handling, and caching all pick it up automatically.

### 4. Tests

Add `map/backend/tests/test_sites.py` using `FakeDatabase` (from `tests/fakes.py`) with rows shaped like the function's real output. See `test_stations.py` for the pattern. It covers the features, display-ready properties, no raw columns leaking, the manifest entry, detail and 404, and `MaskingUnavailableError` → 503. Then run `npm run test:backend`.

### 5. Frontend (usually nothing)

The frontend draws any `default_visible` layer from the manifest. Optionally, give it a marker style in `LAYER_STYLES` in `registry.ts`. Layers without one get the default gray. A layer that isn't `default_visible` needs the layer on/off control, which isn't built yet (see [issues.md](issues.md#planned-work)).

### 6. Check it for real

Steps 1 and 2 use the local database, so run them in the internal repository.

1. `npm run db:reset && npm run db:test` (the pgTAP tests, including the anon allowlist).
2. `npm run dev:map` against the local stack, and look at the layer in a browser.
3. From `map/backend`: `uv run pytest -m integration` with `SUPABASE_URL` and `SUPABASE_KEY` set. Extend `smoke_supabase.py` so it checks the new function, and, for sensitive points, that `--check-coordinates` covers the layer.
4. Add a [changelog](CHANGELOG.md) entry, and bump `map/backend/pyproject.toml` to match.

## The station categories filter

The map's **Station categories** filter lists each station type, and under each type, what stations of that type measure. This section explains where that list comes from, using the internal repository's demo stations (`npm run db:reset && npm run db:demo` there) as the example.

**The short version:** nobody configures the list. The database builds it from the stations: a measurement appears under a type when at least one station of that type records it.

### The tables involved

```
StationTypes ──< Stations ──< StationObservations >── ObservationTypes
 (TypeID)        (StationTypeID)  (StationID,          (ObservationTypeID,
                                   ObservationTypeID)   ObservationType)
```

- **`Stations.StationTypeID`** gives each station one type. This is the top level of the filter.
- **`StationObservations`** links a station to each thing it records, one row per station and observation type.
- **`ObservationTypes`** is one shared list of measurements ("Air temperature", "PM2.5", …). Types don't have their own lists of measurements. The schema has no table linking a station type to observation types.

So the measurements under a type are worked out through its stations: every observation type that appears in `StationObservations` for any station of that type. `map_filter_options()` does this in the database (`station_categories`, migration `20261125090000_s8_station_categories.sql`).

### Worked example: Air quality monitor

The demo has three air quality monitors:

| Station | Records (`StationObservations`) |
| --- | --- |
| 106 Demo Sitka Air Quality Monitor | PM2.5 |
| 112 Demo Juneau Air Quality Monitor | Air temperature, PM2.5, Relative humidity |
| 126 Demo Haines Air Quality Monitor | PM2.5 |

Put together, stations of this type record three things, so the filter shows:

```
☐ Air quality monitor ▸
    ☐ Air temperature      (only station 112)
    ☐ PM2.5                (all three)
    ☐ Relative humidity    (only station 112)
```

Air temperature and Relative humidity are listed even though only one monitor records them. The list is the **union** over the type's stations. It doesn't mean every monitor measures everything listed.

What each choice shows:

| You tick | Stations shown | Why |
| --- | --- | --- |
| Air quality monitor | 106, 112, 126 | The whole type, whatever each station records |
| Air quality monitor › PM2.5 | 106, 112, 126 | All three record PM2.5 |
| Air quality monitor › Air temperature | 112 | Only 112 records it |
| Air quality monitor › Air temperature *and* › Relative humidity | 112 | A station matches if it records **any** ticked measurement. 112 is the only one recording either. |

### One measurement, several types

Air temperature appears under both **Weather station** and **Air quality monitor**. It's the same row in `ObservationTypes` (id 1), but the filter always pairs it with a type:

| You tick | Stations shown |
| --- | --- |
| Weather station › Air temperature | 10 weather stations (1, 3, 101, 102, 107, 108, 114, 118, 123, 127) |
| Air quality monitor › Air temperature | 112 |
| Both | All 11 |

Ticking it under Weather station doesn't bring in station 112, because 112 isn't a weather station. The question the filter answers is "stations of this type that record this", never "any station that records this". That's the design review's "types of weather station by what they measure": Weather station › Wind speed gives the three wind-equipped weather stations (101, 119, 127), not every station with an anemometer.

### The rules

- **Within the filter, choices combine with OR.** A station shows if it matches any ticked type or type › measurement.
- **The filter combines with the others with AND.** Air quality monitor plus the organization Demo State Parks Agency shows only 112, the one monitor where that agency holds a role.
- **A type alone is broader than its measurements.** Ticking the type shows all its stations, including any that record nothing. Ticking measurements shows only stations that record one of them. Ticking every measurement under a type switches to the type alone.
- **Types with no stations aren't listed,** and neither are measurements that no station of that type records. Adding a station or a `StationObservations` row makes them appear. Nothing else needs to change.
- **A station with no `StationObservations` rows** shows under its type alone, and under none of its measurements.
- **A station with no type** (`StationTypeID` null) never matches this filter, though it shows when the filter is unset. The station types chart counts it as "No station type".

### Changing what the filter shows

| To… | Change |
| --- | --- |
| Add a measurement under a type | Add a `StationObservations` row for a station of that type |
| Remove one | Remove the last `StationObservations` row linking it to a station of that type |
| Rename a measurement everywhere | `ObservationTypes.ObservationType` (it's shared, so every type showing it changes) |
| Add a type to the filter | Give at least one station that `StationTypeID` |

The map reads the database on each request (browsers may cache the filter list for `CACHE_MAX_AGE` seconds, 5 minutes by default), so no code change or deploy is needed.

### Where it lives

The `supabase/` files are in the internal repository.

| Part | File |
| --- | --- |
| Building the list | `map_filter_options()` → `station_categories`, in `supabase/migrations/20261125090000_s8_station_categories.sql` |
| Matching stations | `map_stations(p_categories)` in `supabase/migrations/20261125120000_map_stations_drop_type_arrays.sql`, with input checked by `map_private.check_station_categories` |
| The filter definition | `station_category` in `map/backend/src/backend/layers/stations.py` |
| The query encoding (`?station_category=104,1:101`) | [api.md](api.md#filters) |
| The tick rules | `map/frontend/src/app/filter-panel/tree-filter.ts` |
| The demo data used above | `supabase/seed_demo.sql` |

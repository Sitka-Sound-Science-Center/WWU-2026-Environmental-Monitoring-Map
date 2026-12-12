"""The stations layer: monitoring stations as waypoints, at masked locations.

Role: everything about how stations appear on the map: popup fields, wording, filters,
and the GeoJSON properties. Its data comes only from two database functions (supabase
S5 and S6). ``map_stations`` returns masked coordinates and a fixed set of columns, so
true coordinates never reach this module. ``map_filter_options`` supplies every filter's
options.

Properties of each feature:
    name     StationName
    code     StationCode, or "—" when it's missing
    active   "Yes", "No", or "Unknown" (IsActive is nullable)
    muted    true when the station is inactive, so the map greys it out
    roles    only when an organization is chosen: the sorted ids of the roles it holds
             at the station ([] for none). The layer's style_by colors markers by it.
    station_type   the station's StationTypeID, or null. The layer's breakdown (the
             "Station types" chart) counts the stations drawn by it.

Filters (query parameter -> map_stations parameter):
    project            select  -> p_project (projects with no stations are hinted;
                                  each implies its managing organization)
    organization       select  -> p_organization (filters only without a project;
                                  always sets the roles, see map_stations)
    station_category   tree    -> p_categories: each station type, with what stations of
                                  that type measure as its children. ``1`` is every
                                  station of type 1, and ``1:7`` those of type 1 that
                                  record observation 7. Sent as
                                  ``[{"type": 1}, {"type": 1, "observation": 7}]``.

Every ``map_stations`` row is parsed into a ``StationRow`` before it becomes a feature:
typed values, finite coordinates in range, and roles and the station type as ids. A row
that doesn't parse
fails the whole request as a 502 (fail closed), rather than sending the browser
something half-formed. Only the fields listed above ever leave this module.

Usage:
    from backend.layers.stations import STATIONS
    STATIONS.features(get_database(), {"station_category": [TreePair(1, None)]})
"""

from __future__ import annotations

import logging
import math
from collections.abc import Callable, Mapping, Sequence
from dataclasses import dataclass
from typing import Any

from backend.db import Database, UpstreamError
from backend.layers.base import (
    Breakdown,
    Detail,
    DetailField,
    DetailSection,
    FilterChild,
    FilterDef,
    FilterOption,
    FilterType,
    FilterValue,
    LayerOptions,
    PopupField,
    StyleBy,
    StyleValue,
    TreePair,
    point_feature,
)

logger = logging.getLogger(__name__)

MISSING_CODE = "—"

# Shown after a project's name in the filter when it has no stations.
NO_STATIONS_HINT = "No stations"

_ACTIVE_LABELS = {True: "Yes", False: "No", None: "Unknown"}


def _categories_param(pairs: Sequence[TreePair]) -> list[dict[str, int]]:
    """Builds map_stations' ``p_categories`` from parsed station category pairs.

    The JSON is built from the typed pairs, never from the query text.

    Args:
        pairs: The parsed ``station_category`` filter.

    Returns:
        ``{"type": parent}`` for a type alone, and ``{"type": parent, "observation":
        child}`` for a type narrowed to one measurement, in the order given.

    Usage:
        _categories_param([TreePair(1, None), TreePair(2, 7)])
        # [{"type": 1}, {"type": 2, "observation": 7}]
    """
    return [
        {"type": pair.parent}
        if pair.child is None
        else {"type": pair.parent, "observation": pair.child}
        for pair in pairs
    ]


def _as_is(value: Any) -> Any:
    """Passes a parsed filter value to map_stations unchanged.

    Args:
        value: A parsed select value.

    Returns:
        The same value.

    Usage:
        _as_is(4)  # 4
    """
    return value


# The map_stations parameter each filter is passed as, and how its parsed value is
# converted for it.
_RPC_PARAMS: dict[str, tuple[str, Callable[[Any], Any]]] = {
    "project": ("p_project", _as_is),
    "organization": ("p_organization", _as_is),
    "station_category": ("p_categories", _categories_param),
}


def _id_name_options(items: Sequence[Mapping[str, Any]]) -> list[FilterOption]:
    """Turns ``[{"id", "name"}, ...]`` from map_filter_options into filter options.

    Args:
        items: One list from map_filter_options, already sorted by the database.

    Returns:
        One option per item, in the same order.

    Usage:
        _id_name_options(options["organizations"])
    """
    return [FilterOption(item["id"], item["name"]) for item in items]


def _project_options(projects: Sequence[Mapping[str, Any]]) -> list[FilterOption]:
    """Turns map_filter_options projects into options, with implies and hints.

    Args:
        projects: ``[{"id", "name", "organization_id", "station_count"}, ...]``, sorted
            by name.

    Returns:
        One option per project, in the same order. Each implies its managing
        organization, so choosing a project colors its stations by that
        organization's roles (map_stations then uses the organization for colors
        only). Projects with a station count of 0 get the hint "No stations".

    Usage:
        _project_options(options["projects"])
    """
    return [
        FilterOption(
            project["id"],
            project["name"],
            implies={"organization": project["organization_id"]},
            hint=NO_STATIONS_HINT if project["station_count"] == 0 else None,
        )
        for project in projects
    ]


def _category_options(categories: Sequence[Mapping[str, Any]]) -> list[FilterOption]:
    """Turns map_filter_options station_categories into tree options.

    Args:
        categories: ``[{"id", "name", "observations": [{"id", "name"}, ...]}, ...]``,
            each station type that has stations, sorted by name, with its observations
            sorted by name.

    Returns:
        One option per station type, in the same order, with what its stations measure
        as children (an empty tuple when they record nothing).

    Usage:
        _category_options(options["station_categories"])
    """
    return [
        FilterOption(
            category["id"],
            category["name"],
            children=tuple(
                FilterChild(observation["id"], observation["name"])
                for observation in category["observations"]
            ),
        )
        for category in categories
    ]


# How each filter's options are built from the map_filter_options result.
_OPTION_BUILDERS: dict[str, Callable[[Mapping[str, Any]], list[FilterOption]]] = {
    "project": lambda options: _project_options(options["projects"]),
    "organization": lambda options: _id_name_options(options["organizations"]),
    "station_category": lambda options: _category_options(options["station_categories"]),
}


@dataclass(frozen=True)
class StationRow:
    """One ``map_stations`` row, parsed: typed values and checked coordinates.

    Attributes:
        station_id: The station's id.
        name: StationName.
        code: StationCode, or None.
        is_active: IsActive (nullable).
        lon: Masked longitude, finite and within -180..180.
        lat: Masked latitude, finite and within -90..90.
        roles: The organization's role ids at the station, or None when no organization
            was chosen.
        station_type_id: The station's StationTypeID, or None when it has no type. Sent
            as the ``station_type`` property, for the breakdown chart.

    Usage:
        row = parse_station_row(raw)
    """

    station_id: int
    name: str
    code: str | None
    is_active: bool | None
    lon: float
    lat: float
    roles: tuple[int, ...] | None
    station_type_id: int | None = None


def parse_station_row(raw: Any) -> StationRow:
    """Parses one ``map_stations`` row, or fails closed.

    Args:
        raw: One decoded row from the database.

    Returns:
        The parsed row.

    Raises:
        UpstreamError: The row isn't the shape ``map_stations`` promises. The reason is
            logged with the station id only, never coordinates or other values.

    Usage:
        parse_station_row({"station_id": 1, "name": "A", "code": None, ...})
    """
    station_id = raw.get("station_id") if isinstance(raw, Mapping) else None

    def fail(reason: str) -> UpstreamError:
        shown_id = station_id if _is_int(station_id) else None
        logger.error(
            "map_stations returned an unexpected row (station_id=%s): %s", shown_id, reason
        )
        return UpstreamError("map_stations returned an unexpected row")

    if not isinstance(raw, Mapping):
        raise fail("not an object")
    if not _is_int(station_id) or station_id < 0:
        raise fail("station_id isn't a non-negative integer")
    name, code, is_active = raw.get("name"), raw.get("code"), raw.get("is_active")
    if not isinstance(name, str):
        raise fail("name isn't text")
    if code is not None and not isinstance(code, str):
        raise fail("code isn't text or null")
    if is_active is not None and not isinstance(is_active, bool):
        raise fail("is_active isn't true, false, or null")
    lon, lat = _coordinate(raw.get("lon"), 180), _coordinate(raw.get("lat"), 90)
    if lon is None or lat is None:
        raise fail("lon or lat isn't a finite number in range")
    roles = raw.get("roles")
    if roles is not None and not (isinstance(roles, list) and all(_is_int(role) for role in roles)):
        raise fail("roles isn't a list of ids or null")
    station_type_id = raw.get("station_type_id")
    if station_type_id is not None and not (_is_int(station_type_id) and station_type_id >= 0):
        raise fail("station_type_id isn't a non-negative integer or null")
    return StationRow(
        station_id=station_id,
        name=name,
        code=code,
        is_active=is_active,
        lon=lon,
        lat=lat,
        roles=tuple(roles) if roles is not None else None,
        station_type_id=station_type_id,
    )


def _is_int(value: Any) -> bool:
    """Whether a decoded JSON value is an integer (``True`` and ``False`` aren't).

    Args:
        value: Any decoded value.

    Returns:
        True for ints that aren't bools.

    Usage:
        _is_int(3)  # True
    """
    return isinstance(value, int) and not isinstance(value, bool)


def _coordinate(value: Any, limit: float) -> float | None:
    """Parses a longitude or latitude: a finite number within ``-limit..limit``.

    Args:
        value: The decoded value.
        limit: 180 for longitude, 90 for latitude.

    Returns:
        The value as a float, or None if it isn't a usable coordinate.

    Usage:
        _coordinate(-135.33, 180)  # -135.33
    """
    if isinstance(value, bool) or not isinstance(value, int | float):
        return None
    number = float(value)
    return number if math.isfinite(number) and -limit <= number <= limit else None


def _parse_rows(raw: Any) -> list[StationRow]:
    """Parses a whole ``map_stations`` result, or fails closed.

    Args:
        raw: The decoded result: a list of rows.

    Returns:
        The parsed rows, in order.

    Raises:
        UpstreamError: The result isn't a list, or a row doesn't parse.

    Usage:
        _parse_rows(db.rpc("map_stations", params))
    """
    if not isinstance(raw, list):
        logger.error("map_stations returned %s, not a list", type(raw).__name__)
        raise UpstreamError("map_stations returned an unexpected result")
    return [parse_station_row(row) for row in raw]


class StationsLayer:
    """Monitoring stations, drawn at the masked points ``map_stations`` returns.

    Usage:
        layer = StationsLayer()
        layer.features(db, {"station_category": [TreePair(1, 3)]})
    """

    id = "stations"
    title = "Stations"
    default_visible = True
    location_note = "Approximate location"
    muted_label = "Inactive"
    popup_fields = (
        PopupField("name", "Station"),
        PopupField("code", "Code"),
        PopupField("active", "Active"),
    )
    filters = (
        FilterDef("project", "Project", FilterType.SELECT),
        FilterDef("organization", "Organization", FilterType.SELECT),
        FilterDef("station_category", "Station categories", FilterType.TREE),
    )
    style_by = StyleBy(
        property="roles",
        label="Role",
        active_when="organization",
        fallback_label="No role with this organization",
    )
    breakdown = Breakdown(
        property="station_type",
        title="Station types",
        fallback_label="No station type",
    )

    def options(self, db: Database) -> LayerOptions:
        """Reads every filter's options with one ``map_filter_options`` call.

        Args:
            db: The database.

        Returns:
            Options for each filter, in the order the database sorts them (by name),
            the roles as style_by values, in RoleID order (the color order), and the
            station types as breakdown values, by name.

        Raises:
            UpstreamError: Supabase failed.

        Usage:
            StationsLayer().options(db)
        """
        options = db.rpc("map_filter_options")
        return LayerOptions(
            filters={f.key: _OPTION_BUILDERS[f.key](options) for f in self.filters},
            style_values=[StyleValue(role["id"], role["name"]) for role in options["roles"]],
            breakdown_values=[
                StyleValue(station_type["id"], station_type["name"])
                for station_type in options["station_types"]
            ],
        )

    def features(self, db: Database, filters: Mapping[str, FilterValue]) -> list[dict]:
        """Returns the matching stations as point features at their masked locations.

        Args:
            db: The database.
            filters: Parsed filters. Unset (None) filters aren't sent, so
                ``map_stations`` treats them as "no filter".

        Returns:
            GeoJSON Point features, in station id order.

        Raises:
            MaskingUnavailableError: The masking secret is missing (the API returns 503).
            UpstreamError: Supabase failed (502).

        Usage:
            StationsLayer().features(db, {"project": 1})
        """
        rows = _parse_rows(db.rpc("map_stations", _rpc_params(filters)))
        return [_to_feature(row) for row in rows]

    def detail(self, db: Database, feature_id: int) -> Detail | None:
        """Returns one station's name, code, and status.

        Args:
            db: The database.
            feature_id: The station id.

        Returns:
            A Detail with one Overview section, or None if there's no such station.

        Raises:
            MaskingUnavailableError: The masking secret is missing.
            UpstreamError: Supabase failed.

        Usage:
            StationsLayer().detail(db, 3)
        """
        rows = _parse_rows(db.rpc("map_stations", {"p_station": feature_id}))
        if not rows:
            return None
        row = rows[0]
        if row.station_id != feature_id or len(rows) > 1:
            logger.error(
                "map_stations(p_station=%s) returned another station or several", feature_id
            )
            raise UpstreamError("map_stations returned an unexpected result")
        properties = _properties(row)
        return Detail(
            id=row.station_id,
            title=properties["name"],
            sections=[
                DetailSection(
                    "Overview",
                    fields=[
                        DetailField(field.label, properties[field.key])
                        for field in self.popup_fields
                    ],
                )
            ],
            data={"code": row.code, "is_active": row.is_active},
        )


def _rpc_params(filters: Mapping[str, FilterValue]) -> dict[str, Any]:
    """Maps parsed filters onto map_stations parameters, leaving out unset ones.

    Args:
        filters: Parsed filters by key.

    Returns:
        The rpc params, e.g. ``{"p_project": 1, "p_categories": [{"type": 2}]}``.

    Usage:
        _rpc_params({"project": 1, "station_category": None})
    """
    params: dict[str, Any] = {}
    for key, value in filters.items():
        if value is not None and key in _RPC_PARAMS:
            name, convert = _RPC_PARAMS[key]
            params[name] = convert(value)
    return params


def _properties(row: StationRow) -> dict[str, Any]:
    """Builds a station's display-ready feature properties from a map_stations row.

    Args:
        row: One parsed map_stations row.

    Returns:
        ``name``, ``code``, ``active``, ``muted`` and ``station_type``, plus ``roles``
        when the row has them (an organization was chosen).

    Usage:
        _properties(parse_station_row(raw))
    """
    properties = {
        "name": row.name,
        "code": row.code or MISSING_CODE,
        "active": _ACTIVE_LABELS[row.is_active],
        "muted": row.is_active is False,
        "station_type": row.station_type_id,
    }
    if row.roles is not None:
        properties["roles"] = list(row.roles)
    return properties


def _to_feature(row: StationRow) -> dict[str, Any]:
    """Turns a map_stations row into a GeoJSON point feature.

    Args:
        row: One parsed map_stations row, with masked ``lon`` and ``lat``.

    Returns:
        A GeoJSON Feature.

    Usage:
        _to_feature(row)
    """
    return point_feature(row.station_id, row.lon, row.lat, _properties(row))


STATIONS = StationsLayer()

"""Runtime configuration for the map backend, read from the environment.

Role: turns environment variables (and, in development, ``map/backend/.env``) into
one immutable ``Config``. Missing Supabase settings are allowed, so the app still
boots and ``/api/health`` still answers. Anything present is parsed strictly, and
anything that isn't recognizably right is refused at startup (fail closed): a URL
that isn't https (except on this machine), a key that isn't a publishable (anon)
key, or a cache age that isn't a plain number of seconds up to a day.

Settings:
    SUPABASE_URL    Project API URL: ``https://<ref>.supabase.co``, or
                    ``http://127.0.0.1:54321`` locally (http only for loopback hosts).
    SUPABASE_KEY    The publishable key (``sb_publishable_...``) or a legacy anon JWT.
                    Secret, service-role, and unrecognized keys are refused.
    CACHE_MAX_AGE   Seconds browsers and proxies may cache layer responses, 0-86400.
                    Default 300.

Usage:
    config = Config.from_env()   # os.environ, after loading map/backend/.env
    config = Config(supabase_url="http://127.0.0.1:54321", supabase_key="...")  # tests
"""

from __future__ import annotations

import base64
import binascii
import json
import os
import re
from collections.abc import Mapping
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlsplit

from dotenv import load_dotenv

# map/backend/.env. The backend is installed in editable mode (uv's default), so this
# resolves to the source tree: src/backend/config.py -> parents[2] is map/backend/.
ENV_FILE = Path(__file__).resolve().parents[2] / ".env"

DEFAULT_CACHE_MAX_AGE = 300

# Longest cache age allowed: one day. A longer one would keep stale or wrong data in
# browsers and proxies for too long after a fix.
MAX_CACHE_MAX_AGE = 86_400

# Hosts where http (rather than https) is allowed: this machine only, for the local stack.
LOOPBACK_HOSTS = frozenset({"localhost", "127.0.0.1", "::1"})

# ASCII digits only: int() would also accept "+5", "1_000", and other scripts' digits.
_SECONDS_PATTERN = re.compile(r"[0-9]{1,6}")

# A new-style publishable key: the prefix, then the key's own characters.
_PUBLISHABLE_PATTERN = re.compile(r"sb_publishable_[A-Za-z0-9_-]+")

# Key under which create_app stores the Config in ``app.config``.
CONFIG_KEY = "MAP_CONFIG"


class ConfigError(ValueError):
    """A configuration value is present but unusable."""


@dataclass(frozen=True)
class Config:
    """Settings the backend needs, with Supabase values optional.

    Attributes:
        supabase_url: Supabase project API URL, or None if not configured.
        supabase_key: Supabase anon (publishable) key, or None if not configured.
        cache_max_age: Seconds layer responses may be cached.

    Usage:
        Config()                                   # nothing configured; health still works
        Config.from_env({"SUPABASE_URL": "...", "SUPABASE_KEY": "..."})
    """

    supabase_url: str | None = None
    supabase_key: str | None = None
    cache_max_age: int = DEFAULT_CACHE_MAX_AGE

    def __post_init__(self) -> None:
        """Checks the values, however the Config was built, and refuses anything unclear.

        Raises:
            ConfigError: If the URL isn't an https URL (or http on a loopback host), the
                key isn't a publishable or anon key, or the cache age is outside
                0-``MAX_CACHE_MAX_AGE``.

        Usage:
            Config(cache_max_age=-1)  # raises ConfigError
        """
        if self.supabase_url is not None:
            _check_url(self.supabase_url)
        if self.supabase_key is not None:
            _check_key(self.supabase_key)
        if (
            isinstance(self.cache_max_age, bool)
            or not isinstance(self.cache_max_age, int)
            or not 0 <= self.cache_max_age <= MAX_CACHE_MAX_AGE
        ):
            raise ConfigError(
                f"CACHE_MAX_AGE must be a whole number of seconds from 0 to {MAX_CACHE_MAX_AGE}."
            )

    @property
    def is_database_configured(self) -> bool:
        """Whether both Supabase settings are present.

        Returns:
            True if ``supabase_url`` and ``supabase_key`` are both set.

        Usage:
            if not config.is_database_configured: ...
        """
        return self.supabase_url is not None and self.supabase_key is not None

    @classmethod
    def from_env(cls, environ: Mapping[str, str] | None = None) -> Config:
        """Builds a Config from environment variables.

        With no argument, it first loads ``ENV_FILE`` if it exists. Variables already
        set in the real environment win over the file. Blank values count as missing.

        Args:
            environ: Variables to read instead of ``os.environ``. Nothing is loaded
                from ``ENV_FILE`` when this is given.

        Returns:
            A validated Config.

        Raises:
            ConfigError: If a value is present but malformed (see ``__post_init__``),
                or CACHE_MAX_AGE isn't a whole number.

        Usage:
            Config.from_env()
            Config.from_env({"CACHE_MAX_AGE": "60"})
        """
        if environ is None:
            load_dotenv(ENV_FILE, override=False)
            environ = os.environ

        cache_max_age = DEFAULT_CACHE_MAX_AGE
        raw_cache = _clean(environ.get("CACHE_MAX_AGE"))
        if raw_cache is not None:
            if not _SECONDS_PATTERN.fullmatch(raw_cache):
                raise ConfigError(
                    f"CACHE_MAX_AGE must be a whole number of seconds from 0 to "
                    f"{MAX_CACHE_MAX_AGE}, not {raw_cache[:20]!r}."
                )
            cache_max_age = int(raw_cache)

        return cls(
            supabase_url=_clean(environ.get("SUPABASE_URL")),
            supabase_key=_clean(environ.get("SUPABASE_KEY")),
            cache_max_age=cache_max_age,
        )


def _clean(value: str | None) -> str | None:
    """Strips whitespace and treats a blank value as missing.

    Args:
        value: A raw environment value, or None.

    Returns:
        The stripped value, or None if it was missing or blank.

    Usage:
        _clean("  x ")  # "x"
    """
    if value is None:
        return None
    value = value.strip()
    return value or None


def _check_url(url: str) -> None:
    """Parses SUPABASE_URL and refuses anything but a plain https (or local http) URL.

    The key travels with every request, so plain http is allowed only to this machine.
    User names, passwords, queries, and fragments are refused, because the Supabase client
    would send them on or ignore them silently.

    Args:
        url: The configured URL.

    Raises:
        ConfigError: The URL is malformed, isn't http(s), is http to another machine, or
            has extra parts.

    Usage:
        _check_url("https://abc.supabase.co")
    """
    try:
        parts = urlsplit(url)
        host = parts.hostname
        parts.port  # noqa: B018 -- raises ValueError for a malformed port
    except ValueError:
        raise ConfigError("SUPABASE_URL isn't a valid URL.") from None
    if parts.scheme not in ("http", "https") or not host:
        raise ConfigError("SUPABASE_URL must be an http:// or https:// URL with a host.")
    if parts.scheme == "http" and host not in LOOPBACK_HOSTS:
        raise ConfigError(
            "SUPABASE_URL must use https://. Plain http is allowed only for the local stack "
            "(localhost or 127.0.0.1)."
        )
    if parts.username is not None or parts.password is not None:
        raise ConfigError("SUPABASE_URL must not contain a user name or password.")
    if parts.query or parts.fragment:
        raise ConfigError("SUPABASE_URL must not have a query (?) or fragment (#).")


def _check_key(key: str) -> None:
    """Accepts only keys that can't bypass row-level security: an allowlist, not a denylist.

    A new-style publishable key (``sb_publishable_...``), or a legacy JWT whose payload
    says ``"role": "anon"``. Everything else is refused, including keys this code can't
    recognize. The JWT is only decoded, not verified: this guards against pasting the
    wrong key, it isn't an authentication check.

    Args:
        key: The configured Supabase key.

    Raises:
        ConfigError: The key is a secret or service-role key, or isn't recognizably an
            anon key.

    Usage:
        _check_key("sb_publishable_...")
    """
    if _PUBLISHABLE_PATTERN.fullmatch(key):
        return
    role = _jwt_role(key)
    if role == "anon":
        return
    if key.startswith("sb_secret_") or role == "service_role":
        raise ConfigError(
            "SUPABASE_KEY is a service-role (secret) key, which bypasses row-level "
            "security. The map backend must use the anon (publishable) key."
        )
    raise ConfigError(
        "SUPABASE_KEY isn't a publishable key (sb_publishable_...) or a legacy anon key. "
        "Copy the publishable key from the Supabase dashboard (Project Settings, API Keys)."
    )


def _jwt_role(key: str) -> str | None:
    """Reads the ``role`` claim from a legacy Supabase JWT key, without verifying it.

    Args:
        key: The configured Supabase key.

    Returns:
        The role as a string, or None if the key isn't a decodable JWT with a role.

    Usage:
        _jwt_role(anon_jwt)  # "anon"
    """
    parts = key.split(".")
    if len(parts) != 3:
        return None
    try:
        payload = parts[1] + "=" * (-len(parts[1]) % 4)
        claims = json.loads(base64.urlsafe_b64decode(payload))
    except (binascii.Error, UnicodeDecodeError, ValueError):
        return None
    role = claims.get("role") if isinstance(claims, dict) else None
    return role if isinstance(role, str) else None

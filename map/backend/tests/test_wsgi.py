"""Tests for the production entry point, backend.wsgi.

Role: checks that importing ``backend.wsgi`` sets up INFO logging in the shared format and
builds the app from the environment, which is what gunicorn on Render relies on. The app
factory and ``logging.basicConfig`` are replaced, so no ``.env`` is read and the test
runner's logging is left alone.

Usage:
    uv run pytest tests/test_wsgi.py      # from map/backend/
"""

import importlib
import logging
import sys

import backend


def test_wsgi_sets_up_logging_and_builds_the_app(monkeypatch):
    """Checks that the module-level ``app`` comes from ``create_app()``, after logging is set up.

    Args:
        monkeypatch: pytest's monkeypatch fixture.

    Usage:
        uv run pytest tests/test_wsgi.py -k builds
    """
    events = []
    sentinel = object()

    def fake_basic_config(**kwargs):
        events.append(("logging", kwargs))

    def fake_create_app(*args, **kwargs):
        events.append(("create_app", args, kwargs))
        return sentinel

    monkeypatch.setattr(logging, "basicConfig", fake_basic_config)
    monkeypatch.setattr(backend, "create_app", fake_create_app)
    monkeypatch.delitem(sys.modules, "backend.wsgi", raising=False)

    wsgi = importlib.import_module("backend.wsgi")

    assert wsgi.app is sentinel
    # Logging first, so anything create_app logs is formatted; no arguments to create_app,
    # so settings come from the environment.
    assert events == [
        ("logging", {"level": logging.INFO, "format": backend.LOG_FORMAT}),
        ("create_app", (), {}),
    ]
    monkeypatch.delitem(sys.modules, "backend.wsgi")

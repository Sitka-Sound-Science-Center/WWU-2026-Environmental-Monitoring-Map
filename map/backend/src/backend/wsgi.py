"""WSGI entry point for production servers.

Role: what gunicorn loads on Render (see ``render.yaml`` at the repo root). It sets up INFO
logging in the dev server's format, so the request log lines from ``backend.http_hooks``
reach the host's logs, then builds the app from the environment. A malformed setting stops
the server at startup (see ``backend.config``). Missing Supabase settings don't: the app
boots, ``/api/health`` works, and data routes return 503 ``database_not_configured``.

Usage:
    uv run --no-sync gunicorn --bind 0.0.0.0:$PORT backend.wsgi:app   # from map/backend/
"""

import logging

from backend import LOG_FORMAT, create_app

logging.basicConfig(level=logging.INFO, format=LOG_FORMAT)

app = create_app()

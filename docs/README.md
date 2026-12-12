# Environmental Monitoring Map Documentation

The map's documentation: its design, the API contract, how to change what it shows, known issues, deployment, and the instructions for AI coding agents. How to run the code is in [map/README.md](../map/README.md).

## Quickstart

- **New to the repo, or an AI agent?** Start with [AI/CLAUDE.md](AI/CLAUDE.md): the rules, the workflow, and the code and visual style.
- **Working on the map?** [map/README.md](map/README.md).
- **Publishing the map?** [render_deployment.md](render_deployment.md).
- **What changed recently?** [map/CHANGELOG.md](map/CHANGELOG.md) for the map, and [CHANGELOG.md](CHANGELOG.md) for this repo's setup.

## Setup

None. Everything here is Markdown.

## Directory guide

| Path | Contents |
| --- | --- |
| [`AI/`](AI/CLAUDE.md) | `CLAUDE.md`: instructions for AI agents and maintainers (the root `CLAUDE.md` loads it) |
| [`map/`](map/README.md) | The map's design, the layer guide (`adding_layers.md`), the API contract (`api.md`), issues and changelog |
| [`CHANGELOG.md`](CHANGELOG.md) | Changes to this repo's own setup: root files, CI, `render.yaml` and the docs outside `map/` |
| [`render_deployment.md`](render_deployment.md) | How the map is published on Render from `render.yaml`: setup, security checks, deploys and troubleshooting |

## Conventions

- The map keeps its `CHANGELOG.md`, with versions in the form `xx.yy.zz`. See [AI/CLAUDE.md](AI/CLAUDE.md#versioning-and-changelogs).
- The database schema, the deployment guide for database changes, and the portal's docs are in SSSC's internal repository.

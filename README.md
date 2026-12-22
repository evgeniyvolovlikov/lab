# LAB — Market & Engineering Laboratory

A personal research workspace for market analysis, investment research, algorithms, Python
experiments, a knowledge base, and career tracking.

The project is a monorepo. The Angular frontend is implemented; the Python backend and deployment
infrastructure are planned, not present yet.

## Getting started

Use Node.js 24.24.0 (see `.node-version`) and pnpm 12.26.0 (see `frontend/package.json`).

```bash
cd frontend
corepack enable
pnpm install --frozen-lockfile
pnpm start:mock
```

Open http://localhost:4200. Use the login preview link to enter the workspace. Authentication and
market data are not implemented yet; mock mode provides an infrastructure health endpoint only.

See [frontend README](frontend/README.md) for all commands and
[architecture](docs/architecture/README.md) for boundaries, environments, and testing decisions.

## Repository layout

- `frontend/config/` — tool configuration
- `frontend/src/` — Angular application and colocated unit tests
- `frontend/tests/` — E2E and visual tests
- `docs/` — architecture and decision records

Backend and deploy directories will be added when their implementation begins.

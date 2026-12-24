# LAB — Market & Engineering Laboratory

A personal research workspace for software engineering, financial learning, knowledge management and
career tracking. The Angular frontend is implemented in a modular monorepo; a Python/FastAPI backend
and deployment infrastructure are planned.

## Workspace

| Area                            | Current status                                                                           |
| ------------------------------- | ---------------------------------------------------------------------------------------- |
| Knowledge base                  | Create, edit, filter and archive articles, notes, categories, types and tags             |
| Algorithms & data structures    | Categories, theory articles, practice problems and recorded solutions                    |
| Jobs                            | Browse/filter fictional vacancies, favorites, archive and simulated application tracking |
| Dashboard, finance & Python Lab | Navigation and placeholder screens; business logic is planned                            |
| Authentication                  | Login layout and preview navigation only                                                 |

The working modules use MSW and IndexedDB. Data persists in the browser, and no real credentials,
provider APIs, transactions, trades or job applications are used. This is a portfolio prototype, not
an authenticated service or a live trading application.

## Getting started

Use Node.js 24.24.0 (see `.node-version`) and pnpm 12.26.0 (see `frontend/package.json`).

```bash
cd frontend
corepack enable
pnpm install --frozen-lockfile
pnpm start:mock
```

Open http://localhost:4200. Use the login preview link to enter the workspace. Try the knowledge
base, algorithms and jobs in either theme. The UI supports English, Russian and Simplified Chinese.
Demo records are local to the current origin; do not enter sensitive personal data.

## Architecture and quality

- Angular standalone components, OnPush, Signals, Signal Forms, RxJS and TypeScript.
- Feature-Sliced Design with narrow public APIs and enforced import boundaries.
- Shared SCSS tokens, reusable controls, accessibility and responsive light/dark layouts.
- Vitest, Playwright (Chromium, Firefox, WebKit), axe, visual regression, quality gates and
  Gitleaks.

See [frontend README](frontend/README.md) for all commands and
[architecture](docs/architecture/README.md) for boundaries, environments, production requirements
and testing decisions.

## Repository layout

- `frontend/config/` — tool configuration
- `frontend/src/` — Angular application and colocated unit tests
- `frontend/tests/` — E2E and visual tests
- `frontend/docs/` — domain and internal API contracts
- `docs/` — architecture and decision records

Backend and deploy directories will be added when their implementation begins.

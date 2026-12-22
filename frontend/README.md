# Lab — frontend

Angular application, organized by Feature-Sliced Design. Run the following commands from
`frontend/`.

## Development

Use the Node.js version pinned in the repository root `.node-version` (24.24.0). Node 26 is outside
the supported engine range. With nvm, run `nvm install 24.24.0` and `nvm use 24.24.0` before
installing dependencies.

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm start
```

Open http://localhost:4200.

## Configuration

Tool settings live in `config/`: TypeScript, ESLint, Prettier, Stylelint, lint-staged, Commitlint,
Vitest and Playwright, including the Prettier ignore rules. CLI commands and editor settings
reference these files explicitly. The Angular CLI reads `angular.json` from the workspace root;
`tsconfig.json` remains a TypeScript solution entry point. Git hooks, editor discovery files and
GitHub Actions remain in their required locations.

## Quality and testing

| Command                | Purpose                                                                  |
| ---------------------- | ------------------------------------------------------------------------ |
| `pnpm validate`        | Typecheck, formatting, lint, unit tests and production build             |
| `pnpm test`            | Unit tests in watch mode                                                 |
| `pnpm test:run`        | Unit tests once                                                          |
| `pnpm test:coverage`   | Unit tests and coverage thresholds; HTML and LCOV reports in `coverage/` |
| `pnpm test:e2e`        | Playwright desktop and mobile Chromium tests                             |
| `pnpm test:e2e:ui`     | Interactive Playwright runner                                            |
| `pnpm test:e2e:report` | Open the last HTML report                                                |

Install the Playwright browser once before running browser tests:

```bash
pnpm exec playwright install chromium
pnpm test:e2e
```

Unit/component tests stay colocated with the implementation in `src/**/*.spec.ts`. Browser tests are
in `tests/e2e/`; the runner starts a production-configured server on port 4300. The suite checks
navigation, sidebar geometry and scrolling, theme persistence, SVG assets, WCAG accessibility via
axe, and captures both themes in the Playwright report. The screenshots are diagnostic attachments,
not pixel-comparison baselines yet.

CI runs unit coverage, browser tests, quality checks, the production build and secret scanning
independently. Coverage and browser reports are uploaded as artifacts.

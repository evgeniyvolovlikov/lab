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
pnpm start:mock
```

Open http://localhost:4200. Mock mode supplies the knowledge base, algorithms and vacancies through
MSW with local IndexedDB persistence; `pnpm start` uses the development API proxy to the future
Python server at port 8000.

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
in `tests/e2e/`; the runner starts a production server on port 4300 and a separate mock server
on 4301. The suite checks navigation, sidebar geometry and scrolling, theme persistence, SVG assets,
WCAG accessibility via axe, and captures both themes in the Playwright report. The E2E screenshots
are diagnostic attachments; strict comparisons use committed Linux references in `tests/visual/`.

CI runs unit coverage, Chromium/Firefox/WebKit tests, strict visual comparisons, quality checks,
production build and secret scanning independently. Coverage and browser reports are uploaded as
artifacts.

## API and environments

`src/shared/config/` contains typed environment values, while `config/proxy.conf.json` forwards real
development requests. `ApiClient` uses Angular HttpClient and normalizes API transport errors. The
mock handlers include health, knowledge base, algorithm catalog and jobs. See the
[architecture guide](../docs/architecture/README.md) and domain contracts in `docs/`.

## Cross-browser and visual tests

```bash
pnpm exec playwright install chromium firefox webkit
pnpm test:e2e:cross-browser
pnpm test:visual
```

To deliberately create or update platform-specific visual references:

```bash
pnpm test:visual:update
```

Inspect the images under `tests/visual/baselines/`, review the diff, and commit intended changes.
Linux (Ubuntu 24.04) is the CI baseline platform. On macOS, create local macOS references if running
visual comparisons. Do not copy one platform's references to another.

## Knowledge Base (mock API)

Use `pnpm start:mock` and open `/blog`. The list uses the same HTTP client as a future backend; the
mock data only exists in the MSW configuration. The production build does not include the mock
worker or fixtures.

- `GET /api/posts`: query parameters `status` (all/draft/published/archived), `type`
  (all/article/note/book-summary/research/cheat-sheet/journal/tutorial), `q`, `category`, `tag`,
  `sort` (newest/oldest/title), `page` (one-based), and `pageSize` (currently fixed to 6 for this
  view). Response: items, total, page, pageSize.
- `GET /api/posts/filters`: unique categories (id/title) and tags (strings).
- Material type, category, tags and status are independent dimensions. The All view excludes
  archived posts. Published means ready; the demo does not publish to the internet. Real
  authentication is not yet implemented.
- Filters and page are encoded in the URL. Changing a filter resets the page; requests are cancelled
  when the query changes. Search is submitted explicitly.
- The UI is translated into English, Russian and Simplified Chinese. Mock post content and category
  titles are sample user data, not translation keys.

Post creation, editing, deletion, archiving mutations and persistence are intentionally deferred to
the editor/CRUD stages. No fake action buttons are displayed.

### Material detail and Markdown

- `/blog/:id` loads `GET /api/posts/:id`; list filters are preserved when navigating back.
- Material content is Markdown, not trusted HTML. The shared viewer renders GFM, tables and code.
  Raw HTML is escaped, links are restricted to HTTP(S) or fragments, remote images are blocked, and
  only raster images under `/images/` are accepted. Angular applies its HTML sanitizer on the
  ordinary template binding; do not use `bypassSecurityTrustHtml` for material content.
- Code blocks use plain, theme-aware monospaced text without syntax highlighting or a highlighter
  dependency. Formula rendering and authenticated media uploads are separate tasks.

### Production deployment security gate

This frontend is still a prototype without authentication. A private layout and the "Ready" material
status are not access-control mechanisms. Do not deploy personal diaries, credentials or other
sensitive materials with the mock data or in the public repository.

Before exposing private data:

- Build with `pnpm build`, never `start:mock` or `build:mock`. Only serve the production browser
  directory; do not serve the source repository, development server or mock worker.
- Require HTTPS. Serve the API on the same origin; enforce authentication and ownership checks on
  **every** backend endpoint, including detail, search, archive and media endpoints. Return 401/403
  or 404 as appropriate, and ensure responses containing personal content use
  `Cache-Control: no-store`. Keep secrets and broker credentials on the backend, never in Angular
  environment files.
- If using cookie sessions, use Secure, HttpOnly and appropriate SameSite settings, plus CSRF
  protection on writes. Validate inputs and enforce request/content-size limits server-side.
- Configure CSP and Trusted Types according to Angular's deployment guidance (including a
  per-response nonce for framework-generated styles or the supported automatic CSP setup). Verify
  the policy against the final served build; avoid unsafe-eval and broad source allowlists.
  Configure frame-ancestors, object-src, base-uri, X-Content-Type-Options, Referrer-Policy and HSTS
  after HTTPS is established. Use a restrictive image and connection allowlist.
- Plan dependency vulnerability scanning, security headers checks, abuse limits, backups and
  authenticated integration tests before public release.

Official reference: https://angular.dev/best-practices/security

### Create and edit materials

- `/blog/new` creates a material (default status: draft); `/blog/:id/edit` edits it.
- `POST /api/posts` and `PATCH /api/posts/:id` accept a bounded, typed Markdown payload. The mock
  validates payloads and generates IDs and timestamps. Separate PATCH /api/posts/:id/status and
  DELETE /api/posts/:id support archiving, restoring as draft, and confirmed deletion.
- Angular Signal Forms validate required fields and content limits. The shared MarkdownEditor
  supplies an editor, split view and preview with the existing sanitized MarkdownViewer. A
  navigation guard and beforeunload warning protect unsaved changes; failed saves retain edits.
- MSW writes persist in IndexedDB (database lab.mock.blog) only in mock/test mode. All reads and
  writes use HTTP handlers; mutation snapshots are transactional across tabs. The database is
  origin/browser-profile specific, not encrypted or backed up. Clearing site data removes it; do not
  rely on it for confidential or irreplaceable records. Private production data requires an
  authenticated FastAPI backend. Storage failures return HTTP 503 rather than silently saving.

### Algorithms catalog

The algorithms catalog has independent domain models and mock storage. Create, rename and delete
categories at /algorithms; deletion of a linked category is blocked. Topic and problem cards are
read-only in this increment. See [Algorithms domain model](docs/algorithms-domain.md) for all
fields, relationships and implemented vs planned API contracts.

Blog types, categories and tags can be created inline while composing a material or managed from the
blog list. Multiple categories per material are supported. See
[Blog domain model](docs/blog-domain.md) for the API, migration and deletion rules.

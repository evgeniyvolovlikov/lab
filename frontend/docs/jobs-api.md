# Jobs workspace

The Angular UI depends on the internal Jobs API, not on provider APIs. MSW currently serves the
contract and stores tracking data in the independent IndexedDB database `lab.mock.jobs`. Seed
vacancies, employers and resumes are fictional. No provider is contacted, and no application is sent
to a real employer.

## Contract

Types are defined in `src/entities/vacancy/model/vacancy.ts`.

| Method | Path                       | Purpose                                                        |
| ------ | -------------------------- | -------------------------------------------------------------- |
| GET    | /api/jobs                  | Filtered, paginated vacancies and overall tracking counts      |
| GET    | /api/jobs/:id              | Vacancy details and available resume options                   |
| PATCH  | /api/jobs/:id/tracking     | Update exactly one of favorite, archived or application status |
| POST   | /api/jobs/:id/applications | Create one simulated API or manually recorded application      |

List query parameters: `q`, `location`, `source`, `level`, `mode`, `salary`, `view`, `sort`, `page`,
`pageSize`. The current page size is six. The list excludes archived vacancies except in the archive
view. Favorites and applications retain their tracking information when archived. Salary currencies
are displayed without conversion.

Tracking payloads: `{"favorite":true}`, `{"archived":false}`, `{"status":"interview"}`.

Application payload: `{"resumeId":"python-resume","coverLetter":"Example","method":"api"}`. For an
external-only provider, `method` is `manual` and the resume/letter must be empty. This only records
the user's confirmation of an application made elsewhere. Duplicate applications return 409, missing
entities return 404, invalid writes return 422 and unavailable mock storage returns 503.

## FastAPI transition

Implement the same internal endpoints and persist the user's records server-side. Keep provider
adapters, OAuth credentials, resume access, rate limiting, and request deduplication on the backend;
never send provider secrets to Angular. Provider-native IDs are namespaced by source and mapped to
an internal stable ID. Verify each provider's supported operations before enabling API applications.
Derive access and ownership from the authenticated user. Do not treat demo tracking as real
submissions, or migrate demo resume identifiers into production.

Use `applyMode` and `coverLetterRequired` from the backend to determine the available actions. The
frontend already handles loading, missing records, request failures and validation. Only permit safe
HTTP(S) source links; treat the description as text.

Saved searches, real resume management, additional provider integrations, synchronization of
external application statuses, and advanced analytics are outside this first implementation.

Development: `pnpm start:mock`. Browser data is local to the current origin; clearing IndexedDB
resets the demo.

import { HttpResponse, http } from 'msw';

import { type Vacancy, parseJobQuery } from '@entities/vacancy';

import { withMockSnapshot } from '../storage/mock-snapshot';
import { JobStore } from './job-store';

function withJobs(
    mode: IDBTransactionMode,
    operation: (store: JobStore) => Response,
): Promise<Response> {
    return withMockSnapshot<readonly Vacancy[], Response>(
        'lab.mock.jobs',
        'jobs',
        mode,
        (initial) => {
            const store = new JobStore(initial);
            return { result: operation(store), snapshot: store.snapshot() };
        },
    );
}

const statusCodes = { invalid: 422, 'not-found': 404, conflict: 409 } as const;

export function createJobHandlers(storage = withJobs): ReturnType<typeof http.get>[] {
    async function respond(
        mode: IDBTransactionMode,
        operation: (store: JobStore) => Response,
    ): Promise<Response> {
        try {
            return await storage(mode, operation);
        } catch {
            return HttpResponse.json({ detail: 'Mock storage unavailable' }, { status: 503 });
        }
    }

    async function mutate(request: Request, id: string, apply: boolean): Promise<Response> {
        const value = await request.json().catch(() => undefined);
        return respond('readwrite', (store) => {
            const result = apply ? store.apply(id, value) : store.track(id, value);
            return result.kind === 'success'
                ? HttpResponse.json(result.value, { status: apply ? 201 : 200 })
                : HttpResponse.json({ detail: result.kind }, { status: statusCodes[result.kind] });
        });
    }

    return [
        http.get('/api/jobs', ({ request }) =>
            respond('readonly', (store) =>
                HttpResponse.json(store.list(parseJobQuery(new URL(request.url).searchParams))),
            ),
        ),
        http.get('/api/jobs/:id', ({ params }) =>
            respond('readonly', (store) => {
                const detail = store.detail(String(params['id']));
                return detail
                    ? HttpResponse.json(detail)
                    : HttpResponse.json({ detail: 'not-found' }, { status: 404 });
            }),
        ),
        http.patch('/api/jobs/:id/tracking', ({ request, params }) =>
            mutate(request, String(params['id']), false),
        ),
        http.post('/api/jobs/:id/applications', ({ request, params }) =>
            mutate(request, String(params['id']), true),
        ),
    ];
}

export const jobHandlers = createJobHandlers();

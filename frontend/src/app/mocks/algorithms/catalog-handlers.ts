import { HttpResponse, http } from 'msw';

import { withMockSnapshot } from '../storage/mock-snapshot';
import type { CatalogSnapshot } from './catalog-fixtures';
import { CatalogStore } from './catalog-store';

function withCatalog(
    mode: IDBTransactionMode,
    operation: (store: CatalogStore) => Response,
): Promise<Response> {
    return withMockSnapshot<CatalogSnapshot, Response>(
        'lab.mock.algorithms',
        'catalog',
        mode,
        (initial) => {
            const store = new CatalogStore(initial);
            return { result: operation(store), snapshot: store.snapshot() };
        },
    );
}

const statusCodes = { invalid: 422, conflict: 409, 'not-found': 404 } as const;

export function createCatalogHandlers(storage = withCatalog): ReturnType<typeof http.get>[] {
    async function respond(
        mode: IDBTransactionMode,
        operation: (store: CatalogStore) => Response,
    ): Promise<Response> {
        try {
            return await storage(mode, operation);
        } catch {
            return HttpResponse.json({ detail: 'Mock storage unavailable' }, { status: 503 });
        }
    }

    async function write(request: Request, id?: string): Promise<Response> {
        const value = await request.json().catch(() => undefined);
        return respond('readwrite', (store) => {
            const result = store.write(value, id);
            return result.kind === 'success'
                ? HttpResponse.json(result.category, { status: id ? 200 : 201 })
                : HttpResponse.json({ detail: result.kind }, { status: statusCodes[result.kind] });
        });
    }

    async function writeTopic(request: Request, id?: string): Promise<Response> {
        const value = await request.json().catch(() => undefined);
        return respond('readwrite', (store) => {
            const result = store.writeTopic(value, id);
            return result.kind === 'success'
                ? HttpResponse.json(result.topic, { status: id ? 200 : 201 })
                : HttpResponse.json({ detail: result.kind }, { status: statusCodes[result.kind] });
        });
    }

    return [
        http.get('/api/algorithms/catalog', () =>
            respond('readonly', (store) => HttpResponse.json(store.list())),
        ),
        http.get('/api/algorithms/topics/:id', ({ params }) =>
            respond('readonly', (store) => {
                const topic = store.topic(String(params['id']));
                return topic
                    ? HttpResponse.json(topic)
                    : HttpResponse.json({ detail: 'not-found' }, { status: 404 });
            }),
        ),
        http.post('/api/algorithms/topics', ({ request }) => writeTopic(request)),
        http.patch('/api/algorithms/topics/:id/status', async ({ request, params }) => {
            const value = await request.json().catch(() => undefined);
            const status =
                value && typeof value === 'object' && 'status' in value
                    ? value['status']
                    : undefined;
            return respond('readwrite', (store) => {
                const result = store.changeTopicStatus(String(params['id']), status);
                return result.kind === 'success'
                    ? HttpResponse.json(result.topic)
                    : HttpResponse.json(
                          { detail: result.kind },
                          { status: statusCodes[result.kind] },
                      );
            });
        }),
        http.patch('/api/algorithms/topics/:id', ({ request, params }) =>
            writeTopic(request, String(params['id'])),
        ),
        http.delete('/api/algorithms/topics/:id', ({ params }) =>
            respond('readwrite', (store) => {
                const result = store.deleteTopic(String(params['id']));
                return result === 'success'
                    ? new HttpResponse(null, { status: 204 })
                    : HttpResponse.json({ detail: result }, { status: statusCodes[result] });
            }),
        ),
        http.post('/api/algorithms/categories', ({ request }) => write(request)),
        http.patch('/api/algorithms/categories/:id', ({ request, params }) =>
            write(request, String(params['id'])),
        ),
        http.delete('/api/algorithms/categories/:id', ({ params }) =>
            respond('readwrite', (store) => {
                const result = store.delete(String(params['id']));
                return result === 'success'
                    ? new HttpResponse(null, { status: 204 })
                    : HttpResponse.json({ detail: result }, { status: statusCodes[result] });
            }),
        ),
    ];
}

export const catalogHandlers = createCatalogHandlers();

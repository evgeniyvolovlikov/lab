import { HttpResponse, http } from 'msw';

import { classificationKinds, parsePostQuery } from '@entities/post';

import { withMockPosts } from './post-database';
import { queryPosts } from './post-queries';
import type { MockPostStore } from './post-store';

const notFound = (): Response => HttpResponse.json({ detail: 'Not found' }, { status: 404 });
const invalid = (): Response => HttpResponse.json({ detail: 'Invalid material' }, { status: 422 });

export function createPostHandlers(
    storage: (
        mode: IDBTransactionMode,
        operation: (store: MockPostStore) => Response,
    ) => Promise<Response> = withMockPosts,
): ReturnType<typeof http.get>[] {
    async function respond(
        mode: IDBTransactionMode,
        operation: (store: MockPostStore) => Response,
    ): Promise<Response> {
        try {
            return await storage(mode, operation);
        } catch {
            return HttpResponse.json({ detail: 'Mock storage unavailable' }, { status: 503 });
        }
    }

    return [
        http.get('/api/posts', ({ request }) => {
            const query = parsePostQuery(new URL(request.url).searchParams);
            return respond('readonly', (store) =>
                HttpResponse.json(queryPosts(store.list(), query)),
            );
        }),
        http.get('/api/posts/filters', () =>
            respond('readonly', (store) => HttpResponse.json(store.filters())),
        ),
        ...classificationKinds.flatMap((kind) => [
            http.post('/api/posts/' + kind, async ({ request }) => {
                const value = await request.json().catch(() => undefined);
                return respond('readwrite', (store) => {
                    const result = store.saveClassification(kind, value);
                    return result.kind === 'success'
                        ? HttpResponse.json(result.category, { status: 201 })
                        : HttpResponse.json(
                              { detail: result.kind },
                              { status: result.kind === 'conflict' ? 409 : 422 },
                          );
                });
            }),
            http.patch('/api/posts/' + kind + '/:id', async ({ request, params }) => {
                const value = await request.json().catch(() => undefined);
                return respond('readwrite', (store) => {
                    const result = store.saveClassification(kind, value, String(params['id']));
                    return result.kind === 'success'
                        ? HttpResponse.json(result.category)
                        : HttpResponse.json(
                              { detail: result.kind },
                              {
                                  status:
                                      result.kind === 'conflict'
                                          ? 409
                                          : result.kind === 'not-found'
                                            ? 404
                                            : 422,
                              },
                          );
                });
            }),
            http.delete('/api/posts/' + kind + '/:id', ({ params }) =>
                respond('readwrite', (store) => {
                    const result = store.deleteClassification(kind, String(params['id']));
                    return result === 'success'
                        ? new HttpResponse(null, { status: 204 })
                        : HttpResponse.json(
                              { detail: result },
                              { status: result === 'conflict' ? 409 : 404 },
                          );
                }),
            ),
        ]),
        http.get('/api/posts/:id', ({ params }) =>
            respond('readonly', (store) => {
                const post = store.detail(String(params['id']));
                return post ? HttpResponse.json(post) : notFound();
            }),
        ),
        http.post('/api/posts', async ({ request }) => {
            const value = await request.json().catch(() => undefined);
            return respond('readwrite', (store) => {
                const post = store.write(value);
                return post ? HttpResponse.json(post, { status: 201 }) : invalid();
            });
        }),
        http.patch('/api/posts/:id', async ({ request, params }) => {
            const id = String(params['id']);
            const value = await request.json().catch(() => undefined);
            return respond('readwrite', (store) => {
                if (!store.detail(id)) return notFound();
                const post = store.write(value, id);
                return post ? HttpResponse.json(post) : invalid();
            });
        }),
        http.patch('/api/posts/:id/status', async ({ request, params }) => {
            const id = String(params['id']);
            const body = await request.json().catch(() => undefined);
            const status =
                body && typeof body === 'object' && 'status' in body ? body['status'] : undefined;
            return respond('readwrite', (store) => {
                if (!store.detail(id)) return notFound();
                const post = store.changeStatus(id, status);
                return post ? HttpResponse.json(post) : invalid();
            });
        }),
        http.patch('/api/posts/:id/pin', async ({ request, params }) => {
            const id = String(params['id']);
            const body = await request.json().catch(() => undefined);
            return respond('readwrite', (store) => {
                if (!store.detail(id)) return notFound();
                if (
                    !body ||
                    typeof body !== 'object' ||
                    !('pinned' in body) ||
                    typeof body['pinned'] !== 'boolean'
                )
                    return invalid();
                const post = store.setPinned(id, body['pinned']);
                return post ? HttpResponse.json(post) : notFound();
            });
        }),
        http.delete('/api/posts/:id', ({ params }) =>
            respond('readwrite', (store) =>
                store.delete(String(params['id']))
                    ? new HttpResponse(null, { status: 204 })
                    : notFound(),
            ),
        ),
    ];
}

export const postHandlers = createPostHandlers();

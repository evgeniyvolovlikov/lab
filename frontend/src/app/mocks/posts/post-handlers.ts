import { HttpResponse, http } from 'msw';

import { parsePostQuery } from '@entities/post';

import { getPostFilters, queryPosts } from './post-queries';
import { MockPostStore } from './post-store';

// Deliberately mock-only, in-memory state. No private records in browser storage.
const store = new MockPostStore();

export const postHandlers = [
    http.get('/api/posts', ({ request }) => {
        const query = parsePostQuery(new URL(request.url).searchParams);
        return HttpResponse.json(queryPosts(store.list(), query));
    }),
    http.get('/api/posts/filters', () => HttpResponse.json(getPostFilters(store.list()))),
    http.get('/api/posts/:id', ({ params }) => {
        const post = store.detail(String(params['id']));
        return post
            ? HttpResponse.json(post)
            : HttpResponse.json({ detail: 'Not found' }, { status: 404 });
    }),
    http.post('/api/posts', async ({ request }) => {
        const post = store.write(await request.json().catch(() => undefined));
        return post
            ? HttpResponse.json(post, { status: 201 })
            : HttpResponse.json({ detail: 'Invalid material' }, { status: 422 });
    }),
    http.patch('/api/posts/:id', async ({ request, params }) => {
        const id = String(params['id']);
        if (!store.detail(id)) return HttpResponse.json({ detail: 'Not found' }, { status: 404 });
        const post = store.write(await request.json().catch(() => undefined), id);
        return post
            ? HttpResponse.json(post)
            : HttpResponse.json({ detail: 'Invalid material' }, { status: 422 });
    }),
];

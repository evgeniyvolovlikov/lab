import { setupServer } from 'msw/node';

import { createPostHandlers } from './post-handlers';
import { MockPostStore } from './post-store';

const base = new URL('/api/posts', location.href).href;
const payload = {
    title: 'New material',
    excerpt: 'Summary',
    content: '# Example',
    type: 'note',
    categoryId: 'personal',
    tags: [],
    status: 'draft',
};

describe('Mock post HTTP handlers', () => {
    const storage = vi.fn<NonNullable<Parameters<typeof createPostHandlers>[0]>>();
    const server = setupServer(...createPostHandlers(storage));

    beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
    afterAll(() => server.close());
    beforeEach(() => {
        const store = new MockPostStore();
        storage.mockImplementation(async (_mode, operation) => operation(store));
    });

    function write(url: string, method: string, body?: unknown): Promise<Response> {
        return fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
    }

    it('serves the complete lifecycle through HTTP with correct status codes', async () => {
        expect((await fetch(base)).status).toBe(200);
        expect((await fetch(base + '/filters')).status).toBe(200);
        expect((await fetch(base + '/2')).status).toBe(200);
        expect((await fetch(base + '/missing')).status).toBe(404);
        expect((await write(base, 'POST', {})).status).toBe(422);
        const created = await write(base, 'POST', payload);
        expect(created.status).toBe(201);
        const { id } = (await created.json()) as { id: string };
        const item = base + '/' + id;
        expect((await write(item, 'PATCH', { ...payload, title: 'Updated' })).status).toBe(200);
        expect((await write(item, 'PATCH', {})).status).toBe(422);
        expect((await write(base + '/missing', 'PATCH', payload)).status).toBe(404);
        expect((await write(item + '/status', 'PATCH', {})).status).toBe(422);
        expect((await write(item + '/status', 'PATCH', { status: 'archived' })).status).toBe(200);
        expect((await write(item + '/status', 'PATCH', { status: 'draft' })).status).toBe(200);
        expect((await write(base + '/missing/status', 'PATCH', { status: 'draft' })).status).toBe(
            404,
        );
        expect((await write(item, 'DELETE')).status).toBe(204);
        expect((await write(item, 'DELETE')).status).toBe(404);
        expect((await fetch(item)).status).toBe(404);
    });

    it('pins and unpins via HTTP, validates the payload and retains pin on edit', async () => {
        const item = base + '/2';
        expect((await write(item + '/pin', 'PATCH', { pinned: 'true' })).status).toBe(422);
        expect((await write(base + '/missing/pin', 'PATCH', { pinned: true })).status).toBe(404);
        const response = await write(item + '/pin', 'PATCH', { pinned: true });
        expect(response.status).toBe(200);
        const { pinnedAt } = await response.json();
        expect(pinnedAt).toBeTruthy();
        const updated = await write(item, 'PATCH', payload);
        expect((await updated.json()).pinnedAt).toBe(pinnedAt);
        const page = await (await fetch(base)).json();
        expect(page.items[0].id).toBe('2');
        expect(page.items[0].pinnedAt).toBe(pinnedAt);
        const unpinned = await write(item + '/pin', 'PATCH', { pinned: false });
        expect((await unpinned.json()).pinnedAt).toBeNull();
        storage.mockRejectedValue(new Error('Quota denied'));
        expect((await write(item + '/pin', 'PATCH', { pinned: true })).status).toBe(503);
    });

    it('reports the storage error instead of returning a fake success', async () => {
        storage.mockRejectedValue(new Error('Quota denied'));
        expect((await fetch(base)).status).toBe(503);
        expect((await write(base, 'POST', payload)).status).toBe(503);
    });
    it('creates a category and includes it in filters', async () => {
        expect((await write(base + '/categories', 'POST', {})).status).toBe(422);
        expect((await write(base + '/categories', 'POST', { title: 'Books' })).status).toBe(409);
        const response = await write(base + '/categories', 'POST', { title: 'Reading' });
        expect(response.status).toBe(201);
        const category = await response.json();
        const filters = (await (await fetch(base + '/filters')).json()) as {
            categories: unknown[];
        };
        expect(filters.categories).toContainEqual(category);
    });
    it('exposes create, rename and delete for all classification kinds', async () => {
        for (const kind of ['types', 'categories', 'tags']) {
            const url = base + '/' + kind;
            const response = await write(url, 'POST', { title: 'Custom' });
            expect(response.status).toBe(201);
            const { id } = (await response.json()) as { id: string };
            expect((await write(url, 'POST', { title: 'custom' })).status).toBe(409);
            expect((await write(url + '/' + id, 'PATCH', { title: 'Renamed' })).status).toBe(200);
            expect((await write(url + '/' + id, 'PATCH', {})).status).toBe(422);
            expect((await write(url + '/missing', 'PATCH', { title: 'New' })).status).toBe(404);
            expect((await write(url + '/' + id, 'DELETE')).status).toBe(204);
            expect((await write(url + '/' + id, 'DELETE')).status).toBe(404);
        }
        expect((await write(base + '/types/note', 'DELETE')).status).toBe(409);
    });
});

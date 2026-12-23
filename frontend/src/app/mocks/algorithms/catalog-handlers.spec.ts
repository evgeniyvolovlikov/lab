import { setupServer } from 'msw/node';

import { createCatalogHandlers } from './catalog-handlers';
import { CatalogStore } from './catalog-store';

const base = new URL('/api/algorithms', location.href).href;

describe('Algorithm catalog HTTP API', () => {
    const storage = vi.fn<NonNullable<Parameters<typeof createCatalogHandlers>[0]>>();
    const server = setupServer(...createCatalogHandlers(storage));

    beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
    afterAll(() => server.close());
    beforeEach(() => {
        const store = new CatalogStore();
        storage.mockImplementation(async (_mode, operation) => operation(store));
    });

    function request(path: string, method: string, value?: unknown): Promise<Response> {
        return fetch(base + path, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(value),
        });
    }

    it('creates, updates, rejects duplicates, blocks linked deletion and deletes empties', async () => {
        expect((await request('/catalog', 'GET')).status).toBe(200);
        expect((await request('/categories', 'POST', {})).status).toBe(422);
        expect(
            (await request('/categories', 'POST', { name: 'Arrays', description: '' })).status,
        ).toBe(409);
        const create = await request('/categories', 'POST', { name: 'Trie', description: '' });
        expect(create.status).toBe(201);
        const { id } = (await create.json()) as { id: string };
        expect(
            (await request('/categories/' + id, 'PATCH', { name: 'Prefix Trees', description: '' }))
                .status,
        ).toBe(200);
        expect(
            (await request('/categories/unknown', 'PATCH', { name: 'New', description: '' }))
                .status,
        ).toBe(404);
        expect((await request('/categories/arrays', 'DELETE')).status).toBe(409);
        expect((await request('/categories/' + id, 'DELETE')).status).toBe(204);
        expect((await request('/categories/' + id, 'DELETE')).status).toBe(404);
        storage.mockRejectedValue(new Error('Unavailable'));
        expect((await request('/catalog', 'GET')).status).toBe(503);
    });

    it('serves topic lifecycle and rejects invalid mutations', async () => {
        const value = {
            title: 'Search',
            type: 'algorithm',
            status: 'draft',
            categoryIds: ['arrays'],
            summary: '',
            theory: '',
            implementation: '',
            timeComplexity: '',
            spaceComplexity: '',
        };
        expect((await request('/topics/binary-search', 'GET')).status).toBe(200);
        expect((await request('/topics/missing', 'GET')).status).toBe(404);
        expect((await request('/topics', 'POST', {})).status).toBe(422);
        const response = await request('/topics', 'POST', value);
        expect(response.status).toBe(201);
        const { id } = (await response.json()) as { id: string };
        expect(
            (await request('/topics/' + id, 'PATCH', { ...value, title: 'Updated' })).status,
        ).toBe(200);
        expect((await request('/topics/missing', 'PATCH', value)).status).toBe(404);
        expect((await request('/topics/' + id + '/status', 'PATCH', {})).status).toBe(422);
        expect(
            (await request('/topics/' + id + '/status', 'PATCH', { status: 'archived' })).status,
        ).toBe(200);
        expect(
            (await request('/topics/' + id + '/status', 'PATCH', { status: 'draft' })).status,
        ).toBe(200);
        expect((await request('/topics/binary-search', 'DELETE')).status).toBe(409);
        expect((await request('/topics/' + id, 'DELETE')).status).toBe(204);
        expect((await request('/topics/' + id, 'DELETE')).status).toBe(404);
    });

    it('handles problem and nested solution writes and conflicts', async () => {
        const problem = {
            title: 'Practice',
            description: 'Find target',
            difficulty: 'easy',
            sourceUrl: '',
            categoryIds: ['arrays'],
            topicIds: ['binary-search'],
            status: 'draft',
        };
        expect((await request('/problems/missing', 'GET')).status).toBe(404);
        expect((await request('/problems/find-target', 'GET')).status).toBe(200);
        expect((await request('/problems', 'POST', {})).status).toBe(422);
        const created = await request('/problems', 'POST', problem);
        expect(created.status).toBe(201);
        const { id } = (await created.json()) as { id: string };
        expect(
            (await request('/problems/' + id, 'PATCH', { ...problem, status: 'solved' })).status,
        ).toBe(200);
        const value = {
            problemId: id,
            title: 'Solution',
            explanation: '',
            code: 'return -1',
            timeComplexity: 'O(1)',
            spaceComplexity: 'O(1)',
            notes: '',
            status: 'published',
        };
        const path = '/problems/' + id + '/solutions';
        expect((await request(path, 'POST', {})).status).toBe(422);
        const saved = await request(path, 'POST', value);
        expect(saved.status).toBe(201);
        const solution = (await saved.json()) as { id: string };
        expect(
            (await request(path + '/' + solution.id, 'PATCH', { ...value, title: 'Updated' }))
                .status,
        ).toBe(200);
        expect((await request('/problems/' + id, 'DELETE')).status).toBe(409);
        expect((await request(path + '/' + solution.id, 'DELETE')).status).toBe(204);
        expect((await request('/problems/' + id, 'DELETE')).status).toBe(204);
        expect((await request('/problems/' + id, 'DELETE')).status).toBe(404);
    });
});

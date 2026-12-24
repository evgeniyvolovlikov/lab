import { setupServer } from 'msw/node';

import type { JobPage, Vacancy } from '@entities/vacancy';

import { createJobHandlers } from './job-handlers';
import { JobStore } from './job-store';

const base = new URL('/api/jobs', location.href).href;

describe('Jobs mock HTTP API', () => {
    const storage = vi.fn<NonNullable<Parameters<typeof createJobHandlers>[0]>>();
    const server = setupServer(...createJobHandlers(storage));
    beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
    afterAll(() => server.close());
    beforeEach(() => {
        const store = new JobStore();
        storage.mockImplementation(async (_mode, operation) => operation(store));
    });

    function request(path: string, method = 'GET', value?: unknown): Promise<Response> {
        return fetch(base + path, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(value),
        });
    }

    async function list(query = ''): Promise<JobPage> {
        const response = await request(query);
        expect(response.status).toBe(200);
        return (await response.json()) as JobPage;
    }

    it('filters by source, level, format, location, search, salary and paginates sorted results', async () => {
        expect((await list()).total).toBe(12);
        expect((await list()).items).toHaveLength(6);
        expect((await list('?page=2')).page).toBe(2);
        expect((await list('?page=99')).page).toBe(2);
        expect((await list('?sort=oldest')).items[0]?.id).toBe('research-engineer');
        expect(
            (
                await list(
                    '?q=Python%20FastAPI&source=hh&level=middle&mode=remote&location=Moscow&salary=specified',
                )
            ).items.map((job) => job.id),
        ).toEqual(['python-backend']);
        expect((await list('?q=unknown')).total).toBe(0);
        expect((await request('/python-backend')).status).toBe(200);
        expect((await request('/missing')).status).toBe(404);
    });

    it('persists independent tracking and simulates validated applications without duplicates', async () => {
        const id = '/python-backend';
        expect((await request(id + '/tracking', 'PATCH', { favorite: true })).status).toBe(200);
        expect((await list('?view=favorites')).total).toBe(1);
        expect((await request(id + '/applications', 'POST', {})).status).toBe(422);
        expect(
            (
                await request(id + '/applications', 'POST', {
                    resumeId: 'missing',
                    coverLetter: 'hello',
                    method: 'api',
                })
            ).status,
        ).toBe(422);
        expect(
            (
                await request(id + '/applications', 'POST', {
                    resumeId: 'python-resume',
                    coverLetter: '  ',
                    method: 'api',
                })
            ).status,
        ).toBe(422);
        const payload = { resumeId: 'python-resume', coverLetter: 'Hello', method: 'api' };
        const response = await request(id + '/applications', 'POST', payload);
        expect(response.status).toBe(201);
        expect(((await response.json()) as Vacancy).application?.method).toBe('api');
        expect((await request(id + '/applications', 'POST', payload)).status).toBe(409);
        expect((await list('?view=applications')).counts.applications).toBe(1);
        expect((await request(id + '/tracking', 'PATCH', { status: 'interview' })).status).toBe(
            200,
        );
        expect((await list()).counts.interviews).toBe(1);
        expect((await request(id + '/tracking', 'PATCH', { archived: true })).status).toBe(200);
        expect((await list('?view=archive')).total).toBe(1);
        expect((await list('?view=applications')).total).toBe(0);
        expect((await request(id + '/tracking', 'PATCH', { archived: false })).status).toBe(200);
        expect((await list('?view=applications')).items[0]?.application?.status).toBe('interview');
        expect((await request(id + '/tracking', 'PATCH', { favorite: false })).status).toBe(200);
        expect((await list('?view=favorites')).total).toBe(0);
    });

    it('distinguishes manual applications, rejects invalid tracking and handles storage errors', async () => {
        const id = '/angular-fullstack';
        expect(
            (
                await request(id + '/applications', 'POST', {
                    resumeId: 'angular-resume',
                    coverLetter: 'Hello',
                    method: 'api',
                })
            ).status,
        ).toBe(422);
        expect(
            (
                await request(id + '/applications', 'POST', {
                    resumeId: '',
                    coverLetter: '',
                    method: 'manual',
                })
            ).status,
        ).toBe(201);
        expect((await request('/missing/tracking', 'PATCH', { favorite: true })).status).toBe(404);
        expect((await request('/missing/applications', 'POST', {})).status).toBe(404);
        expect(
            (await request(id + '/tracking', 'PATCH', { favorite: true, archived: true })).status,
        ).toBe(422);
        expect((await request(id + '/tracking', 'PATCH', { status: 'unknown' })).status).toBe(422);
        expect(
            (await request('/quant-developer/tracking', 'PATCH', { status: 'offer' })).status,
        ).toBe(422);
        expect(
            (await request('/quant-developer/tracking', 'PATCH', { archived: true })).status,
        ).toBe(200);
        expect(
            (
                await request('/quant-developer/applications', 'POST', {
                    resumeId: 'python-resume',
                    coverLetter: '',
                    method: 'api',
                })
            ).status,
        ).toBe(409);
        storage.mockRejectedValue(new Error('Unavailable'));
        expect((await request('')).status).toBe(503);
    });
});

import { HttpResponse, http } from 'msw';

// Infrastructure smoke endpoint only; domain contracts will be defined with the backend.
export const handlers = [
    http.get('/api/health', () => HttpResponse.json({ status: 'ok', source: 'mock' })),
];

import { HttpResponse, http } from 'msw';

import { postHandlers } from './posts/post-handlers';

export const handlers = [
    http.get('/api/health', () => HttpResponse.json({ status: 'ok', source: 'mock' })),
    ...postHandlers,
];

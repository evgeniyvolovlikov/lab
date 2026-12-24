import { HttpResponse, http } from 'msw';

import { catalogHandlers } from './algorithms/catalog-handlers';
import { jobHandlers } from './jobs/job-handlers';
import { postHandlers } from './posts/post-handlers';

export const handlers = [
    http.get('/api/health', () => HttpResponse.json({ status: 'ok', source: 'mock' })),
    ...postHandlers,
    ...catalogHandlers,
    ...jobHandlers,
];

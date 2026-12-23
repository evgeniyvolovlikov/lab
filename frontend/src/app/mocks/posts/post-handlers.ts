import { HttpResponse, http } from 'msw';

import { parsePostQuery } from '@entities/post';

import { posts } from './post-fixtures';
import { getPostFilters, queryPosts } from './post-queries';

export const postHandlers = [
    http.get('/api/posts', ({ request }) => {
        const query = parsePostQuery(new URL(request.url).searchParams);
        return HttpResponse.json(queryPosts(posts, query));
    }),
    http.get('/api/posts/filters', () => HttpResponse.json(getPostFilters(posts))),
];

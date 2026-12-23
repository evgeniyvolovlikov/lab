import { HttpResponse, http } from 'msw';

import { parsePostQuery } from '@entities/post';

import { postContent } from './post-content';
import { posts } from './post-fixtures';
import { getPostFilters, queryPosts } from './post-queries';

export const postHandlers = [
    http.get('/api/posts', ({ request }) => {
        const query = parsePostQuery(new URL(request.url).searchParams);
        return HttpResponse.json(queryPosts(posts, query));
    }),
    http.get('/api/posts/filters', () => HttpResponse.json(getPostFilters(posts))),
    http.get('/api/posts/:id', ({ params }) => {
        const post = posts.find((item) => item.id === params['id']);
        return post
            ? HttpResponse.json({ ...post, content: postContent[post.id] ?? post.excerpt })
            : HttpResponse.json({ detail: 'Not found' }, { status: 404 });
    }),
];

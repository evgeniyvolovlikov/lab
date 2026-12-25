import {
    POST_PAGE_SIZE,
    type PostFilters,
    type PostPage,
    type PostQuery,
    type PostSummary,
} from '@entities/post';

export function getPostFilters(posts: readonly PostSummary[]): PostFilters {
    return {
        categories: [
            ...new Map(
                posts.flatMap((post) =>
                    (post.categories ?? [post.category]).map(
                        (category) => [category.id, category] as const,
                    ),
                ),
            ).values(),
        ].sort((a, b) => a.title.localeCompare(b.title)),
        tags: [...new Set(posts.flatMap((post) => post.tags))].sort(),
    };
}

export function queryPosts(posts: readonly PostSummary[], query: PostQuery): PostPage {
    const q = query.q.toLowerCase();
    const matches = posts.filter(
        (post) =>
            (query.status === 'all' ? post.status !== 'archived' : post.status === query.status) &&
            (query.type === 'all' || post.type === query.type) &&
            (!query.category ||
                (post.categories ?? [post.category]).some(
                    (category) => category.id === query.category,
                )) &&
            (!query.tag || post.tags.includes(query.tag)) &&
            (!q ||
                [
                    post.title,
                    post.excerpt,
                    ...(post.categories ?? [post.category]).map((category) => category.title),
                    ...post.tags,
                ].some((value) => value.toLowerCase().includes(q))),
    );

    matches.sort((a, b) => {
        const byPin = Number(Boolean(b.pinnedAt)) - Number(Boolean(a.pinnedAt));
        if (byPin) return byPin;
        const byDate = b.updatedAt.localeCompare(a.updatedAt);
        const result =
            query.sort === 'title'
                ? a.title.localeCompare(b.title)
                : query.sort === 'oldest'
                  ? -byDate
                  : byDate;
        return result || a.id.localeCompare(b.id);
    });

    const page = Math.min(query.page, Math.max(1, Math.ceil(matches.length / POST_PAGE_SIZE)));
    const start = (page - 1) * POST_PAGE_SIZE;
    return {
        items: matches.slice(start, start + POST_PAGE_SIZE),
        total: matches.length,
        page,
        pageSize: POST_PAGE_SIZE,
    };
}

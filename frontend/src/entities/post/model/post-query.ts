import { type PostQuery, postSorts, postStatusFilters, postTypeFilters } from './post';

interface QueryReader {
    get(name: string): string | null;
}

export function parsePostQuery(params: QueryReader): PostQuery {
    const page = Number(params.get('page'));
    return {
        status: postStatusFilters.find((status) => status === params.get('status')) ?? 'all',
        type: postTypeFilters.find((type) => type === params.get('type')) ?? 'all',
        q: params.get('q')?.trim() ?? '',
        category: params.get('category') ?? '',
        tag: params.get('tag') ?? '',
        sort: postSorts.find((sort) => sort === params.get('sort')) ?? 'newest',
        page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    };
}

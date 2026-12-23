export const postStatuses = ['draft', 'published', 'archived'] as const;
export type PostStatus = (typeof postStatuses)[number];

export const postStatusFilters = ['all', ...postStatuses] as const;
export type PostStatusFilter = (typeof postStatusFilters)[number];

export const postSorts = ['newest', 'oldest', 'title'] as const;
export type PostSort = (typeof postSorts)[number];

export const POST_PAGE_SIZE = 6;

export interface PostCategory {
    readonly id: string;
    readonly title: string;
}

export interface PostSummary {
    readonly id: string;
    readonly title: string;
    readonly excerpt: string;
    readonly category: PostCategory;
    readonly tags: readonly string[];
    readonly status: PostStatus;
    readonly updatedAt: string;
}

export interface PostFilters {
    readonly categories: readonly PostCategory[];
    readonly tags: readonly string[];
}

export interface PostQuery {
    readonly status: PostStatusFilter;
    readonly q: string;
    readonly category: string;
    readonly tag: string;
    readonly sort: PostSort;
    readonly page: number;
}

export interface PostPage {
    readonly items: readonly PostSummary[];
    readonly total: number;
    readonly page: number;
    readonly pageSize: number;
}

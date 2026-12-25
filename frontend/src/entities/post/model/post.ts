export const postStatuses = ['draft', 'published', 'archived'] as const;
export type PostStatus = (typeof postStatuses)[number];

export const postStatusFilters = ['all', ...postStatuses] as const;
export type PostStatusFilter = (typeof postStatusFilters)[number];

export const postTypes = [
    'article',
    'note',
    'book-summary',
    'research',
    'cheat-sheet',
    'journal',
    'tutorial',
] as const;
export type BuiltinPostType = (typeof postTypes)[number];
export type PostType = string;

export const postTypeFilters = ['all', ...postTypes] as const;
export type PostTypeFilter = string;

export const postSorts = ['newest', 'oldest', 'title'] as const;
export type PostSort = (typeof postSorts)[number];

export const POST_PAGE_SIZE = 6;

export interface PostCategory {
    readonly id: string;
    readonly title: string;
}

export type ClassificationKind = 'types' | 'categories' | 'tags';
export const classificationKinds = ['types', 'categories', 'tags'] as const;
export interface PostClassification extends PostCategory {
    readonly builtin?: BuiltinPostType;
}

export interface PostSummary {
    readonly id: string;
    readonly title: string;
    readonly type: PostType;
    readonly excerpt: string;
    readonly category: PostCategory;
    readonly categories?: readonly PostCategory[];
    readonly typeTitle?: string;
    readonly tags: readonly string[];
    readonly status: PostStatus;
    readonly updatedAt: string;
    readonly pinnedAt?: string | null;
}

export interface PostDetail extends PostSummary {
    readonly content: string;
}

export interface PostFilters {
    readonly types?: readonly PostClassification[];
    readonly tagDefinitions?: readonly PostClassification[];
    readonly categories: readonly PostCategory[];
    readonly tags: readonly string[];
}

export interface PostQuery {
    readonly status: PostStatusFilter;
    readonly type: PostTypeFilter;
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

import { type PostStatus, type PostType, postStatuses } from './post';

export const postLimits = {
    title: 160,
    excerpt: 500,
    content: 100_000,
    tags: 12,
    tag: 40,
    tagInput: 500,
} as const;

export interface PostWrite {
    readonly title: string;
    readonly excerpt: string;
    readonly content: string;
    readonly type: PostType;
    readonly categoryId: string;
    readonly categoryIds?: readonly string[];
    readonly tags: readonly string[];
    readonly status: PostStatus;
}

export function parseTags(value: string): string[] {
    return [
        ...new Set(
            value
                .split(',')
                .map((tag) => tag.trim())
                .filter(Boolean),
        ),
    ];
}

export function isPostWrite(value: unknown): value is PostWrite {
    if (!value || typeof value !== 'object') return false;
    const item = value as Record<string, unknown>;
    return (
        typeof item['title'] === 'string' &&
        item['title'].trim().length > 0 &&
        item['title'].length <= postLimits.title &&
        typeof item['excerpt'] === 'string' &&
        item['excerpt'].trim().length > 0 &&
        item['excerpt'].length <= postLimits.excerpt &&
        typeof item['content'] === 'string' &&
        item['content'].trim().length > 0 &&
        item['content'].length <= postLimits.content &&
        typeof item['categoryId'] === 'string' &&
        item['categoryId'].length > 0 &&
        typeof item['type'] === 'string' &&
        isPostId(item['type']) &&
        item['type'] !== 'all' &&
        (item['categoryIds'] === undefined ||
            (Array.isArray(item['categoryIds']) &&
                item['categoryIds'].length <= 30 &&
                item['categoryIds'].every(
                    (id: unknown) => typeof id === 'string' && isPostId(id),
                ) &&
                item['categoryIds'].includes(item['categoryId']))) &&
        postStatuses.some((status) => status === item['status']) &&
        Array.isArray(item['tags']) &&
        item['tags'].length <= postLimits.tags &&
        item['tags'].every(
            (tag: unknown) =>
                typeof tag === 'string' && tag.trim().length > 0 && tag.length <= postLimits.tag,
        )
    );
}

export function isPostId(id: string): boolean {
    return /^[a-zA-Z0-9_-]{1,128}$/.test(id) && id !== 'filters' && id !== 'new';
}

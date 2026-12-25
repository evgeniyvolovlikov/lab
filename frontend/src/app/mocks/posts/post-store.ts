import {
    type ClassificationKind,
    type PostCategory,
    type PostClassification,
    type PostDetail,
    type PostFilters,
    type PostSummary,
    type PostWrite,
    defaultPostTypes,
    isPostWrite,
    postLimits,
} from '@entities/post';

import { postContent } from './post-content';
import { posts } from './post-fixtures';
import { getPostFilters } from './post-queries';

export interface PostStoreSnapshot {
    readonly materials: readonly PostDetail[];
    readonly categories: readonly PostCategory[];
    readonly types?: readonly PostClassification[];
    readonly tags?: readonly PostClassification[];
}

type ClassificationResult =
    | { kind: 'success'; category: PostClassification }
    | { kind: 'invalid' | 'conflict' | 'not-found' };

const defaultTypes = defaultPostTypes();
const normalize = (title: string): string => title.trim().toLowerCase();
const sort = (items: PostClassification[]): PostClassification[] =>
    items.sort((a, b) => a.title.localeCompare(b.title));

export class MockPostStore {
    private readonly materials: Map<string, PostDetail>;
    private readonly classifications: Record<ClassificationKind, PostClassification[]>;
    private static readonly defaultCategories = [
        ...getPostFilters(posts).categories,
        { id: 'personal', title: 'Personal' },
        { id: 'books', title: 'Books' },
    ];

    constructor(
        initial: readonly PostDetail[] | PostStoreSnapshot = posts.map((post) => ({
            ...post,
            content: postContent[post.id] ?? post.excerpt,
        })),
    ) {
        const snapshot = 'materials' in initial ? initial : undefined;
        const materials = snapshot ? snapshot.materials : (initial as readonly PostDetail[]);
        this.materials = new Map(
            materials.map((post) => [post.id, { ...post, pinnedAt: post.pinnedAt ?? null }]),
        );
        this.classifications = {
            categories: sort(
                snapshot
                    ? [...snapshot.categories]
                    : [
                          ...new Map(
                              [
                                  ...MockPostStore.defaultCategories,
                                  ...getPostFilters(materials).categories,
                              ].map((category) => [category.id, category]),
                          ).values(),
                      ],
            ),
            types: snapshot?.types ? [...snapshot.types] : [...defaultTypes],
            tags: snapshot?.tags ? [...snapshot.tags] : [],
        };
        // Migrate old snapshots without resetting user-managed taxonomies.
        if (!snapshot?.tags) {
            for (const [index, tag] of getPostFilters(materials).tags.entries()) {
                this.ensureTag(tag, 'legacy-tag-' + index);
            }
            for (const post of this.materials.values()) {
                this.materials.set(post.id, {
                    ...post,
                    tags: [...new Set(post.tags.map((tag) => this.ensureTag(tag)))],
                });
            }
        }
    }

    snapshot(): PostDetail[] {
        return Array.from(this.materials.values());
    }

    storedSnapshot(): PostStoreSnapshot {
        return {
            materials: this.snapshot(),
            categories: this.classifications.categories,
            types: this.classifications.types,
            tags: this.classifications.tags,
        };
    }

    createCategory(value: unknown): ClassificationResult {
        return this.saveClassification('categories', value);
    }

    saveClassification(
        kind: ClassificationKind,
        value: unknown,
        id?: string,
    ): ClassificationResult {
        if (
            !value ||
            typeof value !== 'object' ||
            !('title' in value) ||
            typeof value.title !== 'string' ||
            !value.title.trim() ||
            value.title.trim().length > (kind === 'tags' ? postLimits.tag : 80) ||
            (kind === 'tags' && value.title.includes(','))
        )
            return { kind: 'invalid' };
        const title = value.title.trim();
        const items = this.classifications[kind];
        const previous = items.find((item) => item.id === id);
        if (id && !previous) return { kind: 'not-found' };
        if (items.some((item) => item.id !== id && normalize(item.title) === normalize(title)))
            return { kind: 'conflict' };
        const category = { id: id ?? crypto.randomUUID(), title };
        this.classifications[kind] = sort([...items.filter((item) => item.id !== id), category]);
        if (previous) {
            for (const post of this.materials.values()) {
                if (kind === 'types' && post.type === id) {
                    this.materials.set(post.id, { ...post, typeTitle: title });
                } else if (
                    kind === 'categories' &&
                    (post.categories ?? [post.category]).some((item) => item.id === id)
                ) {
                    const categories = (post.categories ?? [post.category]).map((item) =>
                        item.id === id ? category : item,
                    );
                    this.materials.set(post.id, { ...post, category: categories[0]!, categories });
                } else if (kind === 'tags' && post.tags.includes(previous.title)) {
                    this.materials.set(post.id, {
                        ...post,
                        tags: post.tags.map((tag) => (tag === previous.title ? title : tag)),
                    });
                }
            }
        }
        return { kind: 'success', category };
    }

    deleteClassification(
        kind: ClassificationKind,
        id: string,
    ): 'success' | 'conflict' | 'not-found' {
        const item = this.classifications[kind].find((entry) => entry.id === id);
        if (!item) return 'not-found';
        if (
            this.snapshot().some((post) =>
                kind === 'types'
                    ? post.type === id
                    : kind === 'categories'
                      ? (post.categories ?? [post.category]).some((category) => category.id === id)
                      : post.tags.includes(item.title),
            )
        )
            return 'conflict';
        this.classifications[kind] = this.classifications[kind].filter((entry) => entry.id !== id);
        return 'success';
    }

    filters(): PostFilters {
        return {
            categories: this.classifications.categories,
            types: this.classifications.types,
            tags: this.classifications.tags.map((tag) => tag.title).sort(),
            tagDefinitions: this.classifications.tags,
        };
    }

    changeStatus(id: string, status: unknown): PostDetail | undefined {
        const previous = this.detail(id);
        if (!previous) return undefined;
        if (status !== 'archived' && status !== 'draft') return undefined;
        if ((status === 'archived') === (previous.status === 'archived')) return undefined;
        const next: PostDetail = { ...previous, status, updatedAt: new Date().toISOString() };
        this.materials.set(id, next);
        return next;
    }

    setPinned(id: string, pinned: boolean): PostDetail | undefined {
        const previous = this.detail(id);
        if (!previous) return undefined;
        const next: PostDetail = {
            ...previous,
            pinnedAt: pinned ? (previous.pinnedAt ?? new Date().toISOString()) : null,
        };
        this.materials.set(id, next);
        return next;
    }

    delete(id: string): boolean {
        return this.materials.delete(id);
    }

    list(): PostSummary[] {
        return this.snapshot().map((post) => ({
            id: post.id,
            title: post.title,
            type: post.type,
            excerpt: post.excerpt,
            category: post.category,
            categories: post.categories,
            typeTitle: post.typeTitle,
            tags: post.tags,
            status: post.status,
            updatedAt: post.updatedAt,
            pinnedAt: post.pinnedAt ?? null,
        }));
    }

    detail(id: string): PostDetail | undefined {
        return this.materials.get(id);
    }

    write(value: unknown, id?: string): PostDetail | undefined {
        if (!isPostWrite(value)) return undefined;
        const type = this.classifications.types.find((item) => item.id === value.type);
        const categoryIds = [...new Set([value.categoryId, ...(value.categoryIds ?? [])])];
        const categories = categoryIds.map((id) =>
            this.classifications.categories.find((item) => item.id === id),
        );
        if (!type || categories.some((category) => !category)) return undefined;
        const previous = id ? this.detail(id) : undefined;
        if (id && !previous) return undefined;
        if ((value.status === 'archived') !== (previous?.status === 'archived')) return undefined;
        const result = {
            ...this.toDetail(value, categories as PostCategory[], type, id ?? crypto.randomUUID()),
            pinnedAt: previous?.pinnedAt ?? null,
        };
        this.materials.set(result.id, result);
        return result;
    }

    private ensureTag(title: string, id: string = crypto.randomUUID()): string {
        const existing = this.classifications.tags.find(
            (tag) => normalize(tag.title) === normalize(title),
        );
        if (existing) return existing.title;
        this.classifications.tags.push({ id, title });
        return title;
    }

    private toDetail(
        value: PostWrite,
        categories: PostCategory[],
        type: PostClassification,
        id: string,
    ): PostDetail {
        return {
            id,
            category: categories[0]!,
            categories,
            type: value.type,
            ...(type.builtin ? {} : { typeTitle: type.title }),
            status: value.status,
            title: value.title.trim(),
            excerpt: value.excerpt.trim(),
            content: value.content,
            tags: [...new Set(value.tags.map((tag) => this.ensureTag(tag.trim())))],
            updatedAt: new Date().toISOString(),
        };
    }
}

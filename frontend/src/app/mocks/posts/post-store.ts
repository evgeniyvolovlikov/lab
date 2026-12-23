import {
    type PostCategory,
    type PostDetail,
    type PostFilters,
    type PostSummary,
    type PostWrite,
    isPostWrite,
} from '@entities/post';

import { postContent } from './post-content';
import { posts } from './post-fixtures';
import { getPostFilters } from './post-queries';

export interface PostStoreSnapshot {
    readonly materials: readonly PostDetail[];
    readonly categories: readonly PostCategory[];
}

export class MockPostStore {
    private readonly materials: Map<string, PostDetail>;
    private readonly categories: PostCategory[];
    private static readonly defaultCategories = [
        ...getPostFilters(posts).categories,
        { id: 'personal', title: 'Personal' },
        { id: 'books', title: 'Books' },
    ].sort((a, b) => a.title.localeCompare(b.title));

    constructor(
        initial: readonly PostDetail[] | PostStoreSnapshot = posts.map((post) => ({
            ...post,
            content: postContent[post.id] ?? post.excerpt,
        })),
    ) {
        const materials = 'materials' in initial ? initial.materials : initial;
        this.materials = new Map(materials.map((post) => [post.id, post]));
        this.categories = [
            ...new Map(
                [
                    ...MockPostStore.defaultCategories,
                    ...materials.map((post) => post.category),
                    ...('categories' in initial ? initial.categories : []),
                ].map((category) => [category.id, category]),
            ).values(),
        ].sort((a, b) => a.title.localeCompare(b.title));
    }

    snapshot(): PostDetail[] {
        return Array.from(this.materials.values());
    }

    storedSnapshot(): PostStoreSnapshot {
        return { materials: this.snapshot(), categories: this.categories };
    }

    createCategory(
        value: unknown,
    ): { kind: 'success'; category: PostCategory } | { kind: 'invalid' | 'conflict' } {
        if (
            !value ||
            typeof value !== 'object' ||
            !('title' in value) ||
            typeof value.title !== 'string' ||
            !value.title.trim() ||
            value.title.trim().length > 80
        )
            return { kind: 'invalid' };
        const title = value.title.trim();
        if (
            this.categories.some((category) => category.title.toLowerCase() === title.toLowerCase())
        )
            return { kind: 'conflict' };
        const category = { id: crypto.randomUUID(), title };
        this.categories.push(category);
        this.categories.sort((a, b) => a.title.localeCompare(b.title));
        return { kind: 'success', category };
    }

    filters(): PostFilters {
        return { categories: this.categories, tags: getPostFilters(this.list()).tags };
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

    delete(id: string): boolean {
        return this.materials.delete(id);
    }

    list(): PostSummary[] {
        return Array.from(
            this.materials.values(),
            ({ id, title, type, excerpt, category, tags, status, updatedAt }) => ({
                id,
                title,
                type,
                excerpt,
                category,
                tags,
                status,
                updatedAt,
            }),
        );
    }

    detail(id: string): PostDetail | undefined {
        return this.materials.get(id);
    }

    write(value: unknown, id?: string): PostDetail | undefined {
        if (!isPostWrite(value)) return undefined;
        const category = this.categories.find((item) => item.id === value.categoryId);
        if (!category) return undefined;
        const previous = id ? this.detail(id) : undefined;
        if (id && !previous) return undefined;
        if ((value.status === 'archived') !== (previous?.status === 'archived')) return undefined;
        const result = this.toDetail(value, category, id ?? crypto.randomUUID());
        this.materials.set(result.id, result);
        return result;
    }

    private toDetail(value: PostWrite, category: PostCategory, id: string): PostDetail {
        return {
            id,
            category,
            type: value.type,
            status: value.status,
            title: value.title.trim(),
            excerpt: value.excerpt.trim(),
            content: value.content,
            tags: [...new Set(value.tags.map((tag) => tag.trim()))],
            updatedAt: new Date().toISOString(),
        };
    }
}

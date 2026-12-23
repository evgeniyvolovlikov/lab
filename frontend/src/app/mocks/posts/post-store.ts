import {
    type PostCategory,
    type PostDetail,
    type PostSummary,
    type PostWrite,
    isPostWrite,
} from '@entities/post';

import { postContent } from './post-content';
import { posts } from './post-fixtures';
import { getPostFilters } from './post-queries';

export class MockPostStore {
    private readonly materials = new Map(
        posts.map((post): [string, PostDetail] => [
            post.id,
            { ...post, content: postContent[post.id] ?? post.excerpt },
        ]),
    );
    private readonly categories = getPostFilters(posts).categories;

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

import { parsePostQuery } from '@entities/post';

import { posts } from './post-fixtures';
import { getPostFilters, queryPosts } from './post-queries';

describe('mock post queries', () => {
    const query = (params: string): ReturnType<typeof queryPosts> =>
        queryPosts(posts, parsePostQuery(new URLSearchParams(params)));

    it('excludes archived posts, paginates, and clamps out-of-range pages', () => {
        expect(query('').total).toBe(10);
        expect(query('').items).toHaveLength(6);
        expect(query('page=2').items).toHaveLength(4);
        expect(query('page=999').page).toBe(2);
        expect(query('').items.every((post) => post.status !== 'archived')).toBe(true);
        expect(query('status=archived').items.map((post) => post.id)).toEqual(['9', '12']);
    });

    it('combines status, category, tag and case-insensitive search', () => {
        expect(
            query('status=draft&category=python&tag=Pandas&q=HISTORICAL').items.map(
                (post) => post.id,
            ),
        ).toEqual(['3']);
        expect(query('status=draft&category=finance&tag=Pandas').total).toBe(0);
        expect(query('q=missing').page).toBe(1);
        expect(query('q=Pandas').items.map((post) => post.id)).toEqual(['3', '11']);
    });

    it('filters book summaries across categories independently of status and tags', () => {
        expect(query('type=book-summary').items.map((post) => post.id)).toEqual(['6', '10']);
        expect(
            query('type=book-summary&category=algorithms&tag=Graphs').items.map((post) => post.id),
        ).toEqual(['6']);
        expect(query('type=book-summary&category=finance').items.map((post) => post.id)).toEqual([
            '10',
        ]);
        expect(query('type=book-summary&status=draft').total).toBe(0);
        expect(query('type=invalid').total).toBe(0);
        expect(query('type=../invalid').total).toBe(query('').total);
    });

    it('sorts by oldest or title with deterministic ties', () => {
        expect(query('sort=oldest').items[0]?.id).toBe('11');
        expect(query('sort=title').items[0]?.title).toBe('Analyzing historical prices');
        const first = posts[0]!;
        const tied = [
            { ...first, id: 'b' },
            { ...first, id: 'a' },
        ];
        expect(
            queryPosts(tied, parsePostQuery(new URLSearchParams())).items.map((post) => post.id),
        ).toEqual(['a', 'b']);
    });

    it('prioritizes all matching pins before pagination while preserving the selected sort', () => {
        const withPins = posts.map((post) => ({
            ...post,
            pinnedAt: ['7', '11'].includes(post.id) ? '2026-12-25T10:00:00Z' : null,
        }));
        const list = (params: string): ReturnType<typeof queryPosts> =>
            queryPosts(withPins, parsePostQuery(new URLSearchParams(params)));
        expect(
            list('')
                .items.slice(0, 2)
                .map(({ id }) => id),
        ).toEqual(['7', '11']);
        expect(
            list('sort=oldest')
                .items.slice(0, 2)
                .map(({ id }) => id),
        ).toEqual(['11', '7']);
        expect(list('category=finance').items.every(({ pinnedAt }) => !pinnedAt)).toBe(true);
        expect(list('page=2').items.every(({ pinnedAt }) => !pinnedAt)).toBe(true);
        expect(list('').total).toBe(10);
    });

    it('returns unique categories and tags', () => {
        const filters = getPostFilters(posts);
        expect(filters.categories.map((category) => category.id)).toEqual([
            'algorithms',
            'finance',
            'frontend',
            'python',
        ]);
        expect(filters.tags).toContain('Python');
        expect(new Set(filters.tags).size).toBe(filters.tags.length);
    });
});

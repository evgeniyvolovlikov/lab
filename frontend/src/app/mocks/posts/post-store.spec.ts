import { type PostWrite, parsePostQuery } from '@entities/post';

import { getPostFilters, queryPosts } from './post-queries';
import { MockPostStore } from './post-store';

const payload: PostWrite = {
    title: ' New draft ',
    excerpt: ' Example ',
    content: '# Code',
    type: 'note',
    categoryId: 'python',
    tags: ['Python', 'New tag', 'Python'],
    status: 'draft',
};

describe('Mock post store', () => {
    it('creates and updates materials without leaking full content in list responses', () => {
        const store = new MockPostStore();
        const draft = store.write(payload)!;
        expect(draft.title).toBe('New draft');
        expect(draft.status).toBe('draft');
        expect(draft.tags).toEqual(['Python', 'New tag']);
        expect(store.detail(draft.id)?.content).toBe('# Code');
        expect(getPostFilters(store.list()).tags).toContain('New tag');
        const result = queryPosts(store.list(), parsePostQuery(new URLSearchParams('q=New draft')));
        expect(result.items).toHaveLength(1);
        expect(result.items[0]).not.toHaveProperty('content');
        const edited = store.write({ ...payload, title: 'Edited', status: 'published' }, draft.id);
        expect(edited?.id).toBe(draft.id);
        expect(store.detail(draft.id)?.title).toBe('Edited');
        expect(store.detail(draft.id)?.status).toBe('published');
    });

    it('rejects invalid writes, missing materials, and unauthorized archive transitions', () => {
        const store = new MockPostStore();
        expect(store.write(null)).toBeUndefined();
        expect(store.write({ ...payload, categoryId: 'missing' })).toBeUndefined();
        expect(store.write(payload, 'missing')).toBeUndefined();
        expect(store.write({ ...payload, status: 'archived' })).toBeUndefined();
        expect(store.write(payload, '9')).toBeUndefined();
        expect(store.write({ ...payload, status: 'archived' }, '9')?.status).toBe('archived');
        expect(store.list()).toHaveLength(12);
    });
    it('archives, restores as draft, deletes and round-trips the snapshot including an empty store', () => {
        const store = new MockPostStore([]);
        expect(store.list()).toEqual([]);
        expect(store.filters().categories.map(({ id }) => id)).toContain('personal');
        const post = store.write({ ...payload, categoryId: 'books' })!;
        expect(store.changeStatus(post.id, 'published')).toBeUndefined();
        expect(store.changeStatus(post.id, 'draft')).toBeUndefined();
        expect(store.changeStatus('missing', 'archived')).toBeUndefined();
        expect(store.changeStatus(post.id, 'archived')?.status).toBe('archived');
        const next = new MockPostStore(store.snapshot());
        expect(next.detail(post.id)?.content).toBe(payload.content);
        expect(next.changeStatus(post.id, 'archived')).toBeUndefined();
        expect(next.changeStatus(post.id, 'draft')?.status).toBe('draft');
        expect(next.delete(post.id)).toBe(true);
        expect(next.delete(post.id)).toBe(false);
        expect(new MockPostStore(next.snapshot()).list()).toEqual([]);
    });
    it('stores categories separately from posts and migrates older array snapshots', () => {
        const legacy = new MockPostStore().snapshot();
        const store = new MockPostStore(legacy);
        expect(store.createCategory(null).kind).toBe('invalid');
        expect(store.createCategory({ title: 1 }).kind).toBe('invalid');
        expect(store.createCategory({ title: ' ' }).kind).toBe('invalid');
        expect(store.createCategory({ title: 'x'.repeat(81) }).kind).toBe('invalid');
        expect(store.createCategory({ title: ' Books ' }).kind).toBe('conflict');
        const result = store.createCategory({ title: 'Investing notes' });
        if (result.kind !== 'success') throw new Error('Expected category');
        const next = new MockPostStore(store.storedSnapshot());
        expect(next.filters().categories).toContainEqual(result.category);
        expect(next.write({ ...payload, categoryId: result.category.id })?.category).toEqual(
            result.category,
        );
        expect(next.list().length).toBe(legacy.length + 1);
    });
});

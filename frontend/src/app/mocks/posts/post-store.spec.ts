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
});

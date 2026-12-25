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

    it('migrates legacy materials and preserves pins, content and classifications across writes', () => {
        const original = new MockPostStore().storedSnapshot();
        const legacy = {
            ...original,
            materials: original.materials.map((post) => ({ ...post, pinnedAt: undefined })),
        };
        let store = new MockPostStore(legacy);
        const before = store.detail('1')!;
        expect(before.pinnedAt).toBeNull();
        const pinned = store.setPinned('1', true)!;
        expect(pinned.pinnedAt).toBeTruthy();
        expect(pinned.updatedAt).toBe(before.updatedAt);
        expect(pinned.content).toBe(before.content);
        expect(store.setPinned('1', true)?.pinnedAt).toBe(pinned.pinnedAt);
        expect(store.setPinned('missing', true)).toBeUndefined();
        store = new MockPostStore(store.storedSnapshot());
        expect(store.filters()).toEqual(new MockPostStore(legacy).filters());
        expect(store.list().find(({ id }) => id === '1')?.pinnedAt).toBe(pinned.pinnedAt);
        expect(store.write(payload, '1')?.pinnedAt).toBe(pinned.pinnedAt);
        expect(store.changeStatus('1', 'archived')?.pinnedAt).toBe(pinned.pinnedAt);
        expect(store.changeStatus('1', 'draft')?.pinnedAt).toBe(pinned.pinnedAt);
        expect(store.setPinned('1', false)?.pinnedAt).toBeNull();
        expect(new MockPostStore(store.storedSnapshot()).detail('1')?.pinnedAt).toBeNull();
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

describe('Blog classifications', () => {
    it('persists independent types, categories and tags, and protects used values including archives', () => {
        let store = new MockPostStore();
        const type = store.saveClassification('types', { title: 'Reading journal' });
        const category = store.saveClassification('categories', { title: 'Reading' });
        const tag = store.saveClassification('tags', { title: 'My notes' });
        if (type.kind !== 'success' || category.kind !== 'success' || tag.kind !== 'success')
            throw new Error('Expected classifications');
        store = new MockPostStore(store.storedSnapshot());
        expect(store.filters().types).toContainEqual(type.category);
        expect(store.filters().tagDefinitions).toContainEqual(tag.category);
        const post = store.write({
            ...payload,
            type: type.category.id,
            categoryIds: ['python', category.category.id],
            tags: [tag.category.title],
        })!;
        expect(post.categories?.map((item) => item.id)).toEqual(['python', category.category.id]);
        expect(
            queryPosts(
                store.list(),
                parsePostQuery(
                    new URLSearchParams(
                        'category=' + category.category.id + '&type=' + type.category.id,
                    ),
                ),
            ).items.map((item) => item.id),
        ).toContain(post.id);
        store.changeStatus(post.id, 'archived');
        expect(store.deleteClassification('types', type.category.id)).toBe('conflict');
        expect(store.deleteClassification('categories', category.category.id)).toBe('conflict');
        expect(store.deleteClassification('tags', tag.category.id)).toBe('conflict');
        expect(
            store.saveClassification('types', { title: 'Reading notes' }, type.category.id).kind,
        ).toBe('success');
        expect(
            store.saveClassification('categories', { title: 'Reading list' }, category.category.id)
                .kind,
        ).toBe('success');
        expect(store.saveClassification('tags', { title: 'Notes' }, tag.category.id).kind).toBe(
            'success',
        );
        expect(store.detail(post.id)?.typeTitle).toBe('Reading notes');
        expect(store.detail(post.id)?.categories?.[1]?.title).toBe('Reading list');
        expect(store.detail(post.id)?.tags).toEqual(['Notes']);
        store.delete(post.id);
        expect(store.deleteClassification('types', type.category.id)).toBe('success');
        expect(store.deleteClassification('categories', category.category.id)).toBe('success');
        expect(store.deleteClassification('tags', tag.category.id)).toBe('success');
        store = new MockPostStore(store.storedSnapshot());
        expect(store.filters().types).not.toContainEqual(type.category);
        expect(store.filters().tags).not.toContain('Notes');
        expect(store.filters().categories.some((item) => item.id === category.category.id)).toBe(
            false,
        );
    });

    it('validates classification names, referenced ids and deterministic migration', () => {
        const original = new MockPostStore().snapshot();
        const first = new MockPostStore(original);
        const second = new MockPostStore(original);
        expect(first.filters().tagDefinitions).toEqual(second.filters().tagDefinitions);
        expect(first.saveClassification('tags', { title: 'a,b' }).kind).toBe('invalid');
        expect(first.saveClassification('tags', { title: 'x'.repeat(41) }).kind).toBe('invalid');
        expect(first.saveClassification('types', { title: ' NOTE ' }).kind).toBe('conflict');
        expect(first.saveClassification('types', { title: 'New' }, 'missing').kind).toBe(
            'not-found',
        );
        expect(first.deleteClassification('types', 'missing')).toBe('not-found');
        expect(first.write({ ...payload, type: 'missing' })).toBeUndefined();
        expect(first.write({ ...payload, categoryIds: ['python', 'missing'] })).toBeUndefined();
        expect(first.write({ ...payload, tags: ['python', 'Python'] })?.tags).toEqual(['Python']);
    });
});

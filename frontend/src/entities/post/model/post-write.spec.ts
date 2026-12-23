import { type PostWrite, isPostId, isPostWrite, parseTags, postLimits } from './post-write';

const valid: PostWrite = {
    title: 'Example',
    excerpt: 'Summary',
    content: '# Markdown',
    type: 'note',
    categoryId: 'python',
    tags: ['Python'],
    status: 'draft',
};

describe('Post write contract', () => {
    it('validates required fields, length, enum values and tags', () => {
        expect(isPostWrite(valid)).toBe(true);
        for (const invalid of [
            null,
            1,
            {},
            { ...valid, title: ' ' },
            { ...valid, excerpt: '' },
            { ...valid, content: 'a'.repeat(postLimits.content + 1) },
            { ...valid, title: 'a'.repeat(postLimits.title + 1) },
            { ...valid, categoryId: '' },
            { ...valid, type: '../unknown' },
            { ...valid, status: 'unknown' },
            { ...valid, tags: [1] },
            { ...valid, tags: [' '] },
            { ...valid, tags: ['a'.repeat(postLimits.tag + 1)] },
            { ...valid, tags: Array.from({ length: 13 }, (_, index) => String(index)) },
        ]) {
            expect(isPostWrite(invalid)).toBe(false);
        }
    });

    it('normalizes duplicate tags and rejects reserved or path-like identifiers', () => {
        expect(parseTags(' Python, , Python, Graphs ')).toEqual(['Python', 'Graphs']);
        expect(isPostId('abc-123')).toBe(true);
        for (const id of ['new', 'filters', '../health', '/', '', 'a'.repeat(129)])
            expect(isPostId(id)).toBe(false);
    });
});

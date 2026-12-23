import { CatalogStore } from './catalog-store';

describe('Algorithm catalog store', () => {
    it('filters archived materials, counts links and never returns theory or code', () => {
        const first = new CatalogStore();
        const snapshot = first.snapshot();
        const store = new CatalogStore({
            ...snapshot,
            topics: snapshot.topics.map((topic, index) =>
                index ? { ...topic, status: 'archived' } : topic,
            ),
            problems: snapshot.problems.map((problem) => ({ ...problem, status: 'solved' })),
        });
        expect(store.list().topics).toHaveLength(1);
        expect(store.list().topics[0]).not.toHaveProperty('implementation');
        expect(store.list().problems[0]).not.toHaveProperty('description');
        expect(store.list().solvedCount).toBe(1);
        expect(
            store.list().categories.find((category) => category.id === 'arrays')?.topicCount,
        ).toBe(1);
        expect(store.delete('linked-lists')).toBe('conflict');
        expect(store.delete('searching')).toBe('conflict');
        expect(store.delete('unknown')).toBe('not-found');
    });

    it('creates, renames and deletes persistent categories without changing IDs', () => {
        const store = new CatalogStore();
        expect(store.write(null).kind).toBe('invalid');
        expect(store.write({ name: ' ', description: '' }).kind).toBe('invalid');
        expect(store.write({ name: 'A'.repeat(81), description: '' }).kind).toBe('invalid');
        expect(store.write({ name: 'New', description: null }).kind).toBe('invalid');
        expect(store.write({ name: 'New', description: 'A'.repeat(501) }).kind).toBe('invalid');
        expect(store.write({ name: ' arrays ', description: '' }).kind).toBe('conflict');
        expect(store.write({ name: 'New', description: '' }, 'missing').kind).toBe('not-found');
        const result = store.write({ name: ' Trie ', description: ' Prefix tree ' });
        if (result.kind !== 'success') throw new Error('Expected category');
        const id = result.category.id;
        const next = new CatalogStore(store.snapshot());
        expect(next.list().categories.find((category) => category.id === id)?.name).toBe('Trie');
        expect(next.write({ name: 'Prefix Trees', description: '' }, id)).toMatchObject({
            kind: 'success',
            category: { id, name: 'Prefix Trees', createdAt: result.category.createdAt },
        });
        expect(next.write({ name: 'Arrays', description: '' }, id).kind).toBe('conflict');
        expect(next.delete(id)).toBe('success');
        expect(
            new CatalogStore(next.snapshot())
                .list()
                .categories.some((category) => category.id === id),
        ).toBe(false);
    });

    it('renames a referenced category without changing its links', () => {
        const store = new CatalogStore();
        expect(store.write({ name: 'Search', description: '' }, 'searching').kind).toBe('success');
        expect(store.list().topics[0]?.categoryIds).toContain('searching');
        expect(store.list().categories.find((item) => item.id === 'searching')?.name).toBe(
            'Search',
        );
    });
});

describe('Topic lifecycle', () => {
    it('validates, persists, edits, archives, restores and deletes topics', () => {
        const store = new CatalogStore();
        const value = {
            title: 'Search',
            type: 'algorithm',
            status: 'draft',
            categoryIds: ['arrays', 'searching', 'arrays'],
            summary: '',
            theory: '',
            implementation: '',
            timeComplexity: '',
            spaceComplexity: '',
        };
        for (const invalid of [
            null,
            { ...value, type: 'problem' },
            { ...value, status: null },
            { ...value, status: 'unknown' },
            { ...value, title: ' ' },
            { ...value, title: 'a'.repeat(161) },
            { ...value, summary: null },
            { ...value, status: 'published' },
            { ...value, status: 'published', summary: 'Overview' },
            { ...value, categoryIds: [] },
            { ...value, categoryIds: null },
            { ...value, categoryIds: Array(31).fill('arrays') },
            { ...value, categoryIds: [null] },
            { ...value, categoryIds: ['?'] },
            { ...value, categoryIds: ['missing'] },
            { ...value, status: 'archived' },
        ]) {
            expect(store.writeTopic(invalid).kind).toBe('invalid');
        }
        expect(store.writeTopic(value, 'missing').kind).toBe('not-found');
        const result = store.writeTopic(value);
        if (result.kind !== 'success') throw new Error('Expected topic');
        const id = result.topic.id;
        const restoredStore = new CatalogStore(store.snapshot());
        expect(restoredStore.topic(id)?.categoryIds).toEqual(['arrays', 'searching']);
        const updated = {
            ...value,
            status: 'published',
            summary: 'Overview',
            theory: '## Theory',
            implementation: 'print(1)',
        };
        expect(restoredStore.writeTopic(updated, id)).toMatchObject({
            kind: 'success',
            topic: { id, createdAt: result.topic.createdAt },
        });
        expect(restoredStore.changeTopicStatus('missing', 'draft').kind).toBe('not-found');
        expect(restoredStore.changeTopicStatus(id, 'published').kind).toBe('invalid');
        expect(restoredStore.changeTopicStatus(id, 'draft').kind).toBe('invalid');
        expect(restoredStore.changeTopicStatus(id, 'archived').kind).toBe('success');
        expect(restoredStore.list().archivedTopics?.some((t) => t.id === id)).toBe(true);
        expect(restoredStore.list().topics.some((t) => t.id === id)).toBe(false);
        expect(restoredStore.writeTopic(updated, id).kind).toBe('invalid');
        expect(restoredStore.changeTopicStatus(id, 'draft').kind).toBe('success');
        expect(restoredStore.deleteTopic('binary-search')).toBe('conflict');
        expect(restoredStore.deleteTopic(id)).toBe('success');
        expect(restoredStore.deleteTopic(id)).toBe('not-found');
    });
});

describe('Problem and solution lifecycle', () => {
    const problem = {
        title: 'Practice search',
        description: 'Find a target',
        difficulty: 'easy',
        sourceUrl: 'https://example.com/problem',
        categoryIds: ['arrays'],
        topicIds: ['binary-search'],
        status: 'draft',
    } as const;
    const solution = {
        title: 'Iterative',
        explanation: 'Search',
        code: 'return -1',
        timeComplexity: 'O(log n)',
        spaceComplexity: 'O(1)',
        notes: '',
        status: 'published',
    } as const;
    it('validates, persists and protects linked problems and solutions', () => {
        const store = new CatalogStore();
        for (const v of [
            null,
            { ...problem, title: ' ' },
            { ...problem, description: '' },
            { ...problem, difficulty: 'unknown' },
            { ...problem, status: 'invalid' },
            { ...problem, sourceUrl: 'javascript:alert(1)' },
            { ...problem, sourceUrl: 'bad' },
            { ...problem, sourceUrl: 'https://user:pass@example.com' },
            { ...problem, sourceUrl: null },
            { ...problem, categoryIds: [] },
            { ...problem, categoryIds: ['missing'] },
            { ...problem, topicIds: [] },
            { ...problem, topicIds: ['bad?'] },
            { ...problem, topicIds: ['missing'] },
        ])
            expect(store.writeProblem(v).kind).toBe('invalid');
        expect(store.writeProblem(problem, 'missing').kind).toBe('not-found');
        const result = store.writeProblem(problem);
        if (result.kind !== 'success') throw new Error('Expected problem');
        const id = result.value.id;
        const next = new CatalogStore(store.snapshot());
        expect(next.problemDetail(id)?.problem.title).toBe(problem.title);
        expect(next.writeProblem({ ...problem, status: 'solved' }, id).kind).toBe('success');
        expect(next.list().solvedCount).toBe(1);
        expect(next.writeProblem({ ...problem, status: 'archived' }, id).kind).toBe('success');
        expect(next.list().archivedProblems?.map((p) => p.id)).toContain(id);
        const value = { ...solution, problemId: id };
        for (const v of [
            null,
            { ...value, problemId: 'bad?' },
            { ...value, problemId: 'find-target' },
            { ...value, title: '' },
            { ...value, code: '' },
            { ...value, status: 'invalid' },
            { ...value, notes: null },
        ])
            expect(next.writeSolution(id, v).kind).toBe('invalid');
        expect(next.writeSolution('missing', value).kind).toBe('not-found');
        expect(next.writeSolution(id, value, 'missing').kind).toBe('not-found');
        const saved = next.writeSolution(id, value);
        if (saved.kind !== 'success') throw new Error('Expected solution');
        expect(next.writeSolution(id, { ...value, title: 'Recursive' }, saved.value.id).kind).toBe(
            'success',
        );
        expect(next.deleteProblem(id)).toBe('conflict');
        expect(next.deleteSolution('find-target', saved.value.id)).toBe('not-found');
        expect(next.deleteSolution(id, saved.value.id)).toBe('success');
        expect(next.deleteProblem(id)).toBe('success');
        expect(next.deleteProblem(id)).toBe('not-found');
        expect(next.changeTopicStatus('binary-search', 'archived').kind).toBe('success');
        expect(next.writeProblem(problem).kind).toBe('invalid');
    });
});

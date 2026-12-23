import { type AlgorithmCatalog, type Category, isCategoryWrite } from '@entities/algorithm-catalog';

import { type CatalogSnapshot, catalogSeed } from './catalog-fixtures';

type WriteResult =
    | { readonly kind: 'success'; readonly category: Category }
    | { readonly kind: 'invalid' | 'conflict' | 'not-found' };

export class CatalogStore {
    private state: CatalogSnapshot;

    constructor(initial: CatalogSnapshot = catalogSeed) {
        this.state = initial;
    }

    snapshot(): CatalogSnapshot {
        return this.state;
    }

    list(): AlgorithmCatalog {
        const { categories, topics, problems } = this.state;
        const visibleTopics = topics.filter((topic) => topic.status !== 'archived');
        const visibleProblems = problems.filter((problem) => problem.status !== 'archived');
        return {
            categories: categories
                .map((category) => ({
                    ...category,
                    topicCount: visibleTopics.filter((topic) =>
                        topic.categoryIds.includes(category.id),
                    ).length,
                    problemCount: visibleProblems.filter((problem) =>
                        problem.categoryIds.includes(category.id),
                    ).length,
                }))
                .sort((a, b) => a.name.localeCompare(b.name)),
            topics: visibleTopics.map(({ id, title, summary, categoryIds, type, status }) => ({
                id,
                title,
                summary,
                categoryIds,
                type,
                status,
            })),
            problems: visibleProblems.map(
                ({ id, title, difficulty, categoryIds, topicIds, status }) => ({
                    id,
                    title,
                    difficulty,
                    categoryIds,
                    topicIds,
                    status,
                }),
            ),
            solvedCount: visibleProblems.filter((problem) => problem.status === 'solved').length,
        };
    }

    write(value: unknown, id?: string): WriteResult {
        if (!isCategoryWrite(value)) return { kind: 'invalid' };
        const previous = id
            ? this.state.categories.find((category) => category.id === id)
            : undefined;
        if (id && !previous) return { kind: 'not-found' };
        const name = value.name.trim();
        if (
            this.state.categories.some(
                (category) =>
                    category.id !== id && category.name.toLowerCase() === name.toLowerCase(),
            )
        )
            return { kind: 'conflict' };
        const now = new Date().toISOString();
        const category: Category = {
            id: previous?.id ?? crypto.randomUUID(),
            name,
            description: value.description.trim(),
            createdAt: previous?.createdAt ?? now,
            updatedAt: now,
        };
        this.state = {
            ...this.state,
            categories: [
                ...this.state.categories.filter((item) => item.id !== category.id),
                category,
            ],
        };
        return { kind: 'success', category };
    }

    delete(id: string): 'success' | 'not-found' | 'conflict' {
        if (!this.state.categories.some((category) => category.id === id)) return 'not-found';
        if (
            this.state.topics.some((topic) => topic.categoryIds.includes(id)) ||
            this.state.problems.some((problem) => problem.categoryIds.includes(id))
        )
            return 'conflict';
        this.state = {
            ...this.state,
            categories: this.state.categories.filter((category) => category.id !== id),
        };
        return 'success';
    }
}

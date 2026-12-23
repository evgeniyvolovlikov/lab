import {
    type AlgorithmCatalog,
    type Category,
    type Problem,
    type ProblemDetail,
    type ProblemSummary,
    type Solution,
    type Topic,
    type TopicSummary,
    isCategoryWrite,
    isProblemWrite,
    isSolutionWrite,
    isTopicWrite,
} from '@entities/algorithm-catalog';

import { type CatalogSnapshot, catalogSeed } from './catalog-fixtures';

type WriteResult =
    | { readonly kind: 'success'; readonly category: Category }
    | { readonly kind: 'invalid' | 'conflict' | 'not-found' };

type TopicResult =
    | { readonly kind: 'success'; readonly topic: Topic }
    | { readonly kind: 'invalid' | 'not-found' };

function summarizeTopic({ id, title, summary, categoryIds, type, status }: Topic): TopicSummary {
    return { id, title, summary, categoryIds, type, status };
}

type Mutation<T> =
    { readonly kind: 'success'; readonly value: T } | { readonly kind: 'invalid' | 'not-found' };
function summarizeProblem({
    id,
    title,
    difficulty,
    categoryIds,
    topicIds,
    status,
}: Problem): ProblemSummary {
    return { id, title, difficulty, categoryIds, topicIds, status };
}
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
            topics: visibleTopics.map(summarizeTopic),
            archivedTopics: topics
                .filter((topic) => topic.status === 'archived')
                .map(summarizeTopic),
            problems: visibleProblems.map(summarizeProblem),
            archivedProblems: problems.filter((p) => p.status === 'archived').map(summarizeProblem),
            solvedCount: visibleProblems.filter((problem) => problem.status === 'solved').length,
        };
    }

    topic(id: string): Topic | undefined {
        return this.state.topics.find((topic) => topic.id === id);
    }

    writeTopic(value: unknown, id?: string): TopicResult {
        if (!isTopicWrite(value)) return { kind: 'invalid' };
        const previous = id ? this.topic(id) : undefined;
        if (id && !previous) return { kind: 'not-found' };
        if ((value.status === 'archived') !== (previous?.status === 'archived'))
            return { kind: 'invalid' };
        if (
            value.categoryIds.some(
                (id) => !this.state.categories.some((category) => category.id === id),
            )
        )
            return { kind: 'invalid' };
        const now = new Date().toISOString();
        const topic: Topic = {
            id: previous?.id ?? crypto.randomUUID(),
            createdAt: previous?.createdAt ?? now,
            updatedAt: now,
            title: value.title.trim(),
            summary: value.summary.trim(),
            type: value.type,
            status: value.status,
            categoryIds: [...new Set(value.categoryIds)],
            theory: value.theory,
            implementation: value.implementation,
            timeComplexity: value.timeComplexity.trim(),
            spaceComplexity: value.spaceComplexity.trim(),
        };
        this.replaceTopic(topic);
        return { kind: 'success', topic };
    }

    changeTopicStatus(id: string, status: unknown): TopicResult {
        const previous = this.topic(id);
        if (!previous) return { kind: 'not-found' };
        if (
            (status !== 'archived' && status !== 'draft') ||
            (status === 'archived') === (previous.status === 'archived')
        )
            return { kind: 'invalid' };
        const topic: Topic = { ...previous, status, updatedAt: new Date().toISOString() };
        this.replaceTopic(topic);
        return { kind: 'success', topic };
    }

    deleteTopic(id: string): 'success' | 'not-found' | 'conflict' {
        if (!this.topic(id)) return 'not-found';
        if (this.state.problems.some((problem) => problem.topicIds.includes(id))) return 'conflict';
        this.state = {
            ...this.state,
            topics: this.state.topics.filter((topic) => topic.id !== id),
        };
        return 'success';
    }

    private replaceTopic(topic: Topic): void {
        const topics = this.state.topics;
        this.state = {
            ...this.state,
            topics: topics.some((item) => item.id === topic.id)
                ? topics.map((item) => (item.id === topic.id ? topic : item))
                : [...topics, topic],
        };
    }

    problemDetail(id: string): ProblemDetail | undefined {
        const problem = this.state.problems.find((p) => p.id === id);
        return problem
            ? { problem, solutions: this.state.solutions.filter((s) => s.problemId === id) }
            : undefined;
    }

    writeProblem(value: unknown, id?: string): Mutation<Problem> {
        if (!isProblemWrite(value)) return { kind: 'invalid' };
        const previous = id ? this.problemDetail(id)?.problem : undefined;
        if (id && !previous) return { kind: 'not-found' };
        if (
            value.categoryIds.some((id) => !this.state.categories.some((c) => c.id === id)) ||
            value.topicIds.some((id) => !this.state.topics.some((t) => t.id === id)) ||
            (!previous && value.topicIds.some((id) => this.topic(id)?.status === 'archived'))
        )
            return { kind: 'invalid' };
        const now = new Date().toISOString();
        const problem: Problem = {
            id: previous?.id ?? crypto.randomUUID(),
            createdAt: previous?.createdAt ?? now,
            updatedAt: now,
            title: value.title.trim(),
            description: value.description,
            difficulty: value.difficulty,
            sourceUrl: value.sourceUrl.trim(),
            categoryIds: [...new Set(value.categoryIds)],
            topicIds: [...new Set(value.topicIds)],
            status: value.status,
        };
        this.state = {
            ...this.state,
            problems: [...this.state.problems.filter((p) => p.id !== problem.id), problem],
        };
        return { kind: 'success', value: problem };
    }

    deleteProblem(id: string): 'success' | 'not-found' | 'conflict' {
        const detail = this.problemDetail(id);
        if (!detail) return 'not-found';
        if (detail.solutions.length) return 'conflict';
        this.state = { ...this.state, problems: this.state.problems.filter((p) => p.id !== id) };
        return 'success';
    }

    writeSolution(problemId: string, value: unknown, id?: string): Mutation<Solution> {
        const detail = this.problemDetail(problemId);
        if (!detail) return { kind: 'not-found' };
        if (!isSolutionWrite(value) || value.problemId !== problemId) return { kind: 'invalid' };
        const previous = id ? detail.solutions.find((s) => s.id === id) : undefined;
        if (id && !previous) return { kind: 'not-found' };
        const now = new Date().toISOString();
        const solution: Solution = {
            id: previous?.id ?? crypto.randomUUID(),
            createdAt: previous?.createdAt ?? now,
            updatedAt: now,
            problemId,
            title: value.title.trim(),
            explanation: value.explanation,
            code: value.code,
            timeComplexity: value.timeComplexity.trim(),
            spaceComplexity: value.spaceComplexity.trim(),
            notes: value.notes,
            status: value.status,
        };
        this.state = {
            ...this.state,
            solutions: [...this.state.solutions.filter((s) => s.id !== solution.id), solution],
        };
        return { kind: 'success', value: solution };
    }

    deleteSolution(problemId: string, id: string): 'success' | 'not-found' {
        if (!this.problemDetail(problemId)?.solutions.some((s) => s.id === id)) return 'not-found';
        this.state = { ...this.state, solutions: this.state.solutions.filter((s) => s.id !== id) };
        return 'success';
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

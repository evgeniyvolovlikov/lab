export const topicTypes = ['algorithm', 'data-structure'] as const;
export type TopicType = (typeof topicTypes)[number];
export type MaterialStatus = 'draft' | 'published' | 'archived';
export type ProblemStatus = 'draft' | 'solved' | 'archived';
export type Difficulty = 'easy' | 'medium' | 'hard';

export interface CategoryWrite {
    readonly name: string;
    readonly description: string;
}

export interface Category extends CategoryWrite {
    readonly id: string;
    readonly createdAt: string;
    readonly updatedAt: string;
}

export interface TopicWrite {
    readonly type: TopicType;
    readonly title: string;
    readonly summary: string;
    readonly categoryIds: readonly string[];
    readonly theory: string;
    readonly implementation: string;
    readonly timeComplexity: string;
    readonly spaceComplexity: string;
    readonly status: MaterialStatus;
}

export interface Topic extends TopicWrite {
    readonly id: string;
    readonly createdAt: string;
    readonly updatedAt: string;
}

export interface ProblemWrite {
    readonly title: string;
    readonly description: string;
    readonly difficulty: Difficulty;
    readonly sourceUrl: string;
    readonly categoryIds: readonly string[];
    readonly topicIds: readonly string[];
    readonly status: ProblemStatus;
}

export interface Problem extends ProblemWrite {
    readonly id: string;
    readonly createdAt: string;
    readonly updatedAt: string;
}

export interface SolutionWrite {
    readonly problemId: string;
    readonly title: string;
    readonly explanation: string;
    readonly code: string;
    readonly timeComplexity: string;
    readonly spaceComplexity: string;
    readonly notes: string;
    readonly status: MaterialStatus;
}

export interface Solution extends SolutionWrite {
    readonly id: string;
    readonly createdAt: string;
    readonly updatedAt: string;
}

export interface CategorySummary extends Category {
    readonly topicCount: number;
    readonly problemCount: number;
}

export type TopicSummary = Pick<
    Topic,
    'id' | 'title' | 'summary' | 'type' | 'categoryIds' | 'status'
>;
export type ProblemSummary = Pick<
    Problem,
    'id' | 'title' | 'difficulty' | 'categoryIds' | 'topicIds' | 'status'
>;

export interface AlgorithmCatalog {
    readonly categories: readonly CategorySummary[];
    readonly topics: readonly TopicSummary[];
    readonly problems: readonly ProblemSummary[];
    readonly archivedProblems?: readonly ProblemSummary[];
    readonly archivedTopics?: readonly TopicSummary[];
    readonly solvedCount: number;
}

export type CatalogFilter = 'categories' | 'algorithm' | 'data-structure' | 'archived';
export const categoryLimits = { name: 80, description: 500 } as const;

export function isCategoryWrite(value: unknown): value is CategoryWrite {
    if (!value || typeof value !== 'object') return false;
    const item = value as Record<string, unknown>;
    return (
        typeof item['name'] === 'string' &&
        item['name'].trim().length > 0 &&
        item['name'].trim().length <= categoryLimits.name &&
        typeof item['description'] === 'string' &&
        item['description'].trim().length <= categoryLimits.description
    );
}

export function isCatalogId(id: string): boolean {
    return /^[a-zA-Z0-9_-]{1,128}$/.test(id);
}

export const topicLimits = {
    title: 160,
    summary: 500,
    theory: 100_000,
    implementation: 100_000,
    complexity: 120,
    categories: 30,
} as const;

export function isTopicWrite(value: unknown): value is TopicWrite {
    if (!value || typeof value !== 'object') return false;
    const topic = value as Record<string, unknown>;
    const text = (key: string, limit: number, required = false): boolean => {
        const field = topic[key];
        return typeof field === 'string' && field.length <= limit && (!required || !!field.trim());
    };
    return (
        topicTypes.some((type) => type === topic['type']) &&
        typeof topic['status'] === 'string' &&
        ['draft', 'published', 'archived'].includes(topic['status']) &&
        text('title', topicLimits.title, true) &&
        text('summary', topicLimits.summary, topic['status'] === 'published') &&
        text('theory', topicLimits.theory, topic['status'] === 'published') &&
        text('implementation', topicLimits.implementation) &&
        text('timeComplexity', topicLimits.complexity) &&
        text('spaceComplexity', topicLimits.complexity) &&
        Array.isArray(topic['categoryIds']) &&
        topic['categoryIds'].length > 0 &&
        topic['categoryIds'].length <= topicLimits.categories &&
        topic['categoryIds'].every((id: unknown) => typeof id === 'string' && isCatalogId(id))
    );
}

export interface ProblemDetail {
    readonly problem: Problem;
    readonly solutions: readonly Solution[];
}

export const difficulties = ['easy', 'medium', 'hard'] as const;
export const problemStatuses = ['draft', 'solved', 'archived'] as const;
export const materialStatuses = ['draft', 'published', 'archived'] as const;

function boundedText(value: unknown, limit: number, mandatory = false): value is string {
    return typeof value === 'string' && value.length <= limit && (!mandatory || !!value.trim());
}
function ids(value: unknown, mandatory: boolean): boolean {
    return (
        Array.isArray(value) &&
        (!mandatory || value.length > 0) &&
        value.length <= 30 &&
        value.every((id: unknown) => typeof id === 'string' && isCatalogId(id))
    );
}
export function isSourceUrl(value: unknown): boolean {
    if (!boundedText(value, 2048)) return false;
    if (!value.trim()) return true;
    try {
        const url = new URL(value);
        return (
            (url.protocol === 'https:' || url.protocol === 'http:') &&
            !url.username &&
            !url.password
        );
    } catch {
        return false;
    }
}
export function isProblemWrite(value: unknown): value is ProblemWrite {
    if (!value || typeof value !== 'object') return false;
    const p = value as Record<string, unknown>;
    return (
        boundedText(p['title'], 160, true) &&
        boundedText(p['description'], 100_000, true) &&
        difficulties.some((d) => d === p['difficulty']) &&
        problemStatuses.some((s) => s === p['status']) &&
        isSourceUrl(p['sourceUrl']) &&
        ids(p['categoryIds'], true) &&
        ids(p['topicIds'], true)
    );
}
export function isSolutionWrite(value: unknown): value is SolutionWrite {
    if (!value || typeof value !== 'object') return false;
    const s = value as Record<string, unknown>;
    return (
        typeof s['problemId'] === 'string' &&
        isCatalogId(s['problemId']) &&
        boundedText(s['title'], 160, true) &&
        boundedText(s['explanation'], 100_000) &&
        boundedText(s['code'], 100_000, s['status'] === 'published') &&
        boundedText(s['timeComplexity'], 120) &&
        boundedText(s['spaceComplexity'], 120) &&
        boundedText(s['notes'], 100_000) &&
        materialStatuses.some((status) => status === s['status'])
    );
}

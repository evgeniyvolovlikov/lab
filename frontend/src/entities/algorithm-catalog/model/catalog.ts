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
    readonly solvedCount: number;
}

export type CatalogFilter = 'categories' | 'algorithm' | 'data-structure' | 'problems';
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

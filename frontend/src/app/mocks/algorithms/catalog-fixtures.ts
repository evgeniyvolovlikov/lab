import type { Category, Problem, Solution, Topic } from '@entities/algorithm-catalog';

export interface CatalogSnapshot {
    readonly categories: readonly Category[];
    readonly topics: readonly Topic[];
    readonly problems: readonly Problem[];
    readonly solutions: readonly Solution[];
}

const dates = { createdAt: '2026-12-23T00:00:00Z', updatedAt: '2026-12-23T00:00:00Z' };
const categories: Category[] = [
    ['arrays', 'Arrays'],
    ['strings', 'Strings'],
    ['linked-lists', 'Linked Lists'],
    ['stacks-queues', 'Stacks & Queues'],
    ['hash-tables', 'Hash Tables'],
    ['trees', 'Trees'],
    ['heaps', 'Heaps'],
    ['graphs', 'Graphs'],
    ['searching', 'Searching'],
    ['sorting', 'Sorting'],
    ['recursion', 'Recursion & Backtracking'],
    ['dynamic-programming', 'Dynamic Programming'],
    ['greedy', 'Greedy Algorithms'],
    ['bits', 'Bit Manipulation'],
].map(([id, name]) => ({ id: id!, name: name!, description: '', ...dates }));

const topics: Topic[] = [
    {
        id: 'binary-search',
        type: 'algorithm',
        title: 'Binary Search',
        summary: 'Search a sorted sequence.',
        categoryIds: ['searching', 'arrays'],
        theory: 'Halve the search interval on each iteration.',
        implementation:
            'def binary_search(values, target):\n    left, right = 0, len(values) - 1\n    while left <= right:\n        mid = (left + right) // 2\n        if values[mid] == target:\n            return mid\n        if values[mid] < target:\n            left = mid + 1\n        else:\n            right = mid - 1\n    return -1',
        timeComplexity: 'O(log n)',
        spaceComplexity: 'O(1)',
        status: 'published',
        ...dates,
    },
    {
        id: 'singly-linked-list',
        type: 'data-structure',
        title: 'Singly Linked List',
        summary: 'Nodes connected by next pointers.',
        categoryIds: ['linked-lists'],
        theory: 'Each node holds a value and a reference to the next node.',
        implementation:
            'class Node:\n    def __init__(self, value, next_node=None):\n        self.value = value\n        self.next = next_node',
        timeComplexity: 'O(n)',
        spaceComplexity: 'O(n)',
        status: 'published',
        ...dates,
    },
];

const problems: Problem[] = [
    {
        id: 'find-target',
        title: 'Find a target in a sorted array',
        description: 'Return the index of the target or -1.',
        difficulty: 'easy',
        sourceUrl: '',
        categoryIds: ['arrays', 'searching'],
        topicIds: ['binary-search'],
        status: 'draft',
        ...dates,
    },
];

export const catalogSeed: CatalogSnapshot = { categories, topics, problems, solutions: [] };

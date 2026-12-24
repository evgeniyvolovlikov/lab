import type { TranslationKey } from '../lib/i18n/translations';

interface PageRoute {
    readonly path: string;
    readonly title: TranslationKey;
}

// Router paths are relative; navigation links derive their absolute URLs from these values.
export const pageRoutes = {
    login: { path: 'login', title: 'page.login' },
    dashboard: { path: 'dashboard', title: 'page.dashboard' },
    market: { path: 'market', title: 'page.market' },
    trading: { path: 'trading', title: 'page.trading' },
    investments: { path: 'investments', title: 'page.investments' },
    portfolio: { path: 'portfolio', title: 'page.portfolio' },
    algorithms: { path: 'algorithms', title: 'page.algorithms' },
    algorithmCategory: { path: 'algorithms/categories/:id', title: 'page.algorithms' },
    algorithmTopicNew: { path: 'algorithms/topics/new', title: 'algorithms.topic.new' },
    algorithmTopicEdit: { path: 'algorithms/topics/:id/edit', title: 'algorithms.topic.edit' },
    algorithmTopic: { path: 'algorithms/topics/:id', title: 'algorithms.topics' },
    algorithmProblemNew: {
        path: 'algorithms/topics/:topicId/problems/new',
        title: 'algorithms.problem.new',
    },
    algorithmProblem: {
        path: 'algorithms/topics/:topicId/problems/:id',
        title: 'algorithms.filter.problems',
    },
    pythonLab: { path: 'python-lab', title: 'page.pythonLab' },
    blog: { path: 'blog', title: 'page.blog' },
    postNew: { path: 'blog/new', title: 'page.postNew' },
    postEdit: { path: 'blog/:id/edit', title: 'page.postEdit' },
    postDetail: { path: 'blog/:id', title: 'page.postDetail' },
    jobs: { path: 'jobs', title: 'page.jobs' },
    jobDetail: { path: 'jobs/:id', title: 'jobs.details' },
    settings: { path: 'settings', title: 'page.settings' },
    notFound: { path: '**', title: 'page.notFound' },
} as const satisfies Record<string, PageRoute>;

export function pageUrl(route: PageRoute): string {
    return '/' + route.path;
}

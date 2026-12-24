import { Routes } from '@angular/router';

import type { AlgorithmProblem } from '@pages/algorithm-problem';
import type { AlgorithmTopic } from '@pages/algorithm-topic';
import type { PostCompose } from '@pages/post-compose';

import { pageRoutes } from '@shared/config';

import { PrivateLayout } from './layouts/private/private-layout';
import { PublicLayout } from './layouts/public/public-layout';

export const routes: Routes = [
    {
        path: '',
        pathMatch: 'full',
        redirectTo: pageRoutes.login.path,
    },
    {
        path: '',
        component: PublicLayout,
        children: [
            {
                ...pageRoutes.login,
                loadComponent: () => import('@pages/login').then((m) => m.Login),
            },
        ],
    },
    {
        path: '',
        component: PrivateLayout,
        children: [
            {
                ...pageRoutes.dashboard,
                loadComponent: () => import('@pages/dashboard').then((m) => m.Dashboard),
            },
            {
                ...pageRoutes.market,
                loadComponent: () => import('@pages/market').then((m) => m.Market),
            },
            {
                ...pageRoutes.trading,
                loadComponent: () => import('@pages/trading').then((m) => m.Trading),
            },
            {
                ...pageRoutes.investments,
                loadComponent: () => import('@pages/investments').then((m) => m.Investments),
            },
            {
                ...pageRoutes.portfolio,
                loadComponent: () => import('@pages/portfolio').then((m) => m.Portfolio),
            },
            {
                ...pageRoutes.algorithms,
                loadComponent: () => import('@pages/algorithms').then((m) => m.Algorithms),
            },
            {
                ...pageRoutes.algorithmCategory,
                loadComponent: () => import('@pages/algorithms').then((m) => m.Algorithms),
            },
            {
                ...pageRoutes.algorithmTopicNew,
                data: { mode: 'edit' },
                loadComponent: () => import('@pages/algorithm-topic').then((m) => m.AlgorithmTopic),
                canDeactivate: [(component: AlgorithmTopic) => component.canLeave()],
            },
            {
                ...pageRoutes.algorithmTopicEdit,
                data: { mode: 'edit' },
                loadComponent: () => import('@pages/algorithm-topic').then((m) => m.AlgorithmTopic),
                canDeactivate: [(component: AlgorithmTopic) => component.canLeave()],
            },
            {
                ...pageRoutes.algorithmProblemNew,
                loadComponent: () =>
                    import('@pages/algorithm-problem').then((m) => m.AlgorithmProblem),
                canDeactivate: [(component: AlgorithmProblem) => component.canLeave()],
            },
            {
                ...pageRoutes.algorithmProblem,
                loadComponent: () =>
                    import('@pages/algorithm-problem').then((m) => m.AlgorithmProblem),
                canDeactivate: [(component: AlgorithmProblem) => component.canLeave()],
            },
            {
                ...pageRoutes.algorithmTopic,
                data: { mode: 'view' },
                loadComponent: () => import('@pages/algorithm-topic').then((m) => m.AlgorithmTopic),
                canDeactivate: [(component: AlgorithmTopic) => component.canLeave()],
            },
            {
                ...pageRoutes.pythonLab,
                loadComponent: () => import('@pages/python-lab').then((m) => m.PythonLab),
            },
            {
                ...pageRoutes.blog,
                loadComponent: () => import('@pages/blog').then((m) => m.Blog),
            },
            {
                ...pageRoutes.postNew,
                loadComponent: () => import('@pages/post-compose').then((m) => m.PostCompose),
                canDeactivate: [(component: PostCompose) => component.canLeave()],
            },
            {
                ...pageRoutes.postEdit,
                loadComponent: () => import('@pages/post-compose').then((m) => m.PostCompose),
                canDeactivate: [(component: PostCompose) => component.canLeave()],
            },
            {
                ...pageRoutes.postDetail,
                loadComponent: () => import('@pages/post-detail').then((m) => m.PostDetail),
            },
            {
                ...pageRoutes.jobs,
                loadComponent: () => import('@pages/jobs').then((m) => m.Jobs),
            },
            {
                ...pageRoutes.jobDetail,
                loadComponent: () => import('@pages/job-detail').then((m) => m.JobDetail),
            },
            {
                ...pageRoutes.settings,
                loadComponent: () => import('@pages/settings').then((m) => m.Settings),
            },
        ],
    },
    {
        ...pageRoutes.notFound,
        loadComponent: () => import('@pages/not-found').then((m) => m.NotFound),
    },
];

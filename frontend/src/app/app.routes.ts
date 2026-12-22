import { Routes } from '@angular/router';

import { PrivateLayout } from './layouts/private/private-layout';
import { PublicLayout } from './layouts/public/public-layout';

export const routes: Routes = [
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'login',
    },
    {
        path: '',
        component: PublicLayout,
        children: [
            {
                path: 'login',
                title: 'page.login',
                loadComponent: () => import('@pages/login').then((m) => m.Login),
            },
        ],
    },
    {
        path: '',
        component: PrivateLayout,
        children: [
            {
                path: 'dashboard',
                title: 'page.dashboard',
                loadComponent: () => import('@pages/dashboard').then((m) => m.Dashboard),
            },
            {
                path: 'market',
                title: 'page.market',
                loadComponent: () => import('@pages/market').then((m) => m.Market),
            },
            {
                path: 'trading',
                title: 'page.trading',
                loadComponent: () => import('@pages/trading').then((m) => m.Trading),
            },
            {
                path: 'investments',
                title: 'page.investments',
                loadComponent: () => import('@pages/investments').then((m) => m.Investments),
            },
            {
                path: 'portfolio',
                title: 'page.portfolio',
                loadComponent: () => import('@pages/portfolio').then((m) => m.Portfolio),
            },
            {
                path: 'algorithms',
                title: 'page.algorithms',
                loadComponent: () => import('@pages/algorithms').then((m) => m.Algorithms),
            },
            {
                path: 'python-lab',
                title: 'page.pythonLab',
                loadComponent: () => import('@pages/python-lab').then((m) => m.PythonLab),
            },
            {
                path: 'blog',
                title: 'page.blog',
                loadComponent: () => import('@pages/blog').then((m) => m.Blog),
            },
            {
                path: 'jobs',
                title: 'page.jobs',
                loadComponent: () => import('@pages/jobs').then((m) => m.Jobs),
            },
            {
                path: 'settings',
                title: 'page.settings',
                loadComponent: () => import('@pages/settings').then((m) => m.Settings),
            },
        ],
    },
    {
        path: '**',
        title: 'page.notFound',
        loadComponent: () => import('@pages/not-found').then((m) => m.NotFound),
    },
];

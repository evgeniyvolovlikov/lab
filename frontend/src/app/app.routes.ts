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
                title: 'Login | Lab',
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
                title: 'Dashboard | Lab',
                loadComponent: () => import('@pages/dashboard').then((m) => m.Dashboard),
            },
            {
                path: 'market',
                title: 'Market | Lab',
                loadComponent: () => import('@pages/market').then((m) => m.Market),
            },
            {
                path: 'trading',
                title: 'Trading | Lab',
                loadComponent: () => import('@pages/trading').then((m) => m.Trading),
            },
            {
                path: 'investments',
                title: 'Investments | Lab',
                loadComponent: () => import('@pages/investments').then((m) => m.Investments),
            },
            {
                path: 'portfolio',
                title: 'Portfolio | Lab',
                loadComponent: () => import('@pages/portfolio').then((m) => m.Portfolio),
            },
            {
                path: 'algorithms',
                title: 'Algorithms | Lab',
                loadComponent: () => import('@pages/algorithms').then((m) => m.Algorithms),
            },
            {
                path: 'python-lab',
                title: 'Python Lab | Lab',
                loadComponent: () => import('@pages/python-lab').then((m) => m.PythonLab),
            },
            {
                path: 'blog',
                title: 'Blog | Lab',
                loadComponent: () => import('@pages/blog').then((m) => m.Blog),
            },
            {
                path: 'jobs',
                title: 'Jobs | Lab',
                loadComponent: () => import('@pages/jobs').then((m) => m.Jobs),
            },
            {
                path: 'settings',
                title: 'Settings | Lab',
                loadComponent: () => import('@pages/settings').then((m) => m.Settings),
            },
        ],
    },
    {
        path: '**',
        title: 'Page not found | Lab',
        loadComponent: () => import('@pages/not-found').then((m) => m.NotFound),
    },
];

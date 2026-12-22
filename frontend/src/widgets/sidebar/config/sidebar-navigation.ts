import type { IconName } from '@shared/ui';

interface SidebarItem {
    readonly path: string;
    readonly label: string;
    readonly icon: IconName;
}

interface SidebarGroup {
    readonly id: string;
    readonly label: string;
    readonly items: readonly SidebarItem[];
}

interface SidebarNavigation {
    readonly overview: SidebarItem;
    readonly groups: readonly SidebarGroup[];
    readonly footer: SidebarItem;
}

export const sidebarNavigation: SidebarNavigation = {
    overview: {
        path: '/dashboard',
        label: 'Dashboard',
        icon: 'dashboard',
    },
    groups: [
        {
            id: 'finance',
            label: 'Finance',
            items: [
                { path: '/market', label: 'Market', icon: 'chart-candlestick' },
                { path: '/trading', label: 'Trading', icon: 'trend-up' },
                { path: '/investments', label: 'Investments', icon: 'chart-column' },
                { path: '/portfolio', label: 'Portfolio', icon: 'wallet' },
            ],
        },
        {
            id: 'engineering',
            label: 'Engineering',
            items: [
                { path: '/algorithms', label: 'Algorithms', icon: 'code' },
                { path: '/python-lab', label: 'Python Lab', icon: 'flask' },
            ],
        },
        {
            id: 'knowledge',
            label: 'Knowledge',
            items: [{ path: '/blog', label: 'Blog', icon: 'book-open' }],
        },
        {
            id: 'career',
            label: 'Career',
            items: [{ path: '/jobs', label: 'Jobs', icon: 'briefcase' }],
        },
    ],
    footer: {
        path: '/settings',
        label: 'Settings',
        icon: 'settings',
    },
};

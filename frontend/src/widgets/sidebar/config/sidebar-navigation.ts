import type { TranslationKey } from '@shared/lib';
import type { IconName } from '@shared/ui';

interface SidebarItem {
    readonly path: string;
    readonly label: TranslationKey;
    readonly icon: IconName;
}

interface SidebarGroup {
    readonly id: string;
    readonly label: TranslationKey;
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
        label: 'page.dashboard',
        icon: 'dashboard',
    },
    groups: [
        {
            id: 'finance',
            label: 'nav.finance',
            items: [
                { path: '/market', label: 'page.market', icon: 'chart-candlestick' },
                { path: '/trading', label: 'page.trading', icon: 'trend-up' },
                { path: '/investments', label: 'page.investments', icon: 'chart-column' },
                { path: '/portfolio', label: 'page.portfolio', icon: 'wallet' },
            ],
        },
        {
            id: 'engineering',
            label: 'nav.engineering',
            items: [
                { path: '/algorithms', label: 'page.algorithms', icon: 'code' },
                { path: '/python-lab', label: 'page.pythonLab', icon: 'flask' },
            ],
        },
        {
            id: 'knowledge',
            label: 'nav.knowledge',
            items: [{ path: '/blog', label: 'page.blog', icon: 'book-open' }],
        },
        {
            id: 'career',
            label: 'nav.career',
            items: [{ path: '/jobs', label: 'page.jobs', icon: 'briefcase' }],
        },
    ],
    footer: {
        path: '/settings',
        label: 'page.settings',
        icon: 'settings',
    },
};

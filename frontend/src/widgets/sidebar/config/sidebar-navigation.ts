import { pageRoutes, pageUrl } from '@shared/config';
import type { TranslationKey } from '@shared/lib/i18n';
import type { IconName } from '@shared/ui/icon';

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

function item(route: (typeof pageRoutes)[keyof typeof pageRoutes], icon: IconName): SidebarItem {
    return { path: pageUrl(route), label: route.title, icon };
}

export const sidebarNavigation: SidebarNavigation = {
    overview: item(pageRoutes.dashboard, 'dashboard'),
    groups: [
        {
            id: 'finance',
            label: 'nav.finance',
            items: [
                item(pageRoutes.market, 'chart-candlestick'),
                item(pageRoutes.trading, 'trend-up'),
                item(pageRoutes.investments, 'chart-column'),
                item(pageRoutes.portfolio, 'wallet'),
            ],
        },
        {
            id: 'engineering',
            label: 'nav.engineering',
            items: [item(pageRoutes.algorithms, 'code'), item(pageRoutes.pythonLab, 'flask')],
        },
        {
            id: 'knowledge',
            label: 'nav.knowledge',
            items: [item(pageRoutes.blog, 'book-open')],
        },
        {
            id: 'career',
            label: 'nav.career',
            items: [item(pageRoutes.jobs, 'briefcase')],
        },
    ],
    footer: item(pageRoutes.settings, 'settings'),
};

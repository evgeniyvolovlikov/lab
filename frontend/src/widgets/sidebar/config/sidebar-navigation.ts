interface SidebarItem {
    readonly path: string;
    readonly label: string;
    readonly icon: string;
}

interface SidebarGroup {
    readonly id: string;
    readonly label?: string;
    readonly items: readonly SidebarItem[];
}

export const sidebarNavigation: readonly SidebarGroup[] = [
    {
        id: 'overview',
        items: [
            {
                path: '/dashboard',
                label: 'Dashboard',
                icon: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
            },
        ],
    },
    {
        id: 'finance',
        label: 'Finance',
        items: [
            {
                path: '/market',
                label: 'Market',
                icon: 'M6 3v4 M6 13v8 M3 7h6v6H3z M18 3v8 M18 17v4 M15 11h6v6h-6z',
            },
            {
                path: '/trading',
                label: 'Trading',
                icon: 'M3 17l6-6 4 4 8-8 M15 7h6v6',
            },
            {
                path: '/investments',
                label: 'Investments',
                icon: 'M3 21h18 M5 17v-6 M10 17V7 M15 17V4 M20 17v-9',
            },
            {
                path: '/portfolio',
                label: 'Portfolio',
                icon: 'M3 6h18v14H3z M3 6V4h15v2 M16 11h5v5h-5z',
            },
        ],
    },
    {
        id: 'engineering',
        label: 'Engineering',
        items: [
            {
                path: '/algorithms',
                label: 'Algorithms',
                icon: 'M8 5l-6 7 6 7 M16 5l6 7-6 7 M14 4l-4 16',
            },
            {
                path: '/python-lab',
                label: 'Python Lab',
                icon: 'M9 3h6 M10 3v6L4 19a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2L14 9V3 M7 15h10',
            },
        ],
    },
    {
        id: 'knowledge',
        label: 'Knowledge',
        items: [
            {
                path: '/blog',
                label: 'Blog',
                icon: 'M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3z M12 6v15',
            },
        ],
    },
    {
        id: 'career',
        label: 'Career',
        items: [
            {
                path: '/jobs',
                label: 'Jobs',
                icon: 'M3 7h18v14H3z M8 7V3h8v4 M3 12h18 M10 12v3h4v-3',
            },
        ],
    },
    {
        id: 'settings',
        items: [
            {
                path: '/settings',
                label: 'Settings',
                icon: 'M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2.1 2.1 M16.3 16.3l2.1 2.1 M5.6 18.4l2.1-2.1 M16.3 7.7l2.1-2.1 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
            },
        ],
    },
];

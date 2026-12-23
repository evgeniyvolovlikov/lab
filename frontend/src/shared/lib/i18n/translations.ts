export const languages = [
    { code: 'en', label: 'English' },
    { code: 'ru', label: 'Русский' },
    { code: 'zh-CN', label: '简体中文' },
] as const;

export type Language = (typeof languages)[number]['code'];

const en = {
    'page.login': 'Login',
    'page.dashboard': 'Dashboard',
    'page.market': 'Market',
    'page.trading': 'Trading',
    'page.investments': 'Investments',
    'page.portfolio': 'Portfolio',
    'page.algorithms': 'Algorithms',
    'page.pythonLab': 'Python Lab',
    'page.blog': 'Blog',
    'page.jobs': 'Jobs',
    'page.settings': 'Settings',
    'page.notFound': 'Page not found',
    'nav.main': 'Main navigation',
    'nav.finance': 'Finance',
    'nav.engineering': 'Engineering',
    'nav.knowledge': 'Knowledge',
    'nav.career': 'Career',
    'nav.expand': 'Expand sidebar',
    'nav.collapse': 'Collapse sidebar',
    'theme.light': 'Switch to light theme',
    'theme.dark': 'Switch to dark theme',
    'language.select': 'Choose language',
    'login.identifier': 'Login or email',
    'login.password': 'Password',
    'login.submit': 'Sign in',
    'login.preview': 'Open dashboard (preview)',
    'notFound.back': 'Back to login',
} as const;

export type TranslationKey = keyof typeof en;

const ru: Record<TranslationKey, string> = {
    'page.login': 'Вход',
    'page.dashboard': 'Обзор',
    'page.market': 'Рынок',
    'page.trading': 'Трейдинг',
    'page.investments': 'Инвестиции',
    'page.portfolio': 'Портфель',
    'page.algorithms': 'Алгоритмы',
    'page.pythonLab': 'Лаборатория Python',
    'page.blog': 'Блог',
    'page.jobs': 'Вакансии',
    'page.settings': 'Настройки',
    'page.notFound': 'Страница не найдена',
    'nav.main': 'Основная навигация',
    'nav.finance': 'Финансы',
    'nav.engineering': 'Разработка',
    'nav.knowledge': 'Знания',
    'nav.career': 'Карьера',
    'nav.expand': 'Развернуть боковую панель',
    'nav.collapse': 'Свернуть боковую панель',
    'theme.light': 'Переключить на светлую тему',
    'theme.dark': 'Переключить на тёмную тему',
    'language.select': 'Выбрать язык',
    'login.identifier': 'Логин или почта',
    'login.password': 'Пароль',
    'login.submit': 'Войти',
    'login.preview': 'Открыть обзор (предпросмотр)',
    'notFound.back': 'Вернуться ко входу',
};

const zh: Record<TranslationKey, string> = {
    'page.login': '登录',
    'page.dashboard': '概览',
    'page.market': '市场',
    'page.trading': '交易',
    'page.investments': '投资',
    'page.portfolio': '投资组合',
    'page.algorithms': '算法',
    'page.pythonLab': 'Python 实验室',
    'page.blog': '博客',
    'page.jobs': '职位',
    'page.settings': '设置',
    'page.notFound': '页面未找到',
    'nav.main': '主导航',
    'nav.finance': '金融',
    'nav.engineering': '工程',
    'nav.knowledge': '知识',
    'nav.career': '职业',
    'nav.expand': '展开侧边栏',
    'nav.collapse': '收起侧边栏',
    'theme.light': '切换到浅色主题',
    'theme.dark': '切换到深色主题',
    'language.select': '选择语言',
    'login.identifier': '用户名或电子邮箱',
    'login.password': '密码',
    'login.submit': '登录',
    'login.preview': '打开概览（预览）',
    'notFound.back': '返回登录',
};

export const translations: Record<Language, Record<TranslationKey, string>> = {
    en,
    ru,
    'zh-CN': zh,
};

export function isTranslationKey(key: string): key is TranslationKey {
    return Object.hasOwn(en, key);
}

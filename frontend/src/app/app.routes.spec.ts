import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { Router, TitleStrategy, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { LanguageService } from '@shared/lib/i18n';

import { routes } from './app.routes';
import { LabTitleStrategy } from './lab-title.strategy';
import { PrivateLayout } from './layouts/private/private-layout';
import { PublicLayout } from './layouts/public/public-layout';

describe('Application routes', () => {
    beforeEach(() => {
        document.defaultView?.localStorage.removeItem('lab.language');
        TestBed.configureTestingModule({
            providers: [
                provideRouter(routes),
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: TitleStrategy, useClass: LabTitleStrategy },
            ],
        });
    });

    afterEach(() => {
        TestBed.resetTestingModule();
        document.defaultView?.localStorage.removeItem('lab.language');
        document.documentElement.lang = 'en';
    });

    it('resolves every configured lazy page component', async () => {
        for (const route of routes.flatMap((route) => route.children ?? [route])) {
            if (route.loadComponent) expect(await route.loadComponent()).toBeTypeOf('function');
        }
    });

    it('redirects the root URL to login in the public layout', async () => {
        const harness = await RouterTestingHarness.create();
        await harness.navigateByUrl('/', PublicLayout);

        expect(TestBed.inject(Router).url).toBe('/login');
        expect(harness.routeNativeElement?.querySelector('h1')?.textContent?.trim()).toBe('Login');
        expect(harness.routeNativeElement?.querySelector('app-sidebar')).toBeNull();
        expect(TestBed.inject(Title).getTitle()).toBe('Login | Lab');
    });

    it.each([
        ['dashboard', 'Dashboard'],
        ['market', 'Market'],
        ['trading', 'Trading'],
        ['investments', 'Investments'],
        ['portfolio', 'Portfolio'],
        ['algorithms', 'Algorithms'],
        ['python-lab', 'Python Lab'],
        ['blog', 'Knowledge Base'],
        ['jobs', 'Jobs'],
        ['settings', 'Settings'],
    ])('renders /%s inside the private layout', async (path, title) => {
        const harness = await RouterTestingHarness.create();
        await harness.navigateByUrl('/' + path, PrivateLayout);

        expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe(title);
        expect(harness.routeNativeElement?.querySelector('app-sidebar')).not.toBeNull();
        expect(harness.routeNativeElement?.querySelector('app-header')).not.toBeNull();
        expect(
            harness.routeNativeElement
                ?.querySelector('[aria-current="page"]')
                ?.getAttribute('aria-label'),
        ).toBe(title);
        expect(TestBed.inject(Title).getTitle()).toBe(title + ' | Lab');
    });

    it('renders the demo form without submitting credentials or changing route', async () => {
        const harness = await RouterTestingHarness.create('/login');
        const root = harness.routeNativeElement;
        const form = root?.querySelector('form');
        expect(form?.querySelector('input[name="username"]')).not.toBeNull();
        expect(form?.querySelector('input[type="password"]')).not.toBeNull();
        expect(root?.querySelector('app-image app-icon')).not.toBeNull();
        expect(form?.querySelector('button[type="submit"]')?.textContent?.trim()).toBe('Sign in');
        expect(form?.dispatchEvent(new Event('submit', { cancelable: true }))).toBe(false);
        await harness.fixture.whenStable();
        expect(TestBed.inject(Router).url).toBe('/login');
    });

    it('navigates through the login preview link', async () => {
        const harness = await RouterTestingHarness.create('/login');
        const router = TestBed.inject(Router);

        harness.routeNativeElement
            ?.querySelector<HTMLAnchorElement>('a[href="/dashboard"]')
            ?.click();
        await harness.fixture.whenStable();

        expect(router.url).toBe('/dashboard');
    });

    it('navigates through the sidebar links', async () => {
        const harness = await RouterTestingHarness.create('/dashboard');
        const router = TestBed.inject(Router);

        harness.routeNativeElement?.querySelector<HTMLAnchorElement>('a[href="/jobs"]')?.click();
        await harness.fixture.whenStable();

        expect(router.url).toBe('/jobs');
        expect(
            harness.routeNativeElement
                ?.querySelector('[aria-current="page"]')
                ?.getAttribute('aria-label'),
        ).toBe('Jobs');
    });

    it('closes the mobile sidebar after selecting a link', async () => {
        const media = Object.assign(new EventTarget(), { matches: true });
        vi.stubGlobal(
            'matchMedia',
            vi.fn(() => media),
        );
        try {
            const harness = await RouterTestingHarness.create('/dashboard');
            const root = harness.routeNativeElement;

            root?.querySelector<HTMLButtonElement>('button[aria-controls="lab-sidebar"]')?.click();
            harness.detectChanges();
            expect(root?.querySelector('app-sidebar')?.hasAttribute('inert')).toBe(false);

            root?.querySelector<HTMLAnchorElement>('a[href="/market"]')?.click();
            await harness.fixture.whenStable();

            expect(TestBed.inject(Router).url).toBe('/market');
            expect(root?.querySelector('app-sidebar')?.hasAttribute('inert')).toBe(true);
        } finally {
            vi.unstubAllGlobals();
        }
    });

    it('reuses the private layout between pages', async () => {
        const harness = await RouterTestingHarness.create();
        const dashboardLayout = await harness.navigateByUrl('/dashboard', PrivateLayout);
        const marketLayout = await harness.navigateByUrl('/market', PrivateLayout);

        expect(marketLayout).toBe(dashboardLayout);
        expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Market');
    });

    it('translates the heading, navigation and browser title without changing the route', async () => {
        const harness = await RouterTestingHarness.create('/portfolio');
        const language = TestBed.inject(LanguageService);
        language.setLanguage('ru');
        harness.detectChanges();
        await harness.fixture.whenStable();
        expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Портфель');
        expect(
            harness.routeNativeElement
                ?.querySelector('[aria-current="page"]')
                ?.getAttribute('aria-label'),
        ).toBe('Портфель');
        expect(TestBed.inject(Title).getTitle()).toBe('Портфель | Lab');
        language.setLanguage('zh-CN');
        harness.detectChanges();
        await harness.fixture.whenStable();
        expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('投资组合');
        expect(TestBed.inject(Title).getTitle()).toBe('投资组合 | Lab');
        expect(TestBed.inject(Router).url).toBe('/portfolio');
    });

    it('renders an unknown URL outside both layouts', async () => {
        const harness = await RouterTestingHarness.create();
        await harness.navigateByUrl('/unknown');

        expect(harness.routeNativeElement?.tagName.toLowerCase()).toBe('app-not-found');
        expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Page not found');
        expect(TestBed.inject(Title).getTitle()).toBe('Page not found | Lab');
    });
});

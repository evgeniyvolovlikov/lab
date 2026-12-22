import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { routes } from './app.routes';
import { PrivateLayout } from './layouts/private/private-layout';
import { PublicLayout } from './layouts/public/public-layout';

describe('Application routes', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideRouter(routes)],
        });
    });

    it('redirects the root URL to login in the public layout', async () => {
        const harness = await RouterTestingHarness.create();
        await harness.navigateByUrl('/', PublicLayout);

        expect(TestBed.inject(Router).url).toBe('/login');
        expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Login');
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
        ['blog', 'Blog'],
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

    it('renders an unknown URL outside both layouts', async () => {
        const harness = await RouterTestingHarness.create();
        await harness.navigateByUrl('/unknown');

        expect(harness.routeNativeElement?.tagName.toLowerCase()).toBe('app-not-found');
        expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Page not found');
        expect(TestBed.inject(Title).getTitle()).toBe('Page not found | Lab');
    });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ThemeService } from '@shared/lib';

import { PrivateLayout } from './private-layout';

describe('PrivateLayout', () => {
    let fixture: ComponentFixture<PrivateLayout>;

    function createLayout(mobile: boolean): EventTarget {
        const media = Object.assign(new EventTarget(), { matches: mobile });
        vi.stubGlobal(
            'matchMedia',
            vi.fn(() => media),
        );
        TestBed.configureTestingModule({
            imports: [PrivateLayout],
            providers: [provideRouter([])],
        });

        fixture = TestBed.createComponent(PrivateLayout);
        fixture.detectChanges();

        return media;
    }

    function toggle(): HTMLButtonElement {
        const root = fixture.nativeElement as HTMLElement;
        const button = root.querySelector<HTMLButtonElement>('button[aria-controls="lab-sidebar"]');
        if (!button) {
            throw new Error('Sidebar toggle is missing');
        }
        return button;
    }

    afterEach(() => {
        localStorage.removeItem('lab.theme');
        document.documentElement.removeAttribute('data-theme');
        vi.unstubAllGlobals();
    });

    it('collapses and expands the desktop sidebar using the header button', () => {
        createLayout(false);
        const root = fixture.nativeElement as HTMLElement;

        expect(root.classList.contains('sidebar-expanded')).toBe(true);
        expect(root.querySelector('app-header app-logo')?.textContent?.trim()).toBe('LAB.');
        expect(toggle().getAttribute('aria-expanded')).toBe('true');

        toggle().click();
        fixture.detectChanges();

        expect(root.classList.contains('sidebar-expanded')).toBe(false);
        expect(root.querySelector('app-header app-logo')?.textContent?.trim()).toBe('LAB.');
        expect(root.querySelector('app-sidebar app-logo')).toBeNull();
        expect(root.querySelector('app-link a')?.getAttribute('title')).toBe('Dashboard');
        expect(root.querySelectorAll('.navigation-title')).toHaveLength(0);
        expect(root.querySelectorAll('.link-label')).toHaveLength(0);
        expect(root.querySelectorAll('app-sidebar app-icon')).toHaveLength(10);
        expect(root.querySelector('.sidebar-overview a')?.getAttribute('aria-label')).toBe(
            'Dashboard',
        );
        expect(root.querySelector('.sidebar-footer a')?.getAttribute('aria-label')).toBe(
            'Settings',
        );
        expect(root.querySelectorAll('.sidebar-scroll app-link')).toHaveLength(8);

        expect(toggle().getAttribute('aria-expanded')).toBe('false');

        toggle().click();
        fixture.detectChanges();

        expect(root.classList.contains('sidebar-expanded')).toBe(true);
        expect(root.querySelector('app-header app-logo')?.textContent?.trim()).toBe('LAB.');
    });

    it('starts closed on mobile and toggles the mobile sidebar independently', () => {
        const media = createLayout(true);
        const root = fixture.nativeElement as HTMLElement;
        expect(root.querySelector('app-sidebar')?.hasAttribute('inert')).toBe(true);
        expect(root.classList.contains('sidebar-expanded')).toBe(false);
        expect(toggle().getAttribute('aria-expanded')).toBe('false');

        toggle().click();
        fixture.detectChanges();
        expect(root.classList.contains('sidebar-expanded')).toBe(true);
        expect(root.querySelector('app-header app-logo')?.textContent?.trim()).toBe('LAB.');

        expect(root.querySelector('app-sidebar')?.hasAttribute('inert')).toBe(false);

        media.dispatchEvent(Object.assign(new Event('change'), { matches: false }));
        fixture.detectChanges();
        expect(root.classList.contains('sidebar-expanded')).toBe(true);

        media.dispatchEvent(Object.assign(new Event('change'), { matches: true }));
        fixture.detectChanges();
        expect(root.classList.contains('sidebar-expanded')).toBe(false);
    });

    it('switches the theme through the header while language remains inactive', () => {
        createLayout(false);
        const root = fixture.nativeElement as HTMLElement;

        expect(root.querySelector<HTMLButtonElement>('app-switch-language button')?.disabled).toBe(
            true,
        );
        const theme = TestBed.inject(ThemeService);
        const initial = theme.theme();
        const button = root.querySelector<HTMLButtonElement>('app-switch-theme button');

        expect(button?.disabled).toBe(false);
        button?.click();
        fixture.detectChanges();

        expect(theme.theme()).not.toBe(initial);
        expect(document.documentElement.getAttribute('data-theme')).toBe(theme.theme());
        expect(localStorage.getItem('lab.theme')).toBe(theme.theme());
        expect(button?.getAttribute('aria-label')).toBe(
            theme.theme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
        );
    });
});

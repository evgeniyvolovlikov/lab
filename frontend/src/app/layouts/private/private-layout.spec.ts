import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ThemeService } from '@shared/lib/theme';

import { PrivateLayout } from './private-layout';

describe('PrivateLayout', () => {
    const storage = document.defaultView!.localStorage;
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

    beforeEach(() => {
        storage.removeItem('lab.theme');
        storage.removeItem('lab.language');
    });

    afterEach(() => {
        TestBed.resetTestingModule();
        storage.removeItem('lab.theme');
        storage.removeItem('lab.language');
        document.documentElement.lang = 'en';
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

    it('dismisses the mobile overlay and restores the sidebar toggle focus', () => {
        createLayout(true);
        const root = fixture.nativeElement as HTMLElement;
        toggle().click();
        fixture.detectChanges();
        expect(root.querySelector('main')?.hasAttribute('inert')).toBe(true);
        root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        fixture.detectChanges();
        expect(root.querySelector('main')?.hasAttribute('inert')).toBe(false);
        expect(toggle().getAttribute('aria-expanded')).toBe('false');
        expect(document.activeElement).toBe(toggle());

        toggle().click();
        fixture.detectChanges();
        const dismiss = root.querySelector<HTMLButtonElement>('.sidebar-dismiss');
        expect(dismiss).not.toBeNull();
        dismiss?.click();
        fixture.detectChanges();
        expect(root.querySelector('.sidebar-dismiss')).toBeNull();
        expect(toggle().getAttribute('aria-expanded')).toBe('false');
    });

    it('restores the saved language in the selector and switches on change', () => {
        storage.setItem('lab.language', 'zh-CN');
        createLayout(false);
        const root = fixture.nativeElement as HTMLElement;
        const select = root.querySelector<HTMLSelectElement>('app-switch-language select');
        expect(select?.value).toBe('zh-CN');
        expect(root.querySelector('.sidebar-overview a')?.getAttribute('aria-label')).toBe('概览');
        if (!select) throw new Error('Language selector is missing');
        select.value = 'ru';
        select.dispatchEvent(new Event('change'));
        fixture.detectChanges();
        expect(root.querySelector('.sidebar-overview a')?.getAttribute('aria-label')).toBe('Обзор');
        expect(storage.getItem('lab.language')).toBe('ru');
    });

    it('switches the theme through the header while language is available', () => {
        createLayout(false);
        const root = fixture.nativeElement as HTMLElement;

        expect(root.querySelector<HTMLSelectElement>('app-switch-language select')?.disabled).toBe(
            false,
        );
        const theme = TestBed.inject(ThemeService);
        const initial = theme.theme();
        const button = root.querySelector<HTMLButtonElement>('app-switch-theme button');

        expect(button?.disabled).toBe(false);
        button?.click();
        fixture.detectChanges();

        expect(theme.theme()).not.toBe(initial);
        expect(document.documentElement.getAttribute('data-theme')).toBe(theme.theme());
        expect(storage.getItem('lab.theme')).toBe(theme.theme());
        expect(button?.getAttribute('aria-label')).toBe(
            theme.theme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
        );
    });
});

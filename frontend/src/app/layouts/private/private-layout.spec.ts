import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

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

    it('renders inactive language and theme feature controls without fake behavior', () => {
        createLayout(false);
        const root = fixture.nativeElement as HTMLElement;

        expect(root.querySelector<HTMLButtonElement>('app-switch-language button')?.disabled).toBe(
            true,
        );
        expect(root.querySelector<HTMLButtonElement>('app-switch-theme button')?.disabled).toBe(
            true,
        );
    });
});

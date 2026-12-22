import { TestBed } from '@angular/core/testing';

import { ThemeService } from './theme.service';

describe('ThemeService', () => {
    beforeEach(() => {
        localStorage.removeItem('lab.theme');
        document.documentElement.removeAttribute('data-theme');
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
        localStorage.removeItem('lab.theme');
        document.documentElement.removeAttribute('data-theme');
    });

    it('uses the system preference when no saved theme exists', () => {
        vi.stubGlobal(
            'matchMedia',
            vi.fn(() => ({ matches: true })),
        );
        const service = TestBed.inject(ThemeService);

        expect(service.theme()).toBe('dark');
        expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
        expect(localStorage.getItem('lab.theme')).toBeNull();
    });

    it('restores a saved theme instead of the system preference', () => {
        localStorage.setItem('lab.theme', 'light');
        vi.stubGlobal(
            'matchMedia',
            vi.fn(() => ({ matches: true })),
        );

        const service = TestBed.inject(ThemeService);

        expect(service.theme()).toBe('light');
        expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    });

    it('ignores invalid stored values', () => {
        localStorage.setItem('lab.theme', 'invalid');
        vi.stubGlobal(
            'matchMedia',
            vi.fn(() => ({ matches: false })),
        );

        expect(TestBed.inject(ThemeService).theme()).toBe('light');
    });

    it('toggles, applies and persists both themes', () => {
        localStorage.setItem('lab.theme', 'light');
        const service = TestBed.inject(ThemeService);

        service.toggle();
        expect(service.theme()).toBe('dark');
        expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
        expect(localStorage.getItem('lab.theme')).toBe('dark');

        service.toggle();
        expect(service.theme()).toBe('light');
        expect(document.documentElement.getAttribute('data-theme')).toBe('light');
        expect(localStorage.getItem('lab.theme')).toBe('light');
    });

    it('continues working when storage is denied', () => {
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new DOMException('Denied', 'SecurityError');
        });
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new DOMException('Denied', 'SecurityError');
        });
        vi.stubGlobal(
            'matchMedia',
            vi.fn(() => ({ matches: false })),
        );

        const service = TestBed.inject(ThemeService);
        expect(service.theme()).toBe('light');
        service.toggle();

        expect(service.theme()).toBe('dark');
        expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    });
});

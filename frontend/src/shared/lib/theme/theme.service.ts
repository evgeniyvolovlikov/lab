import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

const THEME_STORAGE_KEY = 'lab.theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
    private readonly document = inject(DOCUMENT);
    private readonly selectedTheme = signal<Theme>(this.readInitialTheme());

    readonly theme = this.selectedTheme.asReadonly();

    constructor() {
        this.applyTheme(this.theme());
    }

    toggle(): void {
        this.setTheme(this.theme() === 'light' ? 'dark' : 'light');
    }

    setTheme(theme: Theme): void {
        this.selectedTheme.set(theme);
        this.applyTheme(theme);

        try {
            this.document.defaultView?.localStorage.setItem(THEME_STORAGE_KEY, theme);
        } catch {
            // The theme remains usable when browser storage is blocked.
        }
    }

    private readInitialTheme(): Theme {
        const window = this.document.defaultView;

        try {
            const saved = window?.localStorage.getItem(THEME_STORAGE_KEY);
            if (saved === 'light' || saved === 'dark') {
                return saved;
            }
        } catch {
            // Fall back to the system preference if storage is unavailable.
        }

        return window?.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    private applyTheme(theme: Theme): void {
        this.document.documentElement.setAttribute('data-theme', theme);
    }
}

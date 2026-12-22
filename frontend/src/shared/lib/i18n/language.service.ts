import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';

import { type Language, type TranslationKey, languages, translations } from './translations';

const LANGUAGE_STORAGE_KEY = 'lab.language';

@Injectable({ providedIn: 'root' })
export class LanguageService {
    private readonly document = inject(DOCUMENT);
    private readonly selected = signal<Language>(this.readLanguage());

    readonly language = this.selected.asReadonly();

    constructor() {
        this.applyLanguage(this.language());
    }

    translate(key: TranslationKey): string {
        return translations[this.language()][key];
    }

    setLanguage(value: string): void {
        const language = languages.find((item) => item.code === value)?.code;
        if (!language) return;

        this.selected.set(language);
        this.applyLanguage(language);

        try {
            this.document.defaultView?.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
        } catch {
            // The language selection still works without browser storage.
        }
    }

    private readLanguage(): Language {
        try {
            const saved = this.document.defaultView?.localStorage.getItem(LANGUAGE_STORAGE_KEY);
            return languages.find((item) => item.code === saved)?.code ?? 'en';
        } catch {
            return 'en';
        }
    }

    private applyLanguage(language: Language): void {
        this.document.documentElement.lang = language;
    }
}

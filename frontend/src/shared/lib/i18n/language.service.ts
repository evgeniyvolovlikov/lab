import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';

import { readStoredValue, writeStoredValue } from '../storage/browser-storage';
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

        writeStoredValue(this.document, LANGUAGE_STORAGE_KEY, language);
    }

    private readLanguage(): Language {
        const saved = readStoredValue(this.document, LANGUAGE_STORAGE_KEY);
        return languages.find((item) => item.code === saved)?.code ?? 'en';
    }

    private applyLanguage(language: Language): void {
        this.document.documentElement.lang = language;
    }
}

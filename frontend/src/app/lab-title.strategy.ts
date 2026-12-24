import { Injectable, effect, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

import { LanguageService, type TranslationKey, isTranslationKey } from '@shared/lib/i18n';

@Injectable()
export class LabTitleStrategy extends TitleStrategy {
    private readonly title = inject(Title);
    private readonly i18n = inject(LanguageService);
    private readonly page = signal<TranslationKey | null>(null);

    constructor() {
        super();
        effect(() => this.applyTitle());
    }

    override updateTitle(snapshot: RouterStateSnapshot): void {
        const key = this.buildTitle(snapshot);
        this.page.set(key && isTranslationKey(key) ? key : null);
        this.applyTitle();
    }

    private applyTitle(): void {
        const key = this.page();
        this.title.setTitle(key ? this.i18n.translate(key) + ' | Lab' : 'Lab');
    }
}

import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LanguageService, languages } from '@shared/lib';
import { Icon } from '@shared/ui';

@Component({
    selector: 'app-switch-language',
    imports: [Icon],
    templateUrl: './switch-language.html',
    styleUrl: './switch-language.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SwitchLanguage {
    protected readonly i18n = inject(LanguageService);
    protected readonly languages = languages;
}

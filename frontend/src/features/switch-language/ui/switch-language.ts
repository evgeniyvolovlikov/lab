import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LanguageService, languages } from '@shared/lib/i18n';
import { Icon } from '@shared/ui/icon';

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

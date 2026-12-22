import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LanguageService } from '@shared/lib';

@Component({
    selector: 'app-settings',
    templateUrl: './settings.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Settings {
    protected readonly i18n = inject(LanguageService);
}

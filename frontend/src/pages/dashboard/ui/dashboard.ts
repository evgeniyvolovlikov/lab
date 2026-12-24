import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LanguageService } from '@shared/lib/i18n';

@Component({
    selector: 'app-dashboard',
    templateUrl: './dashboard.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard {
    protected readonly i18n = inject(LanguageService);
}

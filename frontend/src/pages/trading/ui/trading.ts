import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LanguageService } from '@shared/lib/i18n';

@Component({
    selector: 'app-trading',
    templateUrl: './trading.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Trading {
    protected readonly i18n = inject(LanguageService);
}

import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LanguageService } from '@shared/lib';

@Component({
    selector: 'app-market',
    templateUrl: './market.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Market {
    protected readonly i18n = inject(LanguageService);
}

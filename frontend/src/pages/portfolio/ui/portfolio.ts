import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LanguageService } from '@shared/lib';

@Component({
    selector: 'app-portfolio',
    templateUrl: './portfolio.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Portfolio {
    protected readonly i18n = inject(LanguageService);
}

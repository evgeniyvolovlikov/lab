import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LanguageService } from '@shared/lib';

@Component({
    selector: 'app-investments',
    templateUrl: './investments.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Investments {
    protected readonly i18n = inject(LanguageService);
}

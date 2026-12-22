import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LanguageService } from '@shared/lib';

@Component({
    selector: 'app-algorithms',
    templateUrl: './algorithms.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Algorithms {
    protected readonly i18n = inject(LanguageService);
}

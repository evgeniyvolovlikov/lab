import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LanguageService } from '@shared/lib';

@Component({
    selector: 'app-jobs',
    templateUrl: './jobs.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Jobs {
    protected readonly i18n = inject(LanguageService);
}

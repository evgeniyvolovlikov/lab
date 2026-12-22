import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { LanguageService } from '@shared/lib';

@Component({
    selector: 'app-not-found',
    imports: [RouterLink],
    templateUrl: './not-found.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFound {
    protected readonly i18n = inject(LanguageService);
}

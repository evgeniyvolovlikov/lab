import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { pageRoutes, pageUrl } from '@shared/config';
import { LanguageService } from '@shared/lib/i18n';

@Component({
    selector: 'app-not-found',
    imports: [RouterLink],
    templateUrl: './not-found.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFound {
    protected readonly loginUrl = pageUrl(pageRoutes.login);
    protected readonly i18n = inject(LanguageService);
}

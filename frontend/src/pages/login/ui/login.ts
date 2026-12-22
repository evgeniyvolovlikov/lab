import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { pageRoutes, pageUrl } from '@shared/config';
import { LanguageService } from '@shared/lib';

@Component({
    selector: 'app-login',
    imports: [RouterLink],
    templateUrl: './login.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
    protected readonly dashboardUrl = pageUrl(pageRoutes.dashboard);
    protected readonly i18n = inject(LanguageService);
}

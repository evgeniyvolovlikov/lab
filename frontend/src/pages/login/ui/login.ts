import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { LoginForm } from '@features/login-form';

import { pageRoutes, pageUrl } from '@shared/config';
import { LanguageService } from '@shared/lib/i18n';

@Component({
    selector: 'app-login',
    imports: [RouterLink, LoginForm],
    templateUrl: './login.html',
    styleUrl: './login.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
    protected readonly dashboardUrl = pageUrl(pageRoutes.dashboard);
    protected readonly i18n = inject(LanguageService);
}

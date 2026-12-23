import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LanguageService } from '@shared/lib';
import { Button, Icon, Image, Input } from '@shared/ui';

@Component({
    selector: 'app-login-form',
    imports: [Button, Icon, Image, Input],
    templateUrl: './login-form.html',
    styleUrl: './login-form.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginForm {
    protected readonly i18n = inject(LanguageService);
}

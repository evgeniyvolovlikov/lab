import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LanguageService } from '@shared/lib/i18n';
import { Button } from '@shared/ui/button';
import { Icon } from '@shared/ui/icon';
import { Image } from '@shared/ui/image';
import { Input } from '@shared/ui/input';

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

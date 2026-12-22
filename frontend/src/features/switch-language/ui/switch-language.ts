import { ChangeDetectionStrategy, Component } from '@angular/core';

import { Icon } from '@shared/ui';

@Component({
    selector: 'app-switch-language',
    imports: [Icon],
    templateUrl: './switch-language.html',
    styleUrl: './switch-language.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SwitchLanguage {}

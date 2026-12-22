import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { SwitchLanguage } from '@features/switch-language';
import { SwitchTheme } from '@features/switch-theme';

import { Icon, Logo } from '@shared/ui';

@Component({
    selector: 'app-header',
    imports: [Icon, Logo, SwitchLanguage, SwitchTheme],
    templateUrl: './header.html',
    styleUrl: './header.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Header {
    readonly sidebarExpanded = input.required<boolean>();
    readonly sidebarToggled = output<void>();
}

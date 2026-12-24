import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    inject,
    input,
    output,
    viewChild,
} from '@angular/core';

import { SwitchLanguage } from '@features/switch-language';
import { SwitchTheme } from '@features/switch-theme';

import { LanguageService } from '@shared/lib/i18n';
import { Icon } from '@shared/ui/icon';
import { Logo } from '@shared/ui/logo';

@Component({
    selector: 'app-header',
    imports: [Icon, Logo, SwitchLanguage, SwitchTheme],
    templateUrl: './header.html',
    styleUrl: './header.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Header {
    protected readonly i18n = inject(LanguageService);

    readonly sidebarExpanded = input.required<boolean>();
    readonly sidebarToggled = output<void>();

    private readonly toggle = viewChild.required<ElementRef<HTMLButtonElement>>('sidebarToggle');

    focusSidebarToggle(): void {
        this.toggle().nativeElement.focus({ preventScroll: true });
    }
}

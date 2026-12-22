import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { LanguageService, ThemeService } from '@shared/lib';
import { Icon } from '@shared/ui';

@Component({
    selector: 'app-switch-theme',
    imports: [Icon],
    templateUrl: './switch-theme.html',
    styleUrl: './switch-theme.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SwitchTheme {
    private readonly i18n = inject(LanguageService);
    private readonly themeService = inject(ThemeService);

    protected readonly dark = computed(() => this.themeService.theme() === 'dark');
    protected readonly label = computed(() =>
        this.i18n.translate(this.dark() ? 'theme.light' : 'theme.dark'),
    );

    protected toggle(): void {
        this.themeService.toggle();
    }
}

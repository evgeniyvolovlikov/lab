import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { LanguageService } from '@shared/lib/i18n';
import { ThemeService } from '@shared/lib/theme';
import { Icon } from '@shared/ui/icon';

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

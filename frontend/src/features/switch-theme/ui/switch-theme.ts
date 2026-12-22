import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { ThemeService } from '@shared/lib';
import { Icon } from '@shared/ui';

@Component({
    selector: 'app-switch-theme',
    imports: [Icon],
    templateUrl: './switch-theme.html',
    styleUrl: './switch-theme.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SwitchTheme {
    private readonly themeService = inject(ThemeService);

    protected readonly dark = computed(() => this.themeService.theme() === 'dark');
    protected readonly label = computed(() =>
        this.dark() ? 'Switch to light theme' : 'Switch to dark theme',
    );

    protected toggle(): void {
        this.themeService.toggle();
    }
}

import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
    selector: 'app-switch-theme',
    templateUrl: './switch-theme.html',
    styleUrl: './switch-theme.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SwitchTheme {}

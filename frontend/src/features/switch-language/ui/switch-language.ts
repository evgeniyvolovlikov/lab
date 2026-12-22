import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
    selector: 'app-switch-language',
    templateUrl: './switch-language.html',
    styleUrl: './switch-language.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SwitchLanguage {}

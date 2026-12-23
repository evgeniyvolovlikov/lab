import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
    selector: 'button[app-button]',
    template: '<ng-content />',
    styleUrl: './button.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Button {}

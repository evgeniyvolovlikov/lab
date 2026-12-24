import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
    selector: 'button[app-button]',
    template: '<ng-content />',
    styleUrl: './button.scss',
    host: { '[attr.data-variant]': 'variant()' },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Button {
    readonly variant = input<'primary' | 'outline'>('primary');
}

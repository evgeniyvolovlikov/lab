import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
    selector: 'app-badge',
    template: '<ng-content />',
    styleUrl: './badge.scss',
    host: {
        '[class.filled]': 'variant() === "filled"',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Badge {
    readonly variant = input<'outline' | 'filled'>('outline');
}

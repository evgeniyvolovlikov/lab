import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { Icon } from '../icon/icon';
import type { IconName } from '../icon/icon-name';

@Component({
    selector: 'app-link',
    imports: [Icon, RouterLink, RouterLinkActive],
    templateUrl: './link.html',
    styleUrl: './link.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Link {
    readonly path = input.required<string>();
    readonly label = input.required<string>();
    readonly icon = input<IconName>();
    readonly compact = input(false);
    readonly activated = output<void>();
}

import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import type { IconName } from './icon-name';

@Component({
    selector: 'app-icon',
    template: '',
    styleUrl: './icon.scss',
    host: {
        'aria-hidden': 'true',
        '[style.--icon-size]': 'size() + "px"',
        '[style.mask-image]': 'image()',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Icon {
    readonly name = input.required<IconName>();
    readonly size = input(24);

    protected readonly image = computed(() => `url("icons/${this.name()}.svg")`);
}

import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Logo } from '@shared/ui';

@Component({
    selector: 'app-sidebar',
    imports: [Logo],
    templateUrl: './sidebar.html',
    styleUrl: './sidebar.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Sidebar {
    readonly compact = input(false);
}

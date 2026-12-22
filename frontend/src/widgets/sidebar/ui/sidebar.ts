import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { Link } from '@shared/ui';

import { sidebarNavigation } from '../config';

@Component({
    selector: 'app-sidebar',
    imports: [Link],
    templateUrl: './sidebar.html',
    styleUrl: './sidebar.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Sidebar {
    readonly compact = input(false);
    readonly linkActivated = output<void>();

    protected readonly navigation = sidebarNavigation;
}

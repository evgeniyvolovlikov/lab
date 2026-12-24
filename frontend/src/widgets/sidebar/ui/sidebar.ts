import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';

import { LanguageService } from '@shared/lib/i18n';
import { Link } from '@shared/ui/link';

import { sidebarNavigation } from '../config/sidebar-navigation';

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

    protected readonly i18n = inject(LanguageService);
    protected readonly navigation = sidebarNavigation;
}

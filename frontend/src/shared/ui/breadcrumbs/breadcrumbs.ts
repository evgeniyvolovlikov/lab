import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { LanguageService } from '../../lib/i18n';

export interface BreadcrumbItem {
    readonly label: string;
    readonly link?: string | readonly (string | null)[];
}

@Component({
    selector: 'app-breadcrumbs',
    imports: [RouterLink],
    templateUrl: './breadcrumbs.html',
    styleUrl: './breadcrumbs.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Breadcrumbs {
    readonly items = input.required<readonly BreadcrumbItem[]>();
    protected readonly i18n = inject(LanguageService);
}

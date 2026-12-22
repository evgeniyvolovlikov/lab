import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
    selector: 'app-link',
    imports: [RouterLink, RouterLinkActive],
    templateUrl: './link.html',
    styleUrl: './link.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Link {
    readonly path = input.required<string>();
    readonly label = input.required<string>();
    readonly compact = input(false);
    readonly activated = output<void>();
}

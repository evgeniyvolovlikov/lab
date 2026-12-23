import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
    selector: 'app-image',
    templateUrl: './image.html',
    styleUrl: './image.scss',
    host: {
        '[style.--image-size]': 'size() + "px"',
        '[class.rounded]': 'rounded()',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Image {
    readonly src = input<string>();
    readonly alt = input('');
    readonly size = input(96);
    readonly rounded = input(false);
}

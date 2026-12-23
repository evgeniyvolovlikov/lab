import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    effect,
    input,
    model,
    viewChild,
} from '@angular/core';

import { Button } from '../button/button';
import { Icon } from '../icon/icon';

@Component({
    selector: 'app-dialog',
    imports: [Button, Icon],
    templateUrl: './dialog.html',
    styleUrl: './dialog.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dialog {
    readonly titleId = input.required<string>();
    readonly title = input.required<string>();
    readonly open = model(false);
    readonly closeLabel = input('');
    readonly dismissible = input(true);

    private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');

    constructor() {
        effect(() => {
            const element = this.dialog()?.nativeElement;
            if (!element) {
                return;
            }

            if (this.open() && !element.open) {
                element.showModal();
            } else if (!this.open() && element.open) {
                element.close();
            }
        });
    }

    protected cancel(event: Event): void {
        event.preventDefault();
        this.dismiss();
    }

    protected dismiss(): void {
        if (this.dismissible()) this.open.set(false);
    }

    protected closed(): void {
        if (!this.dialog()?.nativeElement.open) {
            this.open.set(false);
        }
    }
}

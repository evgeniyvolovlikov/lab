import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    effect,
    input,
    model,
    viewChild,
} from '@angular/core';

@Component({
    selector: 'app-dialog',
    templateUrl: './dialog.html',
    styleUrl: './dialog.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dialog {
    readonly titleId = input.required<string>();
    readonly title = input.required<string>();
    readonly open = model(false);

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
        this.open.set(false);
    }

    protected closed(): void {
        if (!this.dialog()?.nativeElement.open) {
            this.open.set(false);
        }
    }
}

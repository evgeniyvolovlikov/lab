import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    inject,
    input,
    output,
    signal,
    viewChild,
} from '@angular/core';

export interface DropdownItem<T extends string = string> {
    readonly value: T;
    readonly label: string;
    readonly disabled?: boolean;
}

@Component({
    selector: 'app-dropdown',
    templateUrl: './dropdown.html',
    styleUrl: './dropdown.scss',
    host: {
        '(document:click)': 'outside($event)',
        '(keydown.escape)': 'close(true)',
        '(focusout)': 'focusOutside($event)',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dropdown<T extends string> {
    readonly panelId = input.required<string>();
    readonly label = input.required<string>();
    readonly items = input.required<readonly DropdownItem<T>[]>();
    readonly selected = output<T>();

    protected readonly open = signal(false);
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');

    protected toggle(): void {
        this.open.update((open) => !open);
    }

    protected close(restoreFocus = false): void {
        if (this.open()) {
            this.open.set(false);
            if (restoreFocus) {
                this.trigger().nativeElement.focus();
            }
        }
    }

    protected outside(event: MouseEvent): void {
        if (this.open() && !event.composedPath().includes(this.host.nativeElement)) {
            this.close();
        }
    }

    protected focusOutside(event: FocusEvent): void {
        const next = event.relatedTarget;
        if (next instanceof Node && !this.host.nativeElement.contains(next)) {
            this.close();
        }
    }

    protected choose(item: DropdownItem<T>): void {
        if (!item.disabled) {
            this.close(true);
            this.selected.emit(item.value);
        }
    }
}

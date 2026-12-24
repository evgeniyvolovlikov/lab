import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    input,
    model,
    output,
    viewChild,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';

export interface SelectOption<T extends string = string> {
    readonly value: T;
    readonly label: string;
    readonly disabled?: boolean;
}

@Component({
    selector: 'app-select',
    templateUrl: './select.html',
    styleUrl: './select.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Select<T extends string> implements FormValueControl<T> {
    readonly inputId = input.required<string>();
    readonly label = input.required<string>();
    readonly name = input('');
    readonly options = input.required<readonly SelectOption<T>[]>();
    readonly value = model.required<T>();
    readonly disabled = input(false);
    readonly required = input(false);
    readonly invalid = input(false);
    readonly describedBy = input<string | null>(null);
    readonly touch = output<void>();
    private readonly field = viewChild.required<ElementRef<HTMLSelectElement>>('field');

    focus(options?: FocusOptions): void {
        this.field().nativeElement.focus(options);
    }

    protected change(event: Event): void {
        const field = event.target as HTMLSelectElement;
        const option = this.options().find((item) => item.value === field.value);
        if (option && !option.disabled && !this.disabled()) {
            this.value.set(option.value);
        }
    }
}

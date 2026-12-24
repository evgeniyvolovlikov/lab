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

@Component({
    selector: 'app-textarea',
    templateUrl: './textarea.html',
    styleUrl: './textarea.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Textarea implements FormValueControl<string> {
    readonly inputId = input.required<string>();
    readonly label = input.required<string>();
    readonly name = input('');
    readonly value = model('');
    readonly placeholder = input('');
    readonly rows = input(5);
    readonly disabled = input(false);
    readonly required = input(false);
    readonly readonly = input(false);
    readonly invalid = input(false);
    readonly describedBy = input<string | null>(null);
    readonly touch = output<void>();
    private readonly field = viewChild.required<ElementRef<HTMLTextAreaElement>>('field');

    focus(options?: FocusOptions): void {
        this.field().nativeElement.focus(options);
    }

    protected change(event: Event): void {
        this.value.set((event.target as HTMLTextAreaElement).value);
    }
}

import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
    selector: 'app-input',
    templateUrl: './input.html',
    styleUrl: './input.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Input {
    readonly inputId = input.required<string>();
    readonly label = input.required<string>();
    readonly name = input.required<string>();
    readonly type = input<'text' | 'email' | 'password'>('text');
    readonly autocomplete = input('off');
    readonly disabled = input(false);
}

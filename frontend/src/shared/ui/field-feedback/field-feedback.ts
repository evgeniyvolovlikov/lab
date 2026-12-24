import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { LanguageService, type TranslationKey } from '../../lib/i18n';

interface ValidationState {
    readonly invalid: () => boolean;
    readonly touched: () => boolean;
    readonly errors: () => readonly { readonly kind: string }[];
}

@Component({
    selector: 'app-field-feedback',
    template: `
        <ng-content />
        <p
            [id]="inputId() + '-error'"
            aria-live="polite"
        >
            {{ message() }}
        </p>
    `,
    styles: `
        :host {
            display: grid;
            gap: var(--space-2);
            min-inline-size: 0;
            align-content: start;
        }
        p {
            font-size: var(--font-size-sm);
            font-weight: var(--font-weight-medium);
            overflow-wrap: anywhere;
        }
        p:empty {
            display: none;
        }
    `,
    host: { '[attr.data-field-invalid]': 'message() ? true : null' },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FieldFeedback {
    readonly field = input.required<() => ValidationState>();
    readonly inputId = input.required<string>();
    readonly submitted = input(false);
    private readonly i18n = inject(LanguageService);

    protected readonly message = computed(() => {
        const state = this.field()();
        if (!state.invalid() || !(state.touched() || this.submitted())) return '';
        const kind = state.errors()[0]?.kind;
        const key: TranslationKey =
            kind === 'required' || kind === 'blank'
                ? 'validation.required'
                : kind === 'maxLength'
                  ? 'validation.maxLength'
                  : kind === 'url'
                    ? 'validation.url'
                    : kind === 'tags'
                      ? 'validation.tags'
                      : kind === 'categories'
                        ? 'validation.categories'
                        : 'validation.invalid';
        return this.i18n.translate(key);
    });
}

import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    inject,
    input,
    model,
    output,
    signal,
    viewChild,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';

import { LanguageService, type TranslationKey } from '../../lib/i18n';
import { MarkdownViewer } from '../markdown-viewer/markdown-viewer';

type EditorMode = 'editor' | 'split' | 'preview';
interface MarkdownAction {
    readonly label: TranslationKey;
    readonly text: string;
    readonly before: string;
    readonly after: string;
    readonly fallback: string;
}

const actions: readonly MarkdownAction[] = [
    { label: 'editor.bold', text: 'B', before: '**', after: '**', fallback: '' },
    { label: 'editor.italic', text: 'I', before: '*', after: '*', fallback: '' },
    { label: 'editor.heading', text: 'H', before: '\n# ', after: '\n', fallback: '' },
    { label: 'editor.list', text: '•', before: '\n- ', after: '\n', fallback: '' },
    { label: 'editor.quote', text: '❯', before: '\n> ', after: '\n', fallback: '' },
    { label: 'editor.link', text: 'Link', before: '[', after: '](https://)', fallback: '' },
    { label: 'editor.code', text: '</>', before: '\n```\n', after: '\n```\n', fallback: '' },
    {
        label: 'editor.table',
        text: 'Table',
        before: '\n| ',
        after: ' | Column |\n| --- | --- |\n|  |  |\n',
        fallback: 'Column',
    },
];

@Component({
    selector: 'app-markdown-editor',
    imports: [MarkdownViewer],
    templateUrl: './markdown-editor.html',
    styleUrl: './markdown-editor.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MarkdownEditor implements FormValueControl<string> {
    readonly inputId = input.required<string>();
    readonly label = input.required<string>();
    readonly value = model('');
    readonly disabled = input(false);
    readonly required = input(false);
    readonly invalid = input(false);
    readonly describedBy = input<string | null>(null);
    readonly touch = output<void>();
    protected readonly i18n = inject(LanguageService);
    protected readonly mode = signal<EditorMode>('split');
    protected readonly modes: readonly EditorMode[] = ['editor', 'split', 'preview'];
    protected readonly actions = actions;
    private readonly field = viewChild.required<ElementRef<HTMLTextAreaElement>>('field');

    focus(options?: FocusOptions): void {
        this.mode.set('editor');
        // The textarea remains mounted; switch modes before focusing on the next render.
        requestAnimationFrame(() => this.field().nativeElement.focus(options));
    }

    protected modeLabel(mode: EditorMode): string {
        return this.i18n.translate(`editor.mode.${mode}`);
    }

    protected setValue(event: Event): void {
        this.value.set((event.target as HTMLTextAreaElement).value);
    }

    protected format(action: MarkdownAction): void {
        if (this.disabled()) return;
        const field = this.field().nativeElement;
        const start = field.selectionStart;
        const end = field.selectionEnd;
        const selected = this.value().slice(start, end) || action.fallback;
        const replacement = action.before + selected + action.after;
        field.setRangeText(replacement, start, end, 'select');
        this.value.set(field.value);
        field.focus();
        const selectionStart = start + action.before.length;
        field.setSelectionRange(selectionStart, selectionStart + selected.length);
    }
}

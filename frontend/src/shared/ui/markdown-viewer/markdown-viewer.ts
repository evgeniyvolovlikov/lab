import {
    ChangeDetectionStrategy,
    Component,
    ViewEncapsulation,
    computed,
    input,
} from '@angular/core';

import { renderMarkdown } from './render-markdown';

@Component({
    selector: 'app-markdown-viewer',
    template: '<div class="markdown-content" [innerHTML]="html()"></div>',
    styleUrl: './markdown-viewer.scss',
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MarkdownViewer {
    readonly source = input.required<string>();
    protected readonly html = computed(() => renderMarkdown(this.source()));
}

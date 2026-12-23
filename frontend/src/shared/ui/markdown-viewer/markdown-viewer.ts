import {
    ChangeDetectionStrategy,
    Component,
    ViewEncapsulation,
    input,
    resource,
} from '@angular/core';

@Component({
    selector: 'app-markdown-viewer',
    template: `
        <div [attr.aria-busy]="html.isLoading()">
            @if (html.hasValue()) {
                <div
                    class="markdown-content"
                    [innerHTML]="html.value()"
                ></div>
            } @else if (html.error()) {
                <pre class="markdown-content">{{ source() }}</pre>
            }
        </div>
    `,
    styleUrl: './markdown-viewer.scss',
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MarkdownViewer {
    readonly source = input.required<string>();
    protected readonly html = resource({
        params: () => this.source(),
        loader: async ({ params }) => {
            const { renderMarkdown } = await import('./render-markdown');
            return renderMarkdown(params);
        },
    });
}

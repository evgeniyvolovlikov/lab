import { TestBed } from '@angular/core/testing';

import { MarkdownViewer } from './markdown-viewer';

describe('MarkdownViewer', () => {
    async function render(source: string): Promise<HTMLElement> {
        const fixture = TestBed.createComponent(MarkdownViewer);
        fixture.componentRef.setInput('source', source);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
        return fixture.nativeElement as HTMLElement;
    }

    it('renders headings, tables, lists, quotations, links and plain code', async () => {
        const root = await render(
            [
                '# Section',
                '',
                '**Bold** and *italic*',
                '',
                '- Item',
                '',
                '| A | B |',
                '| --- | --- |',
                '| 1 | 2 |',
                '',
                '> Quote',
                '',
                '[Reference](https://example.com)',
                '',
                '```python',
                'def example():',
                '    return 42',
                '```',
            ].join('\n'),
        );
        expect(root.querySelector('h2')?.textContent).toBe('Section');
        expect(root.querySelector('strong')?.textContent).toBe('Bold');
        expect(root.querySelector('li')?.textContent).toBe('Item');
        expect(root.querySelector('td')?.textContent).toBe('1');
        expect(root.querySelector('blockquote')?.textContent).toContain('Quote');
        expect(root.querySelector('a')?.getAttribute('href')).toBe('https://example.com');
        expect(root.querySelector('pre code')?.textContent).toBe('def example():\n    return 42');
        expect(root.querySelector('pre code')?.children).toHaveLength(0);
    });

    it('does not execute markup, allow active URL schemes or fetch remote images', async () => {
        const root = await render(
            [
                '<script>alert(1)</script>',
                '',
                '<img src="https://example.com/track" onerror="alert(1)">',
                '',
                '<iframe src="https://example.com"></iframe>',
                '',
                '<svg onload="alert(1)"></svg>',
                '',
                '[js](javascript:alert%281%29) [encoded](jav&#x61;script:alert%281%29) [data](data:text/html,test)',
                '',
                '![tracker](https://example.com/pixel.png) ![unexpected](/api/posts) ![protocol-relative](//example.com/pixel.png)',
                '',
                '![local](/images/diagram.png)',
            ].join('\n'),
        );
        expect(root.querySelector('script, iframe, svg, [onerror], [onload]')).toBeNull();
        expect(root.querySelectorAll('a')).toHaveLength(0);
        expect(root.querySelectorAll('img')).toHaveLength(1);
        expect(root.querySelector('img')?.getAttribute('src')).toBe('/images/diagram.png');
        expect(root.textContent).toContain('tracker');
    });

    it('shows HTML-looking code as inert text regardless of language', async () => {
        const root = await render('```html\n<img src=x onerror=alert(1)>\n```');
        expect(root.querySelector('img')).toBeNull();
        expect(root.querySelector('code')?.textContent).toContain('<img src=x onerror=alert(1)>');
    });
});

import { TestBed } from '@angular/core/testing';

import { MarkdownEditor } from './markdown-editor';

describe('MarkdownEditor', () => {
    it('formats the selected text and keeps plain Markdown in the value', async () => {
        const fixture = TestBed.createComponent(MarkdownEditor);
        fixture.componentRef.setInput('inputId', 'markdown');
        fixture.componentRef.setInput('label', 'Markdown');
        fixture.componentRef.setInput('value', 'hello');
        fixture.detectChanges();
        await fixture.whenStable();
        const root = fixture.nativeElement as HTMLElement;
        const field = root.querySelector('textarea')!;
        field.setSelectionRange(0, 5);
        root.querySelector<HTMLButtonElement>('[aria-label="Bold"]')!.click();
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
        expect(fixture.componentInstance.value()).toBe('**hello**');
        expect(root.querySelector('strong')?.textContent).toBe('hello');
        expect(field.selectionStart).toBe(2);
        expect(field.selectionEnd).toBe(7);

        const preview = [...root.querySelectorAll('button')].find(
            (item) => item.textContent?.trim() === 'Preview',
        )!;
        preview.click();
        fixture.detectChanges();
        expect(root.querySelector('.editor')?.hasAttribute('hidden')).toBe(true);
        const editor = [...root.querySelectorAll('button')].find(
            (item) => item.textContent?.trim() === 'Editor',
        )!;
        editor.click();
        fixture.detectChanges();
        expect(root.querySelector('.preview')).toBeNull();
        expect(field.value).toBe('**hello**');
    });

    it('propagates textarea edits and keeps HTML inert in preview', async () => {
        const fixture = TestBed.createComponent(MarkdownEditor);
        fixture.componentRef.setInput('inputId', 'markdown');
        fixture.componentRef.setInput('label', 'Markdown');
        fixture.detectChanges();
        const root = fixture.nativeElement as HTMLElement;
        const field = root.querySelector('textarea')!;
        field.value = '<img src=x onerror=alert(1)>';
        field.dispatchEvent(new Event('input'));
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
        expect(fixture.componentInstance.value()).toBe(field.value);
        expect(root.querySelector('app-markdown-viewer img')).toBeNull();
    });
    it('restores the editable pane when the control is focused', async () => {
        const fixture = TestBed.createComponent(MarkdownEditor);
        fixture.componentRef.setInput('inputId', 'markdown');
        fixture.componentRef.setInput('label', 'Markdown');
        fixture.detectChanges();
        const root = fixture.nativeElement as HTMLElement;
        [...root.querySelectorAll('button')]
            .find((button) => button.textContent?.trim() === 'Preview')!
            .click();
        fixture.detectChanges();
        const field = root.querySelector('textarea')!;
        const focus = vi.spyOn(field, 'focus');
        fixture.componentInstance.focus();
        fixture.detectChanges();
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        expect(root.querySelector('.editor')?.hasAttribute('hidden')).toBe(false);
        expect(focus).toHaveBeenCalled();
    });
});

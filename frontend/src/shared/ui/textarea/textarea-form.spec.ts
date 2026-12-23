import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormField, form, required } from '@angular/forms/signals';

import { Textarea } from './textarea';

@Component({
    imports: [Textarea, FormField],
    template: '<app-textarea inputId="content" label="Content" [formField]="editor.content" />',
})
class FormHost {
    readonly data = signal({ content: '' });
    readonly editor = form(this.data, (path) => required(path.content));
}

describe('Textarea Signal Forms integration', () => {
    it('updates value, validity and touched state', async () => {
        const fixture = TestBed.createComponent(FormHost);
        fixture.detectChanges();
        await fixture.whenStable();
        const root = fixture.nativeElement as HTMLElement;
        const field = root.querySelector('textarea')!;
        expect(fixture.componentInstance.editor.content().invalid()).toBe(true);
        expect(field.required).toBe(true);
        expect(field.getAttribute('aria-invalid')).toBe('true');

        field.value = 'Content';
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.dispatchEvent(new Event('blur'));
        await fixture.whenStable();
        expect(fixture.componentInstance.data().content).toBe('Content');
        expect(fixture.componentInstance.editor.content().touched()).toBe(true);
        expect(fixture.componentInstance.editor.content().invalid()).toBe(false);
    });
});

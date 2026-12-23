import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormField, form } from '@angular/forms/signals';

import { Select } from './select';

@Component({
    imports: [Select, FormField],
    template:
        '<app-select inputId="category" label="Category" [options]="options" [formField]="editor.category" />',
})
class FormHost {
    readonly data = signal({ category: 'python' });
    readonly editor = form(this.data);
    readonly options = [
        { value: 'python', label: 'Python' },
        { value: 'finance', label: 'Finance' },
    ];
}

describe('Select Signal Forms integration', () => {
    it('keeps the native control and form model synchronized', async () => {
        const fixture = TestBed.createComponent(FormHost);
        fixture.detectChanges();
        await fixture.whenStable();

        const root = fixture.nativeElement as HTMLElement;
        const field = root.querySelector('select')!;
        expect(field.value).toBe('python');
        field.value = 'finance';
        field.dispatchEvent(new Event('change', { bubbles: true }));
        field.dispatchEvent(new Event('blur'));
        await fixture.whenStable();
        expect(fixture.componentInstance.data().category).toBe('finance');
        expect(fixture.componentInstance.editor.category().touched()).toBe(true);

        fixture.componentInstance.data.set({ category: 'python' });
        await fixture.whenStable();
        expect(field.value).toBe('python');
    });
});
